// dashboard.js - M5-B 할인 게임 목록(검색/정렬) + 사이드 패널(장기 기간 필터 포함 Chart.js 그래프)

const openOptionsBtn = document.getElementById("openOptionsBtn");
const bannerOptionsBtn = document.getElementById("bannerOptionsBtn");
const refreshBtn = document.getElementById("refreshBtn");
const retryBtn = document.getElementById("retryBtn");

// 검색 및 정렬 DOM 요소
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const sortSelect = document.getElementById("sortSelect");
const emptySearchBox = document.getElementById("emptySearchBox");
const emptySearchText = document.getElementById("emptySearchText");
const resetFilterBtn = document.getElementById("resetFilterBtn");

const apiKeyBanner = document.getElementById("apiKeyBanner");
const fallbackBanner = document.getElementById("fallbackBanner");
const gameCountText = document.getElementById("gameCountText");
const lastUpdatedText = document.getElementById("lastUpdatedText");
const errorBox = document.getElementById("errorBox");
const errorMessage = document.getElementById("errorMessage");
const gamesGrid = document.getElementById("gamesGrid");

// 사이드 패널 DOM 요소
const layoutWrapper = document.getElementById("layoutWrapper");
const mainContent = document.getElementById("mainContent");
const sidePanel = document.getElementById("sidePanel");
const closePanelBtn = document.getElementById("closePanelBtn");
const panelGameTitle = document.getElementById("panelGameTitle");
const panelCurrencyNote = document.getElementById("panelCurrencyNote");
const periodFilterGroup = document.getElementById("periodFilterGroup");
const periodButtons = periodFilterGroup.querySelectorAll(".period-btn");
const panelLoading = document.getElementById("panelLoading");
const panelEmpty = document.getElementById("panelEmpty");
const chartWrap = document.getElementById("chartWrap");
const priceChartCanvas = document.getElementById("priceChart");
const summaryCurrentPrice = document.getElementById("summaryCurrentPrice");
const summaryRegularPrice = document.getElementById("summaryRegularPrice");
const summaryLowestPrice = document.getElementById("summaryLowestPrice");
const periodLowestRow = document.getElementById("periodLowestRow");
const periodLowestLabel = document.getElementById("periodLowestLabel");
const summaryPeriodLowestPrice = document.getElementById(
  "summaryPeriodLowestPrice",
);
const summaryDiffPrice = document.getElementById("summaryDiffPrice");
const steamStoreLink = document.getElementById("steamStoreLink");

const PERIOD_CONFIG = {
  "3m": { label: "최근 3개월", days: 90 },
  "6m": { label: "최근 6개월", days: 180 },
  "1y": { label: "최근 1년", days: 365 },
  "3y": { label: "최근 3년", days: 365 * 3 },
  all: { label: "전체 기간", days: null },
};

let allSalesItems = [];
let priceChartInstance = null;
let selectedAppId = null;
let selectedPeriod = "all";
let currentHistoryState = null;

// 통화별 가격 포맷터
function formatPrice(amount, currency = "KRW") {
  if (typeof amount !== "number" || Number.isNaN(amount)) {
    return "-";
  }
  if (currency === "KRW") {
    return `₩${Math.round(amount).toLocaleString("ko-KR")}`;
  }
  if (currency === "USD") {
    return `$${amount.toFixed(2)}`;
  }
  return `${amount.toLocaleString("ko-KR")} ${currency}`;
}

// 타임스탬프 포맷터
function formatDateTime(timestamp) {
  if (!timestamp) {
    return "";
  }
  return new Date(timestamp).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 짧은 날짜 포맷터 (차트 X축 및 최저가 날짜용)
function formatShortDate(timestamp) {
  if (!timestamp) {
    return "";
  }
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function openOptionsPage() {
  chrome.runtime.openOptionsPage();
}

function showInfoBanner(text) {
  fallbackBanner.textContent = text;
  fallbackBanner.classList.remove("hidden");
}

async function checkApiKeyStatus() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: "GET_API_KEY_STATUS",
    });
    if (response && response.ok && response.data.hasKey) {
      apiKeyBanner.classList.add("hidden");
    } else {
      apiKeyBanner.classList.remove("hidden");
    }
  } catch (error) {
    console.error("API 키 상태 확인 중 오류:", error);
  }
}

// 선택된 카드 강조 표시 갱신
function updateSelectedCardUI(appId) {
  const cards = gamesGrid.querySelectorAll(".game-card");
  cards.forEach((card) => {
    if (appId !== null && card.dataset.appId === String(appId)) {
      card.classList.add("selected");
    } else {
      card.classList.remove("selected");
    }
  });
}

// 기간 버튼 활성 UI 갱신
function updatePeriodButtonsUI(periodKey) {
  periodButtons.forEach((btn) => {
    const isActive = btn.dataset.period === periodKey;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

// 기존 Chart.js 인스턴스 제거 (메모리 누수 방지)
function destroyPriceChart() {
  if (priceChartInstance) {
    priceChartInstance.destroy();
    priceChartInstance = null;
  }
}

// 사이드 패널 닫기
function closeSidePanel() {
  layoutWrapper.classList.remove("panel-open");
  sidePanel.setAttribute("aria-hidden", "true");
  selectedAppId = null;
  currentHistoryState = null;
  updateSelectedCardUI(null);
  destroyPriceChart();
}

// 선택된 기간에 맞게 가격 이력 필터링 및 시작점 보정
function filterHistoryByPeriod(historyPoints, periodKey) {
  const config = PERIOD_CONFIG[periodKey];
  if (!config || config.days === null) {
    return [...historyPoints];
  }

  const cutoffMs = Date.now() - config.days * 24 * 60 * 60 * 1000;
  const inRange = [];
  let lastBeforeCutoff = null;

  for (const pt of historyPoints) {
    const ptMs = new Date(pt.timestamp).getTime();
    if (ptMs < cutoffMs) {
      lastBeforeCutoff = pt;
    } else {
      inRange.push(pt);
    }
  }

  // 계단형 그래프에서 기간 시작 시점의 가격선이 끊기지 않도록 직전 기록 보정
  if (lastBeforeCutoff) {
    const firstInRangeMs =
      inRange.length > 0 ? new Date(inRange[0].timestamp).getTime() : Infinity;
    if (firstInRangeMs > cutoffMs) {
      inRange.unshift({
        ...lastBeforeCutoff,
        timestamp: new Date(cutoffMs).toISOString(),
        anchored: true,
      });
    }
  }

  return inRange;
}

// 차트 렌더링 (계단형 꺾은선 + 정가 점선 기준선)
function renderPriceChart(historyPoints, currency) {
  destroyPriceChart();

  if (typeof Chart === "undefined") {
    chartWrap.classList.add("hidden");
    panelEmpty.textContent =
      "Chart.js 라이브러리를 불러오지 못했습니다. lib/chart.umd.min.js 파일을 확인해 주세요.";
    panelEmpty.classList.remove("hidden");
    return;
  }

  const isDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const textColor = isDark ? "#cbd5e1" : "#374151";
  const gridColor = isDark
    ? "rgba(148, 163, 184, 0.15)"
    : "rgba(156, 163, 175, 0.25)";

  const labels = historyPoints.map((pt) => formatShortDate(pt.timestamp));
  const prices = historyPoints.map((pt) => pt.price);

  const latestRegular =
    [...historyPoints]
      .reverse()
      .find((pt) => typeof pt.regular === "number" && pt.regular > 0)
      ?.regular || null;

  const datasets = [
    {
      label: `판매가 (${currency})`,
      data: prices,
      borderColor: "#2563eb",
      backgroundColor: "rgba(37, 99, 235, 0.12)",
      borderWidth: 2,
      fill: true,
      stepped: true,
      pointRadius: historyPoints.length > 45 ? 0 : 2.5,
      pointHoverRadius: 5,
    },
  ];

  if (latestRegular !== null) {
    datasets.push({
      label: `정가 기준선 (${currency})`,
      data: historyPoints.map(() => latestRegular),
      borderColor: isDark ? "#94a3b8" : "#6b7280",
      borderWidth: 1.5,
      borderDash: [6, 4],
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
    });
  }

  panelEmpty.classList.add("hidden");
  chartWrap.classList.remove("hidden");

  priceChartInstance = new Chart(priceChartCanvas, {
    type: "line",
    data: {
      labels,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          labels: {
            color: textColor,
            boxWidth: 14,
          },
        },
        tooltip: {
          callbacks: {
            label(context) {
              const value = context.parsed.y;
              if (context.datasetIndex === 0) {
                const pt = historyPoints[context.dataIndex];
                const cutText = pt && pt.cut > 0 ? ` (-${pt.cut}%)` : "";
                return `판매가: ${formatPrice(value, currency)}${cutText}`;
              }
              return `정가: ${formatPrice(value, currency)}`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: textColor,
            maxTicksLimit: 6,
          },
          grid: {
            color: gridColor,
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: textColor,
            callback(value) {
              return formatPrice(Number(value), currency);
            },
          },
          grid: {
            color: gridColor,
          },
        },
      },
    },
  });
}

// 현재 로드된 게임 이력 데이터를 선택 기간에 맞춰 화면에 반영
function updateChartAndSummaryForPeriod() {
  if (!currentHistoryState) {
    return;
  }

  const { history, currency } = currentHistoryState;
  const filteredPoints = filterHistoryByPeriod(history, selectedPeriod);

  if (filteredPoints.length === 0) {
    destroyPriceChart();
    chartWrap.classList.add("hidden");
    periodLowestRow.classList.add("hidden");
    panelEmpty.textContent = `${PERIOD_CONFIG[selectedPeriod].label} 내 가격 기록이 없습니다. '전체' 기간을 선택해 확인해 주세요.`;
    panelEmpty.classList.remove("hidden");
    return;
  }

  // 전체가 아닌 특정 기간 선택 시 해당 기간 내 최저가 표시
  if (selectedPeriod !== "all") {
    let minPt = filteredPoints[0];
    for (const pt of filteredPoints) {
      if (pt.price < minPt.price) {
        minPt = pt;
      }
    }
    periodLowestLabel.textContent = `최저가 (${PERIOD_CONFIG[selectedPeriod].label})`;
    summaryPeriodLowestPrice.textContent = `${formatPrice(minPt.price, currency)} (${formatShortDate(minPt.timestamp)})`;
    periodLowestRow.classList.remove("hidden");
  } else {
    periodLowestRow.classList.add("hidden");
  }

  renderPriceChart(filteredPoints, currency);
}

// 사이드 패널 열기 및 가격 이력 조회
async function openSidePanelForGame(game) {
  selectedAppId = game.appId;
  currentHistoryState = null;
  updateSelectedCardUI(game.appId);

  layoutWrapper.classList.add("panel-open");
  sidePanel.setAttribute("aria-hidden", "false");

  panelGameTitle.textContent = game.name;
  steamStoreLink.href = game.storeUrl;
  summaryCurrentPrice.textContent = `${formatPrice(game.finalPrice, "KRW")} (-${game.discountPercent}%)`;
  summaryRegularPrice.textContent = formatPrice(game.originalPrice, "KRW");
  summaryLowestPrice.textContent = "조회 중...";
  periodLowestRow.classList.add("hidden");
  summaryDiffPrice.textContent = "-";

  panelCurrencyNote.classList.add("hidden");
  panelEmpty.classList.add("hidden");
  chartWrap.classList.add("hidden");
  panelLoading.classList.remove("hidden");
  destroyPriceChart();

  try {
    const response = await chrome.runtime.sendMessage({
      type: "GET_PRICE_HISTORY",
      appId: game.appId,
    });

    if (selectedAppId !== game.appId) {
      return;
    }

    panelLoading.classList.add("hidden");

    if (!response || !response.ok) {
      throw new Error(response?.error || "가격 이력을 불러오지 못했습니다.");
    }

    const result = response.data;

    if (!result.found || !result.history || result.history.length === 0) {
      summaryLowestPrice.textContent = "데이터 없음";
      summaryDiffPrice.textContent = "-";
      panelEmpty.textContent =
        "이 게임의 과거 가격 변동 이력이 ITAD에 존재하지 않습니다.";
      panelEmpty.classList.remove("hidden");
      return;
    }

    const currency = result.currency || "USD";

    if (result.regionFallback || currency !== "KRW") {
      panelCurrencyNote.textContent = `ITAD 한국 원화 이력이 없어 ${result.country} 기준(${currency}) 가격 흐름을 표시합니다. 상단 현재가는 Steam 원화 기준입니다.`;
      panelCurrencyNote.classList.remove("hidden");
    }

    if (result.historyLow) {
      const lowPrice = result.historyLow.price;
      const lowDate = formatShortDate(result.historyLow.timestamp);
      summaryLowestPrice.textContent = `${formatPrice(lowPrice, currency)} (${lowDate})`;

      if (currency === "KRW") {
        const diff = game.finalPrice - Math.round(lowPrice);
        if (diff <= 0) {
          summaryDiffPrice.textContent = "역대 최저가와 동일 (또는 갱신)";
        } else {
          summaryDiffPrice.textContent = `+${formatPrice(diff, "KRW")} 높음`;
        }
      } else {
        summaryDiffPrice.textContent = `통화 상이 (Steam KRW / ITAD ${currency})`;
      }
    } else {
      summaryLowestPrice.textContent = "데이터 없음";
      summaryDiffPrice.textContent = "-";
    }

    currentHistoryState = {
      game,
      history: result.history,
      currency,
    };
    updateChartAndSummaryForPeriod();
  } catch (error) {
    if (selectedAppId !== game.appId) {
      return;
    }
    panelLoading.classList.add("hidden");
    summaryLowestPrice.textContent = "조회 실패";
    summaryDiffPrice.textContent = "-";
    panelEmpty.textContent = `가격 이력 조회 실패: ${error.message}`;
    panelEmpty.classList.remove("hidden");
  }
}

// 스켈레톤 로딩 UI 출력
function renderSkeletons(count = 8) {
  gamesGrid.textContent = "";
  emptySearchBox.classList.add("hidden");
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i += 1) {
    const card = document.createElement("article");
    card.className = "skeleton-card";

    const thumb = document.createElement("div");
    thumb.className = "skeleton-box skeleton-thumb";

    const body = document.createElement("div");
    body.className = "card-body";

    const line1 = document.createElement("div");
    line1.className = "skeleton-box skeleton-line";

    const line2 = document.createElement("div");
    line2.className = "skeleton-box skeleton-line short";

    body.appendChild(line1);
    body.appendChild(line2);
    card.appendChild(thumb);
    card.appendChild(body);
    fragment.appendChild(card);
  }

  gamesGrid.appendChild(fragment);
}

// 단일 게임 카드 DOM 생성 (textContent 사용으로 XSS 방지)
function createGameCard(game) {
  const card = document.createElement("article");
  card.className = "game-card";
  if (selectedAppId !== null && game.appId === selectedAppId) {
    card.classList.add("selected");
  }
  card.dataset.appId = String(game.appId);
  card.tabIndex = 0;

  const thumbWrap = document.createElement("div");
  thumbWrap.className = "card-thumb-wrap";

  if (game.thumbnail) {
    const img = document.createElement("img");
    img.className = "card-thumb";
    img.src = game.thumbnail;
    img.alt = game.name;
    img.loading = "lazy";
    thumbWrap.appendChild(img);
  }

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h2");
  title.className = "card-title";
  title.textContent = game.name;

  const priceRow = document.createElement("div");
  priceRow.className = "card-price-row";

  const badge = document.createElement("span");
  badge.className = "discount-badge";
  badge.textContent = `-${game.discountPercent}%`;

  const priceGroup = document.createElement("div");
  priceGroup.className = "price-group";

  if (game.originalPrice > game.finalPrice) {
    const original = document.createElement("span");
    original.className = "original-price";
    original.textContent = formatPrice(game.originalPrice, "KRW");
    priceGroup.appendChild(original);
  }

  const finalPrice = document.createElement("span");
  finalPrice.className = "final-price";
  finalPrice.textContent = formatPrice(game.finalPrice, "KRW");
  priceGroup.appendChild(finalPrice);

  priceRow.appendChild(badge);
  priceRow.appendChild(priceGroup);

  body.appendChild(title);
  body.appendChild(priceRow);

  card.appendChild(thumbWrap);
  card.appendChild(body);

  card.addEventListener("click", (event) => {
    event.stopPropagation();
    openSidePanelForGame(game);
  });

  return card;
}

// 검색 및 다중 정렬 적용 후 화면 렌더링
function applyFilterAndSort() {
  const rawQuery = searchInput.value;
  const keyword = rawQuery.trim().toLowerCase();
  const sortType = sortSelect.value;

  if (rawQuery.length > 0) {
    clearSearchBtn.classList.remove("hidden");
  } else {
    clearSearchBtn.classList.add("hidden");
  }

  const filtered = keyword
    ? allSalesItems.filter((game) => game.name.toLowerCase().includes(keyword))
    : [...allSalesItems];

  if (sortType === "discount-desc") {
    filtered.sort(
      (a, b) =>
        b.discountPercent - a.discountPercent || a.finalPrice - b.finalPrice,
    );
  } else if (sortType === "price-asc") {
    filtered.sort(
      (a, b) =>
        a.finalPrice - b.finalPrice || b.discountPercent - a.discountPercent,
    );
  } else if (sortType === "price-desc") {
    filtered.sort(
      (a, b) =>
        b.finalPrice - a.finalPrice || b.discountPercent - a.discountPercent,
    );
  } else if (sortType === "name-asc") {
    filtered.sort((a, b) =>
      a.name.localeCompare(b.name, "ko", { sensitivity: "base" }),
    );
  }

  gamesGrid.textContent = "";

  if (allSalesItems.length === 0) {
    emptySearchBox.classList.add("hidden");
    gameCountText.textContent = "현재 표시할 할인 게임이 없습니다.";
    return;
  }

  if (filtered.length === 0) {
    emptySearchText.textContent = `"${rawQuery.trim()}"에 해당하는 할인 게임이 없습니다.`;
    emptySearchBox.classList.remove("hidden");
    gameCountText.textContent = `전체 ${allSalesItems.length}개 중 0개 표시`;
    return;
  }

  emptySearchBox.classList.add("hidden");

  const fragment = document.createDocumentFragment();
  for (const game of filtered) {
    fragment.appendChild(createGameCard(game));
  }
  gamesGrid.appendChild(fragment);

  if (keyword) {
    gameCountText.textContent = `전체 ${allSalesItems.length}개 중 ${filtered.length}개 표시`;
  } else {
    gameCountText.textContent = `현재 할인 중인 게임 ${allSalesItems.length}개`;
  }
}

// 검색어 초기화
function resetSearchFilter() {
  searchInput.value = "";
  applyFilterAndSort();
  searchInput.focus();
}

// 할인 목록 불러오기
async function loadSales(forceRefresh = false) {
  errorBox.classList.add("hidden");
  emptySearchBox.classList.add("hidden");
  fallbackBanner.classList.add("hidden");
  refreshBtn.disabled = true;
  gameCountText.textContent = "할인 게임을 불러오는 중입니다...";
  renderSkeletons(8);

  try {
    const response = await chrome.runtime.sendMessage({
      type: "GET_SALES",
      forceRefresh,
    });

    if (!response || !response.ok) {
      throw new Error(response?.error || "할인 목록을 불러오지 못했습니다.");
    }

    const { items, savedAt, staleFallback, warning } = response.data;
    allSalesItems = Array.isArray(items) ? items : [];
    applyFilterAndSort();
    lastUpdatedText.textContent = `마지막 업데이트: ${formatDateTime(savedAt)}`;

    if (staleFallback) {
      showInfoBanner(
        `네트워크 오류(${warning})로 인해 마지막으로 저장된 캐시 데이터를 표시합니다.`,
      );
    }
  } catch (error) {
    allSalesItems = [];
    gamesGrid.textContent = "";
    gameCountText.textContent = "할인 목록 불러오기 실패";
    errorMessage.textContent = `오류가 발생했습니다: ${error.message}`;
    errorBox.classList.remove("hidden");
  } finally {
    refreshBtn.disabled = false;
  }
}

// 옵션 페이지에서 키를 저장했을 때 배너 실시간 갱신
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.itadApiKey) {
    checkApiKeyStatus();
  }
});

// 기간 선택 버튼 클릭 이벤트 연결
periodButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextPeriod = btn.dataset.period;
    if (!nextPeriod || nextPeriod === selectedPeriod) {
      return;
    }
    selectedPeriod = nextPeriod;
    updatePeriodButtonsUI(selectedPeriod);
    updateChartAndSummaryForPeriod();
  });
});

// 검색 및 정렬 이벤트 연결
searchInput.addEventListener("input", applyFilterAndSort);
clearSearchBtn.addEventListener("click", resetSearchFilter);
resetFilterBtn.addEventListener("click", resetSearchFilter);
sortSelect.addEventListener("change", applyFilterAndSort);

// 패널 닫기 이벤트 (닫기 버튼, ESC 키, 메인 영역 빈 공간 클릭)
closePanelBtn.addEventListener("click", closeSidePanel);

document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    layoutWrapper.classList.contains("panel-open")
  ) {
    closeSidePanel();
  }
});

mainContent.addEventListener("click", (event) => {
  if (
    layoutWrapper.classList.contains("panel-open") &&
    !event.target.closest(".game-card")
  ) {
    closeSidePanel();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  checkApiKeyStatus();
  loadSales(false);
});

openOptionsBtn.addEventListener("click", openOptionsPage);
bannerOptionsBtn.addEventListener("click", openOptionsPage);
refreshBtn.addEventListener("click", () => loadSales(true));
retryBtn.addEventListener("click", () => loadSales(true));
