// dashboard.js - 할인 목록 + 인기 차트 + 한글 지원 필터 + 공략 빠른 검색 + 사이드 패널(가격 그래프 + 타 공식 스토어 비교 + 한글 지원 상세 표 + 게임 상세/사양/스크린샷/DLC)

const openOptionsBtn = document.getElementById('openOptionsBtn');
const bannerOptionsBtn = document.getElementById('bannerOptionsBtn');
const refreshBtn = document.getElementById('refreshBtn');
const retryBtn = document.getElementById('retryBtn');

// 탭 및 차트 전용 필터 DOM 요소
const tabSalesBtn = document.getElementById('tabSalesBtn');
const tabPopularBtn = document.getElementById('tabPopularBtn');
const tabTopSellersBtn = document.getElementById('tabTopSellersBtn');
const topSellersRegionSelect = document.getElementById('topSellersRegionSelect');
const koreanOnlyWrap = document.getElementById('koreanOnlyWrap');
const koreanOnlyCheckbox = document.getElementById('koreanOnlyCheckbox');
const chartSaleOnlyWrap = document.getElementById('chartSaleOnlyWrap');
const chartSaleOnlyCheckbox = document.getElementById('chartSaleOnlyCheckbox');

// 검색 및 정렬 DOM 요소
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const steamSearchBtn = document.getElementById('steamSearchBtn');
const sortSelect = document.getElementById('sortSelect');
const emptySearchBox = document.getElementById('emptySearchBox');
const emptySearchText = document.getElementById('emptySearchText');
const emptySteamSearchBtn = document.getElementById('emptySteamSearchBtn');
const resetFilterBtn = document.getElementById('resetFilterBtn');

const apiKeyBanner = document.getElementById('apiKeyBanner');
const fallbackBanner = document.getElementById('fallbackBanner');
const steamSearchBanner = document.getElementById('steamSearchBanner');
const steamSearchBannerText = document.getElementById('steamSearchBannerText');
const exitSteamSearchBtn = document.getElementById('exitSteamSearchBtn');

const gameCountText = document.getElementById('gameCountText');
const lastUpdatedText = document.getElementById('lastUpdatedText');
const errorBox = document.getElementById('errorBox');
const errorMessage = document.getElementById('errorMessage');
const gamesGrid = document.getElementById('gamesGrid');

// 더 보기 버튼 DOM 요소
const loadMoreWrap = document.getElementById('loadMoreWrap');
const loadMoreHint = document.getElementById('loadMoreHint');
const loadMoreBtn = document.getElementById('loadMoreBtn');

// 사이드 패널 DOM 요소
const layoutWrapper = document.getElementById('layoutWrapper');
const mainContent = document.getElementById('mainContent');
const sidePanel = document.getElementById('sidePanel');
const closePanelBtn = document.getElementById('closePanelBtn');
const panelGameTitle = document.getElementById('panelGameTitle');
const panelEnglishSubtitle = document.getElementById('panelEnglishSubtitle');

// 사이드 패널 하위 탭 DOM 요소
const panelSubtabChartBtn = document.getElementById('panelSubtabChartBtn');
const panelSubtabDetailsBtn = document.getElementById('panelSubtabDetailsBtn');
const panelChartSectionWrap = document.getElementById('panelChartSectionWrap');
const panelDetailsSectionWrap = document.getElementById('panelDetailsSectionWrap');

// 상단 공통 메타 요약 DOM 요소
const panelQuickMeta = document.getElementById('panelQuickMeta');
const metaReleaseDate = document.getElementById('metaReleaseDate');
const metaKoreanBadge = document.getElementById('metaKoreanBadge');
const metaMetacriticBadge = document.getElementById('metaMetacriticBadge');
const metaTagsContainer = document.getElementById('metaTagsContainer');

// 공략 및 가이드 빠른 검색 DOM 요소
const guideSearchKeywordLabel = document.getElementById('guideSearchKeywordLabel');
const guideSteamLink = document.getElementById('guideSteamLink');
const guideNamuLink = document.getElementById('guideNamuLink');
const guideNaverLink = document.getElementById('guideNaverLink');
const guideYoutubeLink = document.getElementById('guideYoutubeLink');

// 가격 그래프 및 요약 DOM 요소
const panelCurrencyNote = document.getElementById('panelCurrencyNote');
const periodFilterGroup = document.getElementById('periodFilterGroup');
const periodButtons = periodFilterGroup.querySelectorAll('.period-btn');
const panelLoading = document.getElementById('panelLoading');
const panelEmpty = document.getElementById('panelEmpty');
const chartWrap = document.getElementById('chartWrap');
const priceChartCanvas = document.getElementById('priceChart');
const summaryCurrentPrice = document.getElementById('summaryCurrentPrice');
const summaryRegularPrice = document.getElementById('summaryRegularPrice');
const summaryLowestPrice = document.getElementById('summaryLowestPrice');
const periodLowestRow = document.getElementById('periodLowestRow');
const periodLowestLabel = document.getElementById('periodLowestLabel');
const summaryPeriodLowestPrice = document.getElementById('summaryPeriodLowestPrice');
const summaryDiffPrice = document.getElementById('summaryDiffPrice');
const steamStoreLink = document.getElementById('steamStoreLink');

// 타 공식 스토어 실시간 가격 비교 DOM 요소
const storeOffersCountLabel = document.getElementById('storeOffersCountLabel');
const steamDrmOnlyCheckbox = document.getElementById('steamDrmOnlyCheckbox');
const storePricesRegionNote = document.getElementById('storePricesRegionNote');
const storePricesLoading = document.getElementById('storePricesLoading');
const storePricesEmpty = document.getElementById('storePricesEmpty');
const storePricesList = document.getElementById('storePricesList');

// 상세 · 지원 언어 · 사양 · 스크린샷 · DLC DOM 요소
const detailsLoadingState = document.getElementById('detailsLoadingState');
const detailsErrorState = document.getElementById('detailsErrorState');
const detailsContentBody = document.getElementById('detailsContentBody');
const screenshotsSection = document.getElementById('screenshotsSection');
const screenshotsCountLabel = document.getElementById('screenshotsCountLabel');
const screenshotsStrip = document.getElementById('screenshotsStrip');
const detailShortDesc = document.getElementById('detailShortDesc');
const detailDevPubRow = document.getElementById('detailDevPubRow');
const detailLongDescWrap = document.getElementById('detailLongDescWrap');
const detailLongDescBody = document.getElementById('detailLongDescBody');
const koInterfaceCell = document.getElementById('koInterfaceCell');
const koAudioCell = document.getElementById('koAudioCell');
const koSubtitlesCell = document.getElementById('koSubtitlesCell');
const allLanguagesText = document.getElementById('allLanguagesText');
const audioFootnoteText = document.getElementById('audioFootnoteText');
const categoriesSection = document.getElementById('categoriesSection');
const detailCategoriesList = document.getElementById('detailCategoriesList');
const reqPlatformLabel = document.getElementById('reqPlatformLabel');
const reqGrid = document.getElementById('reqGrid');
const dlcCountLabel = document.getElementById('dlcCountLabel');
const dlcListContainer = document.getElementById('dlcListContainer');

// 스크린샷 확대 모달 DOM 요소
const screenshotModal = document.getElementById('screenshotModal');
const modalCaption = document.getElementById('modalCaption');
const closeModalBtn = document.getElementById('closeModalBtn');
const prevScreenshotBtn = document.getElementById('prevScreenshotBtn');
const nextScreenshotBtn = document.getElementById('nextScreenshotBtn');
const modalFullImage = document.getElementById('modalFullImage');

const PERIOD_CONFIG = {
  '3m': { label: '최근 3개월', days: 90 },
  '6m': { label: '최근 6개월', days: 180 },
  '1y': { label: '최근 1년', days: 365 },
  '3y': { label: '최근 3년', days: 365 * 3 },
  all: { label: '전체 기간', days: null }
};

// 탭 상태 ('sales' | 'popular' | 'top-sellers')
let activeTab = 'sales';

// 할인 목록 상태
let allSalesItems = [];
let salesSavedAt = null;
let currentCountry = 'KR';
let nextOffset = 0;
let hasMore = false;
let isLoadingMore = false;

// 동시 접속자 인기 차트 상태
let popularChartItems = [];
let popularSavedAt = null;
let popularLoaded = false;

// 주간 판매 순위 상태
let topSellersRegion = 'KR';
const topSellersStateByRegion = {
  KR: { loaded: false, items: [], startDate: null, savedAt: null },
  GLOBAL: { loaded: false, items: [], startDate: null, savedAt: null }
};

// Steam 서버 검색 상태
let isSteamSearchMode = false;
let steamSearchQuery = '';
let steamSearchItems = [];
let steamSearchTotal = 0;
let isSearchingSteam = false;

// 사이드 패널 및 모달 상태
let priceChartInstance = null;
let selectedGameKey = null;
let activePanelSubtab = 'chart';
let selectedPeriod = 'all';
let currentHistoryState = null;
let currentStoreOffersState = null;
let activeScreenshots = [];
let activeScreenshotIndex = 0;

// 한국어 지원 여부 판별 헬퍼
function isKoreanSupportedGame(game) {
  const status = game?.koreanSupport?.status;
  return status === 'full' || status === 'text';
}

// 사이드 패널 상단 한국어 지원 배지 갱신
function updateKoreanBadgeUI(koreanSupport) {
  metaKoreanBadge.classList.remove('full', 'text', 'none', 'hidden');
  const status = koreanSupport?.status || 'unknown';

  if (status === 'full') {
    metaKoreanBadge.textContent = '한국어 음성·자막';
    metaKoreanBadge.classList.add('full');
  } else if (status === 'text') {
    metaKoreanBadge.textContent = '한글 지원';
    metaKoreanBadge.classList.add('text');
  } else if (status === 'none') {
    metaKoreanBadge.textContent = '한국어 미지원';
    metaKoreanBadge.classList.add('none');
  } else {
    metaKoreanBadge.classList.add('hidden');
  }
}

// 선택된 게임의 공략 · 가이드 빠른 검색 링크 갱신
function updateGuideLinksForGame(game) {
  const preferredTitle = (game.koreanName || game.name || game.englishName || '').trim();
  const fallbackEnglish = (game.englishName || game.name || '').trim();
  const searchTitle = preferredTitle || fallbackEnglish;

  guideSearchKeywordLabel.textContent = searchTitle ? `검색어: ${searchTitle}` : '';

  if (game.appId) {
    guideSteamLink.href = `https://steamcommunity.com/app/${encodeURIComponent(game.appId)}/guides/?l=koreana&requiredtags[]=Korean`;
  } else {
    guideSteamLink.href = `https://steamcommunity.com/search/groups/?text=${encodeURIComponent(searchTitle)}`;
  }

  guideNamuLink.href = `https://namu.wiki/Search?q=${encodeURIComponent(searchTitle)}`;
  guideNaverLink.href = `https://search.naver.com/search.naver?query=${encodeURIComponent(`${searchTitle} 공략`)}`;
  guideYoutubeLink.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${searchTitle} 공략`)}`;
}

// HTML 문자열에서 안전하게 순수 텍스트 문단 배열 추출 (XSS 방지)
function extractCleanParagraphsFromHtml(htmlString) {
  if (!htmlString || typeof htmlString !== 'string') {
    return [];
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, 'text/html');
  doc.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  doc.querySelectorAll('p, div, h1, h2, h3, h4, li').forEach((block) => {
    block.append('\n');
  });
  const rawText = doc.body ? (doc.body.textContent || '') : '';
  return rawText
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);
}

// 검색어 확장 헬퍼 호출 (aliases.js 연동)
function getExpandedSearch(rawQuery) {
  if (window.GAME_SEARCH_HELPER && typeof window.GAME_SEARCH_HELPER.expandGameSearchQuery === 'function') {
    return window.GAME_SEARCH_HELPER.expandGameSearchQuery(rawQuery);
  }
  const trimmed = String(rawQuery || '').trim();
  return {
    original: trimmed,
    terms: trimmed ? [trimmed.toLowerCase()] : [],
    resolvedEnglishTerms: []
  };
}

function toCompactComparable(text) {
  if (window.GAME_SEARCH_HELPER && typeof window.GAME_SEARCH_HELPER.normalizeCompactText === 'function') {
    return window.GAME_SEARCH_HELPER.normalizeCompactText(text);
  }
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

// 한국어 제목, 영문 원제, 한글 별칭 키워드 통합 매칭
function matchesGameQuery(game, expandedSearch) {
  if (!expandedSearch || !expandedSearch.terms || expandedSearch.terms.length === 0) {
    return true;
  }

  const titleCandidates = [game.name, game.englishName, game.koreanName]
    .filter((t) => typeof t === 'string' && t.trim().length > 0);

  const searchableStrings = [];
  for (const title of titleCandidates) {
    searchableStrings.push(title.toLowerCase());
    searchableStrings.push(toCompactComparable(title));
  }

  for (const term of expandedSearch.terms) {
    for (const candidate of searchableStrings) {
      if (candidate.includes(term)) {
        return true;
      }
    }
  }

  return false;
}

// 각 게임 항목의 고유 식별키 생성
function getGameUniqueKey(game) {
  if (game.itadId) {
    return `itad:${game.itadId}`;
  }
  if (game.appId) {
    return `app:${game.appId}`;
  }
  if (game.itemId) {
    return `item:${game.itemId}`;
  }
  return `name:${game.name}`;
}

// 통화별 가격 포맷터
function formatPrice(amount, currency = 'KRW') {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '-';
  }
  if (currency === 'KRW') {
    return `₩${Math.round(amount).toLocaleString('ko-KR')}`;
  }
  if (currency === 'USD') {
    return `$${amount.toFixed(2)}`;
  }
  return `${amount.toLocaleString('ko-KR')} ${currency}`;
}

// 타임스탬프 포맷터
function formatDateTime(timestamp) {
  if (!timestamp) {
    return '';
  }
  return new Date(timestamp).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// 짧은 날짜 포맷터
function formatShortDate(timestamp) {
  if (!timestamp) {
    return '';
  }
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function openOptionsPage() {
  chrome.runtime.openOptionsPage();
}

function showInfoBanner(text) {
  fallbackBanner.textContent = text;
  fallbackBanner.classList.remove('hidden');
}

async function checkApiKeyStatus() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_API_KEY_STATUS' });
    if (response && response.ok && response.data.hasKey) {
      apiKeyBanner.classList.add('hidden');
    } else {
      apiKeyBanner.classList.remove('hidden');
    }
  } catch (error) {
    console.error('API 키 상태 확인 중 오류:', error);
  }
}

// 선택된 카드 강조 표시 갱신
function updateSelectedCardUI(gameKey) {
  const cards = gamesGrid.querySelectorAll('.game-card');
  cards.forEach((card) => {
    if (gameKey !== null && card.dataset.gameKey === gameKey) {
      card.classList.add('selected');
    } else {
      card.classList.remove('selected');
    }
  });
}

// 탭 및 부가 필터 UI 상태 갱신
function updateTabUI() {
  const isSales = activeTab === 'sales';
  const isPopular = activeTab === 'popular';
  const isTopSellers = activeTab === 'top-sellers';

  tabSalesBtn.classList.toggle('active', isSales);
  tabSalesBtn.setAttribute('aria-selected', String(isSales));

  tabPopularBtn.classList.toggle('active', isPopular);
  tabPopularBtn.setAttribute('aria-selected', String(isPopular));

  tabTopSellersBtn.classList.toggle('active', isTopSellers);
  tabTopSellersBtn.setAttribute('aria-selected', String(isTopSellers));

  if (isSteamSearchMode) {
    topSellersRegionSelect.classList.add('hidden');
    chartSaleOnlyWrap.classList.add('hidden');
    koreanOnlyWrap.classList.remove('hidden');
  } else {
    koreanOnlyWrap.classList.remove('hidden');
    chartSaleOnlyWrap.classList.toggle('hidden', isSales);
    topSellersRegionSelect.classList.toggle('hidden', !isTopSellers);
  }
}

// 사이드 패널 내부 하위 탭 전환
function switchPanelSubtab(subtabKey) {
  activePanelSubtab = subtabKey === 'details' ? 'details' : 'chart';
  const isChart = activePanelSubtab === 'chart';

  panelSubtabChartBtn.classList.toggle('active', isChart);
  panelSubtabChartBtn.setAttribute('aria-selected', String(isChart));

  panelSubtabDetailsBtn.classList.toggle('active', !isChart);
  panelSubtabDetailsBtn.setAttribute('aria-selected', String(!isChart));

  panelChartSectionWrap.classList.toggle('hidden', !isChart);
  panelDetailsSectionWrap.classList.toggle('hidden', isChart);
}

// 기간 버튼 활성 UI 갱신
function updatePeriodButtonsUI(periodKey) {
  periodButtons.forEach((btn) => {
    const isActive = btn.dataset.period === periodKey;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
}

// 하단 '더 보기' 버튼 상태 갱신 (할인 목록 탭 전용)
function updateLoadMoreUI() {
  if (isSteamSearchMode || activeTab !== 'sales' || allSalesItems.length === 0) {
    loadMoreWrap.classList.add('hidden');
    return;
  }

  if (!hasMore) {
    loadMoreWrap.classList.remove('hidden');
    loadMoreHint.textContent = `불러올 수 있는 모든 할인 목록(총 ${allSalesItems.length}개)을 표시했습니다.`;
    loadMoreBtn.classList.add('hidden');
    return;
  }

  loadMoreWrap.classList.remove('hidden');
  loadMoreBtn.classList.remove('hidden');

  const hasKeyword = searchInput.value.trim().length > 0;
  const isKoOnly = koreanOnlyCheckbox.checked;
  if (hasKeyword) {
    loadMoreHint.textContent = `현재 불러온 ${allSalesItems.length}개 내에서 필터링 중입니다. 스팀 전체에서 찾으려면 상단 '스팀 검색'을 누르세요.`;
  } else if (isKoOnly) {
    loadMoreHint.textContent = `현재 불러온 ${allSalesItems.length}개 중 한국어 지원 게임만 표시 중입니다. '더 보기'로 추가 할인 목록을 불러올 수 있습니다.`;
  } else {
    loadMoreHint.textContent = `현재 ${allSalesItems.length}개의 할인 게임이 표시되고 있습니다.`;
  }

  if (isLoadingMore) {
    loadMoreBtn.disabled = true;
    loadMoreBtn.textContent = '추가 목록 불러오는 중...';
  } else {
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = '더 보기 (+40개)';
  }
}

// 기존 Chart.js 인스턴스 제거
function destroyPriceChart() {
  if (priceChartInstance) {
    priceChartInstance.destroy();
    priceChartInstance = null;
  }
}

// 스크린샷 확대 모달 열기/닫기/이동
function openScreenshotModal(index) {
  if (!activeScreenshots || activeScreenshots.length === 0) {
    return;
  }
  activeScreenshotIndex = (index + activeScreenshots.length) % activeScreenshots.length;
  const currentShot = activeScreenshots[activeScreenshotIndex];
  modalFullImage.src = currentShot.full || currentShot.thumbnail;
  modalCaption.textContent = `스크린샷 ${activeScreenshotIndex + 1} / ${activeScreenshots.length}`;
  screenshotModal.classList.remove('hidden');
}

function closeScreenshotModal() {
  screenshotModal.classList.add('hidden');
  modalFullImage.src = '';
}

// 사이드 패널 닫기
function closeSidePanel() {
  closeScreenshotModal();
  layoutWrapper.classList.remove('panel-open');
  sidePanel.setAttribute('aria-hidden', 'true');
  selectedGameKey = null;
  currentHistoryState = null;
  currentStoreOffersState = null;
  activeScreenshots = [];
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

  if (lastBeforeCutoff) {
    const firstInRangeMs = inRange.length > 0 ? new Date(inRange[0].timestamp).getTime() : Infinity;
    if (firstInRangeMs > cutoffMs) {
      inRange.unshift({
        ...lastBeforeCutoff,
        timestamp: new Date(cutoffMs).toISOString(),
        anchored: true
      });
    }
  }

  return inRange;
}

// 차트 렌더링 (계단형 꺾은선 + 정가 점선 기준선)
function renderPriceChart(historyPoints, currency) {
  destroyPriceChart();

  if (typeof Chart === 'undefined') {
    chartWrap.classList.add('hidden');
    panelEmpty.textContent = 'Chart.js 라이브러리를 불러오지 못했습니다. lib/chart.umd.min.js 파일을 확인해 주세요.';
    panelEmpty.classList.remove('hidden');
    return;
  }

  const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const textColor = isDark ? '#cbd5e1' : '#374151';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(156, 163, 175, 0.25)';

  const labels = historyPoints.map((pt) => formatShortDate(pt.timestamp));
  const prices = historyPoints.map((pt) => pt.price);

  const latestRegular = [...historyPoints].reverse().find((pt) => typeof pt.regular === 'number' && pt.regular > 0)?.regular || null;

  const datasets = [
    {
      label: `판매가 (${currency})`,
      data: prices,
      borderColor: '#2563eb',
      backgroundColor: 'rgba(37, 99, 235, 0.12)',
      borderWidth: 2,
      fill: true,
      stepped: true,
      pointRadius: historyPoints.length > 45 ? 0 : 2.5,
      pointHoverRadius: 5
    }
  ];

  if (latestRegular !== null) {
    datasets.push({
      label: `정가 기준선 (${currency})`,
      data: historyPoints.map(() => latestRegular),
      borderColor: isDark ? '#94a3b8' : '#6b7280',
      borderWidth: 1.5,
      borderDash: [6, 4],
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false
    });
  }

  panelEmpty.classList.add('hidden');
  chartWrap.classList.remove('hidden');

  priceChartInstance = new Chart(priceChartCanvas, {
    type: 'line',
    data: {
      labels,
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          labels: {
            color: textColor,
            boxWidth: 14
          }
        },
        tooltip: {
          callbacks: {
            label(context) {
              const value = context.parsed.y;
              if (context.datasetIndex === 0) {
                const pt = historyPoints[context.dataIndex];
                const cutText = pt && pt.cut > 0 ? ` (-${pt.cut}%)` : '';
                return `판매가: ${formatPrice(value, currency)}${cutText}`;
              }
              return `정가: ${formatPrice(value, currency)}`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: textColor,
            maxTicksLimit: 6
          },
          grid: {
            color: gridColor
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: textColor,
            callback(value) {
              return formatPrice(Number(value), currency);
            }
          },
          grid: {
            color: gridColor
          }
        }
      }
    }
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
    chartWrap.classList.add('hidden');
    periodLowestRow.classList.add('hidden');
    panelEmpty.textContent = `${PERIOD_CONFIG[selectedPeriod].label} 내 가격 기록이 없습니다. '전체' 기간을 선택해 확인해 주세요.`;
    panelEmpty.classList.remove('hidden');
    return;
  }

  if (selectedPeriod !== 'all') {
    let minPt = filteredPoints[0];
    for (const pt of filteredPoints) {
      if (pt.price < minPt.price) {
        minPt = pt;
      }
    }
    periodLowestLabel.textContent = `최저가 (${PERIOD_CONFIG[selectedPeriod].label})`;
    summaryPeriodLowestPrice.textContent = `${formatPrice(minPt.price, currency)} (${formatShortDate(minPt.timestamp)})`;
    periodLowestRow.classList.remove('hidden');
  } else {
    periodLowestRow.classList.add('hidden');
  }

  renderPriceChart(filteredPoints, currency);
}

// 타 공식 스토어 실시간 가격 비교 목록 렌더링
function renderStorePricesList() {
  storePricesList.textContent = '';

  if (!currentStoreOffersState || !Array.isArray(currentStoreOffersState.offers)) {
    storeOffersCountLabel.textContent = '';
    return;
  }

  const steamOnly = steamDrmOnlyCheckbox.checked;
  const allOffers = currentStoreOffersState.offers;
  const filteredOffers = steamOnly
    ? allOffers.filter((offer) => offer.isSteam || offer.isSteamKey)
    : allOffers;

  if (filteredOffers.length === 0) {
    storeOffersCountLabel.textContent = `(0 / ${allOffers.length}개)`;
    storePricesEmpty.textContent = steamOnly
      ? 'Steam 키(DRM)를 제공하는 공식 스토어 판매 정보가 없습니다. 필터를 해제해 다른 플랫폼 가격을 확인하세요.'
      : '현재 등록된 공식 스토어 판매 정보가 없습니다.';
    storePricesEmpty.classList.remove('hidden');
    return;
  }

  storePricesEmpty.classList.add('hidden');
  storeOffersCountLabel.textContent = steamOnly
    ? `(${filteredOffers.length} / ${allOffers.length}개)`
    : `(${filteredOffers.length}개 스토어)`;

  const lowestPrice = filteredOffers[0].price;

  for (const offer of filteredOffers) {
    const isBest = offer.price === lowestPrice && offer.price > 0;

    const item = document.createElement('a');
    item.className = 'store-offer-item';
    if (isBest) {
      item.classList.add('best-offer');
    }
    item.href = offer.url || '#';
    item.target = '_blank';
    item.rel = 'noopener noreferrer';

    const leftCol = document.createElement('div');
    leftCol.className = 'store-offer-left';

    const shopRow = document.createElement('div');
    shopRow.className = 'store-shop-row';

    const shopNameEl = document.createElement('span');
    shopNameEl.className = 'store-shop-name';
    shopNameEl.textContent = offer.shopName;
    shopRow.appendChild(shopNameEl);

    if (isBest) {
      const bestBadge = document.createElement('span');
      bestBadge.className = 'store-best-badge';
      bestBadge.textContent = '최저가';
      shopRow.appendChild(bestBadge);
    }

    if (!offer.isSteam && offer.isSteamKey) {
      const steamKeyBadge = document.createElement('span');
      steamKeyBadge.className = 'store-steam-badge';
      steamKeyBadge.textContent = 'Steam 키';
      shopRow.appendChild(steamKeyBadge);
    }

    leftCol.appendChild(shopRow);

    const metaRow = document.createElement('div');
    metaRow.className = 'store-meta-row';

    const drmText = offer.drmNames && offer.drmNames.length > 0
      ? `DRM: ${offer.drmNames.join(', ')}`
      : (offer.isSteam ? 'DRM: Steam' : '공식 디지털 코드');

    const drmSpan = document.createElement('span');
    drmSpan.textContent = drmText;
    metaRow.appendChild(drmSpan);

    if (offer.voucher) {
      const voucherTag = document.createElement('span');
      voucherTag.className = 'store-voucher-tag';
      voucherTag.textContent = `쿠폰: ${offer.voucher}`;
      metaRow.appendChild(voucherTag);
    }

    leftCol.appendChild(metaRow);
    item.appendChild(leftCol);

    const rightCol = document.createElement('div');
    rightCol.className = 'store-offer-right';

    if (offer.cut > 0) {
      const cutBadge = document.createElement('span');
      cutBadge.className = 'store-offer-cut';
      cutBadge.textContent = `-${offer.cut}%`;
      rightCol.appendChild(cutBadge);
    }

    const pricesBox = document.createElement('div');
    pricesBox.className = 'store-offer-prices';

    if (offer.regular > offer.price) {
      const regSpan = document.createElement('span');
      regSpan.className = 'store-offer-regular';
      regSpan.textContent = formatPrice(offer.regular, offer.currency);
      pricesBox.appendChild(regSpan);
    }

    const finalSpan = document.createElement('span');
    finalSpan.className = 'store-offer-final';
    finalSpan.textContent = offer.price === 0 ? '무료' : formatPrice(offer.price, offer.currency);
    pricesBox.appendChild(finalSpan);

    rightCol.appendChild(pricesBox);
    item.appendChild(rightCol);
    storePricesList.appendChild(item);
  }
}

// 사이드 패널용 타 공식 스토어 실시간 가격 비교 비동기 로드
async function loadStorePricesForPanel(game, gameKey) {
  currentStoreOffersState = null;
  storeOffersCountLabel.textContent = '';
  storePricesRegionNote.classList.add('hidden');
  storePricesEmpty.classList.add('hidden');
  storePricesList.textContent = '';

  if (game.isFree) {
    storePricesLoading.classList.add('hidden');
    storePricesEmpty.textContent = '무료 플레이 게임입니다.';
    storePricesEmpty.classList.remove('hidden');
    return;
  }

  if (!game.itadId && !game.appId) {
    storePricesLoading.classList.add('hidden');
    storePricesEmpty.textContent = '공식 스토어 가격 비교를 지원하지 않는 항목입니다.';
    storePricesEmpty.classList.remove('hidden');
    return;
  }

  storePricesLoading.classList.remove('hidden');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_STORE_PRICES',
      itadId: game.itadId || null,
      appId: game.appId || null
    });

    if (selectedGameKey !== gameKey) {
      return;
    }

    storePricesLoading.classList.add('hidden');

    if (!response || !response.ok) {
      if (response?.code === 'MISSING_API_KEY') {
        storePricesEmpty.textContent = 'ITAD API 키를 설정하면 Fanatical, Humble Store 등 타 공식 스토어 가격을 함께 비교할 수 있습니다.';
        storePricesEmpty.classList.remove('hidden');
        return;
      }
      throw new Error(response?.error || '스토어 가격 비교 정보를 불러오지 못했습니다.');
    }

    const result = response.data;
    if (!result.found || !Array.isArray(result.offers) || result.offers.length === 0) {
      storePricesEmpty.textContent = '현재 비교 가능한 공식 스토어 가격 데이터가 없습니다.';
      storePricesEmpty.classList.remove('hidden');
      return;
    }

    if (result.regionFallback) {
      storePricesRegionNote.textContent = `한국(KR) 스토어 가격 데이터가 없어 ${result.country} 기준(USD) 공식 스토어 가격을 표시합니다.`;
      storePricesRegionNote.classList.remove('hidden');
    }

    currentStoreOffersState = result;
    renderStorePricesList();
  } catch (error) {
    if (selectedGameKey !== gameKey) {
      return;
    }
    storePricesLoading.classList.add('hidden');
    storePricesEmpty.textContent = `스토어 가격 비교 조회 실패: ${error.message}`;
    storePricesEmpty.classList.remove('hidden');
  }
}

// 지원 언어 상세 표 렌더링 보조 함수
function renderLanguageSupportSection(details) {
  const koSupport = details.koreanSupport || {
    status: 'unknown',
    interface: false,
    audio: false,
    subtitles: false
  };

  const applyCellState = (cellEl, isSupported) => {
    cellEl.classList.remove('supported', 'unsupported');
    if (isSupported) {
      cellEl.textContent = '✓';
      cellEl.classList.add('supported');
    } else {
      cellEl.textContent = '-';
      cellEl.classList.add('unsupported');
    }
  };

  applyCellState(koInterfaceCell, Boolean(koSupport.interface));
  applyCellState(koAudioCell, Boolean(koSupport.audio));
  applyCellState(koSubtitlesCell, Boolean(koSupport.subtitles));

  const langList = Array.isArray(details.supportedLanguages) ? details.supportedLanguages : [];
  if (langList.length > 0) {
    const formattedList = langList.map((lang) => (lang.hasAudio ? `${lang.name}*` : lang.name));
    allLanguagesText.textContent = `전체 지원 언어: ${formattedList.join(', ')}`;
    const hasAnyAudio = langList.some((lang) => lang.hasAudio);
    audioFootnoteText.classList.toggle('hidden', !hasAnyAudio);
  } else {
    allLanguagesText.textContent = '전체 지원 언어 목록이 등록되지 않았습니다.';
    audioFootnoteText.classList.add('hidden');
  }
}

// 시스템 요구사항 렌더링 보조 함수
function renderSystemRequirements(details) {
  reqGrid.textContent = '';

  let targetReq = details.pcRequirements;
  let platformName = '(Windows / PC)';

  if ((!targetReq || (!targetReq.minimum && !targetReq.recommended)) && details.macRequirements && (details.macRequirements.minimum || details.macRequirements.recommended)) {
    targetReq = details.macRequirements;
    platformName = '(macOS)';
  } else if ((!targetReq || (!targetReq.minimum && !targetReq.recommended)) && details.linuxRequirements && (details.linuxRequirements.minimum || details.linuxRequirements.recommended)) {
    targetReq = details.linuxRequirements;
    platformName = '(SteamOS / Linux)';
  }

  reqPlatformLabel.textContent = platformName;

  const minLines = extractCleanParagraphsFromHtml(targetReq?.minimum || '');
  const recLines = extractCleanParagraphsFromHtml(targetReq?.recommended || '');

  if (minLines.length === 0 && recLines.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'muted';
    emptyEl.style.fontSize = '12.5px';
    emptyEl.textContent = '등록된 시스템 요구사항 정보가 없습니다.';
    reqGrid.appendChild(emptyEl);
    return;
  }

  const createReqColumn = (titleText, lines) => {
    const box = document.createElement('div');
    box.className = 'req-box';

    const heading = document.createElement('h4');
    heading.className = 'req-box-title';
    heading.textContent = titleText;
    box.appendChild(heading);

    const ul = document.createElement('ul');
    ul.className = 'req-list';

    for (const line of lines) {
      const cleaned = line.replace(/^(최소|권장)\s*:?\s*/i, '').trim();
      if (!cleaned) {
        continue;
      }
      const li = document.createElement('li');
      li.textContent = cleaned;
      ul.appendChild(li);
    }

    box.appendChild(ul);
    return box;
  };

  if (minLines.length > 0) {
    reqGrid.appendChild(createReqColumn('최소 사양', minLines));
  }
  if (recLines.length > 0) {
    reqGrid.appendChild(createReqColumn('권장 사양', recLines));
  }
}

// DLC 목록 렌더링 보조 함수
function renderDlcList(details) {
  dlcListContainer.textContent = '';
  const totalCount = Number(details.totalDlcCount) || 0;
  const items = Array.isArray(details.dlcItems) ? details.dlcItems : [];

  if (totalCount === 0 || items.length === 0) {
    dlcCountLabel.textContent = '(0개)';
    const emptyEl = document.createElement('div');
    emptyEl.className = 'muted';
    emptyEl.style.fontSize = '12.5px';
    emptyEl.textContent = '등록된 DLC가 없습니다.';
    dlcListContainer.appendChild(emptyEl);
    return;
  }

  dlcCountLabel.textContent = totalCount > items.length
    ? `(전체 ${totalCount}개 중 상위 ${items.length}개 표시)`
    : `(${items.length}개)`;

  for (const dlc of items) {
    const link = document.createElement('a');
    link.className = 'dlc-item';
    link.href = dlc.storeUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const img = document.createElement('img');
    img.className = 'dlc-thumb';
    img.src = dlc.thumbnail;
    img.alt = dlc.name;
    img.loading = 'lazy';
    if (dlc.fallbackThumbnail && dlc.fallbackThumbnail !== dlc.thumbnail) {
      img.addEventListener('error', () => {
        if (img.src !== dlc.fallbackThumbnail) {
          img.src = dlc.fallbackThumbnail;
        }
      }, { once: true });
    }
    link.appendChild(img);

    const info = document.createElement('div');
    info.className = 'dlc-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'dlc-name';
    nameEl.textContent = dlc.name;
    info.appendChild(nameEl);
    link.appendChild(info);

    const priceWrap = document.createElement('div');
    priceWrap.className = 'dlc-price-wrap';

    if (dlc.discountPercent > 0) {
      const badge = document.createElement('span');
      badge.className = 'dlc-discount-tag';
      badge.textContent = `-${dlc.discountPercent}%`;
      priceWrap.appendChild(badge);
    }

    const priceText = document.createElement('span');
    priceText.className = 'dlc-price-text';
    if (dlc.isFree) {
      priceText.textContent = '무료';
    } else if (dlc.hasPrice) {
      priceText.textContent = formatPrice(dlc.finalPrice, 'KRW');
    } else {
      priceText.textContent = '가격 미정';
    }
    priceWrap.appendChild(priceText);

    link.appendChild(priceWrap);
    dlcListContainer.appendChild(link);
  }
}

// 사이드 패널 내 게임 상세 정보(설명, 장르, 태그, 한글 지원 상세, 메타크리틱, 사양, 출시일, 스크린샷, DLC) 반영
function renderGameDetailsInPanel(details) {
  const releaseText = details.releaseDate
    ? `출시일: ${details.releaseDate}${details.comingSoon ? ' (출시 예정)' : ''}`
    : '출시일: 미정';
  metaReleaseDate.textContent = releaseText;

  if (details.koreanSupport) {
    updateKoreanBadgeUI(details.koreanSupport);
  }

  if (details.metacritic && typeof details.metacritic.score === 'number') {
    const score = details.metacritic.score;
    metaMetacriticBadge.textContent = `Metacritic ${score}`;
    metaMetacriticBadge.classList.remove('high', 'mid', 'low', 'hidden');
    if (score >= 75) {
      metaMetacriticBadge.classList.add('high');
    } else if (score >= 50) {
      metaMetacriticBadge.classList.add('mid');
    } else {
      metaMetacriticBadge.classList.add('low');
    }
    metaMetacriticBadge.href = details.metacritic.url || `https://www.metacritic.com/search/${encodeURIComponent(details.name)}/`;
  } else {
    metaMetacriticBadge.classList.add('hidden');
  }

  metaTagsContainer.textContent = '';
  const genreList = Array.isArray(details.genres) ? details.genres : [];
  const tagList = Array.isArray(details.userTags) ? details.userTags : [];

  for (const genre of genreList) {
    const chip = document.createElement('span');
    chip.className = 'tag-chip genre';
    chip.textContent = genre;
    metaTagsContainer.appendChild(chip);
  }

  for (const tag of tagList.slice(0, 8)) {
    const chip = document.createElement('span');
    chip.className = 'tag-chip';
    chip.textContent = `#${tag}`;
    metaTagsContainer.appendChild(chip);
  }

  panelQuickMeta.classList.remove('hidden');

  screenshotsStrip.textContent = '';
  activeScreenshots = Array.isArray(details.screenshots) ? details.screenshots : [];

  if (activeScreenshots.length > 0) {
    screenshotsCountLabel.textContent = `(${activeScreenshots.length}장 · 클릭 시 확대)`;
    activeScreenshots.forEach((shot, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'screenshot-thumb-btn';
      btn.title = `스크린샷 ${idx + 1} 확대 보기`;

      const img = document.createElement('img');
      img.src = shot.thumbnail;
      img.alt = `${details.name} 스크린샷 ${idx + 1}`;
      img.loading = 'lazy';

      btn.appendChild(img);
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        openScreenshotModal(idx);
      });
      screenshotsStrip.appendChild(btn);
    });
    screenshotsSection.classList.remove('hidden');
  } else {
    screenshotsSection.classList.add('hidden');
  }

  const shortLines = extractCleanParagraphsFromHtml(details.shortDescription);
  detailShortDesc.textContent = shortLines.length > 0
    ? shortLines.join(' ')
    : '등록된 요약 설명이 없습니다.';

  const devText = details.developers && details.developers.length > 0
    ? `개발사: ${details.developers.join(', ')}`
    : '';
  const pubText = details.publishers && details.publishers.length > 0
    ? `배급사: ${details.publishers.join(', ')}`
    : '';
  detailDevPubRow.textContent = [devText, pubText].filter(Boolean).join(' / ');

  detailLongDescBody.textContent = '';
  const longLines = extractCleanParagraphsFromHtml(details.detailedDescription);
  if (longLines.length > 0) {
    for (const line of longLines) {
      const p = document.createElement('p');
      p.textContent = line;
      detailLongDescBody.appendChild(p);
    }
    detailLongDescWrap.open = false;
    detailLongDescWrap.classList.remove('hidden');
  } else {
    detailLongDescWrap.classList.add('hidden');
  }

  renderLanguageSupportSection(details);

  detailCategoriesList.textContent = '';
  const categories = Array.isArray(details.categories) ? details.categories : [];
  if (categories.length > 0) {
    for (const cat of categories) {
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.textContent = cat;
      detailCategoriesList.appendChild(chip);
    }
    categoriesSection.classList.remove('hidden');
  } else {
    categoriesSection.classList.add('hidden');
  }

  renderSystemRequirements(details);
  renderDlcList(details);

  detailsLoadingState.classList.add('hidden');
  detailsErrorState.classList.add('hidden');
  detailsContentBody.classList.remove('hidden');
}

// 사이드 패널용 상세 정보 비동기 로드
async function loadAppDetailsForPanel(game, gameKey) {
  detailsContentBody.classList.add('hidden');
  detailsErrorState.classList.add('hidden');

  if (!game.appId) {
    detailsLoadingState.classList.add('hidden');
    detailsErrorState.textContent = 'Steam AppID가 없는 항목은 상세 정보를 조회할 수 없습니다.';
    detailsErrorState.classList.remove('hidden');
    return;
  }

  detailsLoadingState.classList.remove('hidden');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_APP_DETAILS',
      appId: game.appId
    });

    if (selectedGameKey !== gameKey) {
      return;
    }

    if (!response || !response.ok) {
      throw new Error(response?.error || '게임 상세 정보를 불러오지 못했습니다.');
    }

    const details = response.data;
    if (!details || !details.found) {
      detailsLoadingState.classList.add('hidden');
      detailsErrorState.textContent = 'Steam 상점에서 해당 게임의 상세 정보를 찾을 수 없습니다.';
      detailsErrorState.classList.remove('hidden');
      return;
    }

    renderGameDetailsInPanel(details);
  } catch (error) {
    if (selectedGameKey !== gameKey) {
      return;
    }
    detailsLoadingState.classList.add('hidden');
    detailsErrorState.textContent = `상세 정보 조회 실패: ${error.message}`;
    detailsErrorState.classList.remove('hidden');
  }
}

// 사이드 패널용 ITAD 가격 이력 비동기 로드
async function loadPriceHistoryForPanel(game, gameKey) {
  const cardCurrency = game.currency || 'KRW';
  const isFree = Boolean(game.isFree);
  const hasPrice = !isFree && game.hasPrice !== false;

  if (!game.itadId && !game.appId) {
    panelLoading.classList.add('hidden');
    summaryLowestPrice.textContent = '미지원 항목';
    summaryDiffPrice.textContent = '-';
    panelEmpty.textContent = '하드웨어 또는 일반 앱 외 상품은 ITAD 가격 이력 조회를 지원하지 않습니다.';
    panelEmpty.classList.remove('hidden');
    return;
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_PRICE_HISTORY',
      itadId: game.itadId || null,
      appId: game.appId || null
    });

    if (selectedGameKey !== gameKey) {
      return;
    }

    panelLoading.classList.add('hidden');

    if (!response || !response.ok) {
      throw new Error(response?.error || '가격 이력을 불러오지 못했습니다.');
    }

    const result = response.data;

    if (!result.found || !result.history || result.history.length === 0) {
      summaryLowestPrice.textContent = isFree ? '무료 게임' : '데이터 없음';
      summaryDiffPrice.textContent = '-';
      panelEmpty.textContent = isFree
        ? '무료 플레이 게임으로 유료 가격 변동 이력이 없습니다.'
        : '이 게임의 과거 가격 변동 이력이 ITAD에 존재하지 않습니다.';
      panelEmpty.classList.remove('hidden');
      return;
    }

    const historyCurrency = result.currency || 'USD';

    if (result.regionFallback || (hasPrice && historyCurrency !== cardCurrency)) {
      panelCurrencyNote.textContent = `ITAD 한국 원화 이력이 없어 ${result.country} 기준(${historyCurrency}) 가격 흐름을 표시합니다.`;
      panelCurrencyNote.classList.remove('hidden');
    }

    if (result.historyLow) {
      const lowPrice = result.historyLow.price;
      const lowDate = formatShortDate(result.historyLow.timestamp);
      summaryLowestPrice.textContent = `${formatPrice(lowPrice, historyCurrency)} (${lowDate})`;

      if (!hasPrice) {
        summaryDiffPrice.textContent = '-';
      } else if (historyCurrency === cardCurrency) {
        const diff = cardCurrency === 'KRW'
          ? game.finalPrice - Math.round(lowPrice)
          : Number((game.finalPrice - lowPrice).toFixed(2));

        if (diff <= 0) {
          summaryDiffPrice.textContent = '역대 최저가와 동일 (또는 갱신)';
        } else {
          summaryDiffPrice.textContent = `+${formatPrice(diff, cardCurrency)} 높음`;
        }
      } else {
        summaryDiffPrice.textContent = `통화 상이 (목록 ${cardCurrency} / 이력 ${historyCurrency})`;
      }
    } else {
      summaryLowestPrice.textContent = '데이터 없음';
      summaryDiffPrice.textContent = '-';
    }

    currentHistoryState = {
      game,
      history: result.history,
      currency: historyCurrency
    };
    updateChartAndSummaryForPeriod();
  } catch (error) {
    if (selectedGameKey !== gameKey) {
      return;
    }
    panelLoading.classList.add('hidden');
    summaryLowestPrice.textContent = '조회 실패';
    summaryDiffPrice.textContent = '-';
    panelEmpty.textContent = `가격 이력 조회 실패: ${error.message}`;
    panelEmpty.classList.remove('hidden');
  }
}

// 사이드 패널 열기 (가격 이력 + 타 공식 스토어 가격 비교 + 게임 상세 정보 병렬 조회)
function openSidePanelForGame(game) {
  const gameKey = getGameUniqueKey(game);
  selectedGameKey = gameKey;
  currentHistoryState = null;
  currentStoreOffersState = null;
  updateSelectedCardUI(gameKey);

  layoutWrapper.classList.add('panel-open');
  sidePanel.setAttribute('aria-hidden', 'false');
  switchPanelSubtab('chart');

  const cardCurrency = game.currency || 'KRW';
  const isFree = Boolean(game.isFree);
  const hasPrice = !isFree && game.hasPrice !== false;

  panelGameTitle.textContent = game.name;
  if (game.englishName && game.englishName !== game.name) {
    panelEnglishSubtitle.textContent = game.englishName;
    panelEnglishSubtitle.classList.remove('hidden');
  } else {
    panelEnglishSubtitle.textContent = '';
    panelEnglishSubtitle.classList.add('hidden');
  }

  updateGuideLinksForGame(game);

  // 목록에서 미리 확보된 한국어 지원 배지가 있으면 즉시 선표시
  metaReleaseDate.textContent = '출시일: 조회 중...';
  metaMetacriticBadge.classList.add('hidden');
  metaTagsContainer.textContent = '';
  if (game.koreanSupport && game.koreanSupport.status !== 'unknown') {
    updateKoreanBadgeUI(game.koreanSupport);
    panelQuickMeta.classList.remove('hidden');
  } else {
    metaKoreanBadge.classList.add('hidden');
    panelQuickMeta.classList.add('hidden');
  }

  steamStoreLink.href = game.storeUrl;

  if (isFree) {
    summaryCurrentPrice.textContent = '무료 플레이';
    summaryRegularPrice.textContent = '무료';
  } else if (hasPrice) {
    const cutSuffix = game.discountPercent > 0 ? ` (-${game.discountPercent}%)` : ' (정가)';
    summaryCurrentPrice.textContent = `${formatPrice(game.finalPrice, cardCurrency)}${cutSuffix}`;
    summaryRegularPrice.textContent = formatPrice(game.originalPrice, cardCurrency);
  } else {
    summaryCurrentPrice.textContent = '가격 정보 없음';
    summaryRegularPrice.textContent = '-';
  }

  summaryLowestPrice.textContent = '조회 중...';
  periodLowestRow.classList.add('hidden');
  summaryDiffPrice.textContent = '-';

  panelCurrencyNote.classList.add('hidden');
  panelEmpty.classList.add('hidden');
  chartWrap.classList.add('hidden');
  panelLoading.classList.remove('hidden');
  destroyPriceChart();

  loadPriceHistoryForPanel(game, gameKey);
  loadStorePricesForPanel(game, gameKey);
  loadAppDetailsForPanel(game, gameKey);
}

// 스켈레톤 로딩 UI 출력
function renderSkeletons(count = 8) {
  gamesGrid.textContent = '';
  emptySearchBox.classList.add('hidden');
  loadMoreWrap.classList.add('hidden');
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i += 1) {
    const card = document.createElement('article');
    card.className = 'skeleton-card';

    const thumb = document.createElement('div');
    thumb.className = 'skeleton-box skeleton-thumb';

    const body = document.createElement('div');
    body.className = 'card-body';

    const line1 = document.createElement('div');
    line1.className = 'skeleton-box skeleton-line';

    const line2 = document.createElement('div');
    line2.className = 'skeleton-box skeleton-line short';

    body.appendChild(line1);
    body.appendChild(line2);
    card.appendChild(thumb);
    card.appendChild(body);
    fragment.appendChild(card);
  }

  gamesGrid.appendChild(fragment);
}

// 주간 판매 순위 부가 정보 텍스트 생성
function buildWeeklyRankMetaText(game) {
  const parts = [];

  if (game.firstTop100) {
    parts.push('신규 진입');
  } else if (typeof game.lastWeekRank === 'number' && typeof game.rank === 'number') {
    const diff = game.lastWeekRank - game.rank;
    if (diff > 0) {
      parts.push(`전주 대비 +${diff} (전주 ${game.lastWeekRank}위)`);
    } else if (diff < 0) {
      parts.push(`전주 대비 ${diff} (전주 ${game.lastWeekRank}위)`);
    } else {
      parts.push(`순위 유지 (전주 ${game.lastWeekRank}위)`);
    }
  }

  if (typeof game.consecutiveWeeks === 'number' && game.consecutiveWeeks > 0) {
    parts.push(`${game.consecutiveWeeks}주 연속`);
  }

  return parts.join(' / ');
}

// 단일 게임 카드 DOM 생성
function createGameCard(game) {
  const gameKey = getGameUniqueKey(game);
  const cardCurrency = game.currency || 'KRW';
  const isFree = Boolean(game.isFree);
  const hasPrice = !isFree && game.hasPrice !== false;

  const card = document.createElement('article');
  card.className = 'game-card';
  if (selectedGameKey !== null && gameKey === selectedGameKey) {
    card.classList.add('selected');
  }
  card.dataset.gameKey = gameKey;
  card.tabIndex = 0;

  const thumbWrap = document.createElement('div');
  thumbWrap.className = 'card-thumb-wrap';

  if (typeof game.rank === 'number' && game.rank > 0) {
    const rankBadge = document.createElement('span');
    rankBadge.className = 'rank-badge';
    rankBadge.textContent = `#${game.rank}`;
    thumbWrap.appendChild(rankBadge);
  }

  if (game.thumbnail) {
    const img = document.createElement('img');
    img.className = 'card-thumb';
    img.src = game.thumbnail;
    img.alt = game.name;
    img.loading = 'lazy';
    if (game.fallbackThumbnail && game.fallbackThumbnail !== game.thumbnail) {
      img.addEventListener('error', () => {
        if (img.src !== game.fallbackThumbnail) {
          img.src = game.fallbackThumbnail;
        }
      }, { once: true });
    }
    thumbWrap.appendChild(img);
  }

  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('h2');
  title.className = 'card-title';
  title.textContent = game.name;
  body.appendChild(title);

  if (typeof game.concurrentPlayers === 'number' && game.concurrentPlayers > 0) {
    const concurrentEl = document.createElement('div');
    concurrentEl.className = 'concurrent-info';
    const currentText = `동접 ${game.concurrentPlayers.toLocaleString('ko-KR')}명`;
    const peakText = game.peakPlayers > 0
      ? ` / 최고 ${game.peakPlayers.toLocaleString('ko-KR')}명`
      : '';
    concurrentEl.textContent = `${currentText}${peakText}`;
    body.appendChild(concurrentEl);
  } else {
    const weeklyMetaText = buildWeeklyRankMetaText(game);
    if (weeklyMetaText) {
      const rankMetaEl = document.createElement('div');
      rankMetaEl.className = 'rank-meta-info';
      rankMetaEl.textContent = weeklyMetaText;
      body.appendChild(rankMetaEl);
    }
  }

  const priceRow = document.createElement('div');
  priceRow.className = 'card-price-row';

  const badgeGroup = document.createElement('div');
  badgeGroup.className = 'badge-group';

  if (isFree) {
    const freeBadge = document.createElement('span');
    freeBadge.className = 'free-badge';
    freeBadge.textContent = '무료 플레이';
    badgeGroup.appendChild(freeBadge);
  } else if (!hasPrice) {
    const noPriceBadge = document.createElement('span');
    noPriceBadge.className = 'regular-badge';
    noPriceBadge.textContent = '가격 정보 없음';
    badgeGroup.appendChild(noPriceBadge);
  } else if (game.discountPercent > 0) {
    const badge = document.createElement('span');
    badge.className = 'discount-badge';
    badge.textContent = `-${game.discountPercent}%`;
    badgeGroup.appendChild(badge);
  } else {
    const regularBadge = document.createElement('span');
    regularBadge.className = 'regular-badge';
    regularBadge.textContent = '정가';
    badgeGroup.appendChild(regularBadge);
  }

  if (game.isHistoricalLow) {
    const lowestBadge = document.createElement('span');
    lowestBadge.className = 'lowest-badge';
    lowestBadge.textContent = '역대 최저가';
    badgeGroup.appendChild(lowestBadge);
  }

  const priceGroup = document.createElement('div');
  priceGroup.className = 'price-group';

  if (isFree) {
    const freePrice = document.createElement('span');
    freePrice.className = 'final-price';
    freePrice.textContent = '무료';
    priceGroup.appendChild(freePrice);
  } else if (hasPrice) {
    if (game.originalPrice > game.finalPrice) {
      const original = document.createElement('span');
      original.className = 'original-price';
      original.textContent = formatPrice(game.originalPrice, cardCurrency);
      priceGroup.appendChild(original);
    }

    const finalPrice = document.createElement('span');
    finalPrice.className = 'final-price';
    finalPrice.textContent = formatPrice(game.finalPrice, cardCurrency);
    priceGroup.appendChild(finalPrice);
  } else {
    const unknownPrice = document.createElement('span');
    unknownPrice.className = 'final-price';
    unknownPrice.textContent = '미정';
    priceGroup.appendChild(unknownPrice);
  }

  priceRow.appendChild(badgeGroup);
  priceRow.appendChild(priceGroup);
  body.appendChild(priceRow);

  card.appendChild(thumbWrap);
  card.appendChild(body);

  card.addEventListener('click', (event) => {
    event.stopPropagation();
    openSidePanelForGame(game);
  });

  return card;
}

// 배열 다중 정렬 헬퍼
function sortGameList(items, sortType) {
  const list = [...items];
  const priceAsc = (game) => {
    if (game.isFree) return 0;
    if (game.hasPrice === false) return Number.MAX_SAFE_INTEGER;
    return game.finalPrice;
  };
  const priceDesc = (game) => {
    if (game.isFree) return 0;
    if (game.hasPrice === false) return -1;
    return game.finalPrice;
  };

  if (sortType === 'discount-desc') {
    list.sort((a, b) => (b.discountPercent - a.discountPercent) || (priceAsc(a) - priceAsc(b)));
  } else if (sortType === 'price-asc') {
    list.sort((a, b) => (priceAsc(a) - priceAsc(b)) || (b.discountPercent - a.discountPercent));
  } else if (sortType === 'price-desc') {
    list.sort((a, b) => (priceDesc(b) - priceDesc(a)) || (b.discountPercent - a.discountPercent));
  } else if (sortType === 'name-asc') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'ko', { sensitivity: 'base' }));
  }

  return list;
}

// Steam 서버 검색 모드 종료
function exitSteamSearchMode(clearInput = true) {
  isSteamSearchMode = false;
  steamSearchQuery = '';
  steamSearchItems = [];
  steamSearchTotal = 0;
  steamSearchBanner.classList.add('hidden');

  if (clearInput) {
    searchInput.value = '';
  }

  updateTabUI();
  applyFilterAndSort();
}

// Steam 전체 서버 검색 실행 (storesearch API + 한글 별칭 변환 지원)
async function runSteamServerSearch() {
  const expanded = getExpandedSearch(searchInput.value);
  const keyword = expanded.original;

  if (!keyword) {
    exitSteamSearchMode(false);
    return;
  }

  if (isSearchingSteam) {
    return;
  }

  isSearchingSteam = true;
  steamSearchBtn.disabled = true;
  steamSearchBtn.textContent = '검색 중...';
  errorBox.classList.add('hidden');
  emptySearchBox.classList.add('hidden');
  loadMoreWrap.classList.add('hidden');
  gameCountText.textContent = `Steam 전체에서 "${keyword}" 검색 중...`;
  renderSkeletons(6);

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'SEARCH_STEAM_GAMES',
      query: keyword,
      aliasQueries: expanded.resolvedEnglishTerms
    });

    if (!response || !response.ok) {
      throw new Error(response?.error || 'Steam 서버 검색에 실패했습니다.');
    }

    const data = response.data;
    isSteamSearchMode = true;
    steamSearchQuery = data.query || keyword;
    steamSearchItems = Array.isArray(data.items) ? data.items : [];
    steamSearchTotal = typeof data.total === 'number' ? data.total : steamSearchItems.length;

    const aliasNote = data.usedAlias ? ` (별칭 변환 "${data.usedAlias}" 포함)` : '';
    steamSearchBannerText.textContent = `Steam 전체 검색 결과: "${steamSearchQuery}"${aliasNote} — 상위 ${steamSearchItems.length}건 표시`;
    steamSearchBanner.classList.remove('hidden');

    updateTabUI();
    applyFilterAndSort();
  } catch (error) {
    isSteamSearchMode = false;
    steamSearchBanner.classList.add('hidden');
    gamesGrid.textContent = '';
    gameCountText.textContent = 'Steam 서버 검색 실패';
    errorMessage.textContent = `검색 오류: ${error.message}`;
    errorBox.classList.remove('hidden');
  } finally {
    isSearchingSteam = false;
    steamSearchBtn.disabled = false;
    steamSearchBtn.textContent = '스팀 검색';
  }
}

// 현재 활성 탭/모드에 맞춰 필터링 및 정렬 후 화면 렌더링
function applyFilterAndSort() {
  const rawQuery = searchInput.value;
  const expandedSearch = getExpandedSearch(rawQuery);
  const hasKeyword = expandedSearch.terms.length > 0;
  const sortType = sortSelect.value;
  const koreanOnly = koreanOnlyCheckbox.checked;

  if (rawQuery.length > 0) {
    clearSearchBtn.classList.remove('hidden');
  } else {
    clearSearchBtn.classList.add('hidden');
  }

  gamesGrid.textContent = '';

  // 1. Steam 서버 검색 모드 렌더링
  if (isSteamSearchMode) {
    let filtered = [...steamSearchItems];
    if (koreanOnly) {
      filtered = filtered.filter((game) => isKoreanSupportedGame(game));
    }
    const sorted = sortGameList(filtered, sortType);

    if (sorted.length === 0) {
      emptySearchText.textContent = koreanOnly
        ? `"${steamSearchQuery}" 검색 결과 중 한국어를 지원하는 게임이 없습니다.`
        : `Steam 상점에서 "${steamSearchQuery}"에 해당하는 게임을 찾지 못했습니다.`;
      emptySteamSearchBtn.classList.add('hidden');
      emptySearchBox.classList.remove('hidden');
      gameCountText.textContent = 'Steam 전체 검색 결과 0개';
      updateLoadMoreUI();
      return;
    }

    emptySearchBox.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    for (const game of sorted) {
      fragment.appendChild(createGameCard(game));
    }
    gamesGrid.appendChild(fragment);
    gameCountText.textContent = koreanOnly
      ? `Steam 검색 결과 ${steamSearchItems.length}개 중 한국어 지원 ${sorted.length}개 표시`
      : `Steam 전체 검색 결과 ${sorted.length}개${steamSearchTotal > sorted.length ? ` (전체 일치 ${steamSearchTotal}건 중 상위 결과)` : ''}`;
    updateLoadMoreUI();
    return;
  }

  // 2. 동시 접속자 인기 차트 탭 렌더링
  if (activeTab === 'popular') {
    const saleOnly = chartSaleOnlyCheckbox.checked;
    let filtered = [...popularChartItems];

    if (koreanOnly) {
      filtered = filtered.filter((game) => isKoreanSupportedGame(game));
    }
    if (saleOnly) {
      filtered = filtered.filter((game) => game.discountPercent > 0);
    }
    if (hasKeyword) {
      filtered = filtered.filter((game) => matchesGameQuery(game, expandedSearch));
    }

    const sorted = sortGameList(filtered, sortType);

    if (popularChartItems.length === 0) {
      emptySearchBox.classList.add('hidden');
      gameCountText.textContent = '표시할 동시 접속자 차트 데이터가 없습니다.';
      updateLoadMoreUI();
      return;
    }

    if (sorted.length === 0) {
      emptySearchText.textContent = hasKeyword
        ? `동시 접속자 차트 TOP ${popularChartItems.length}에 조건과 일치하는 "${rawQuery.trim()}" 게임이 없습니다. Steam 전체에서 직접 검색할 수 있습니다.`
        : '현재 필터 조건(한국어 지원 / 할인 중)과 일치하는 인기 차트 게임이 없습니다.';
      emptySteamSearchBtn.classList.toggle('hidden', !hasKeyword);
      emptySearchBox.classList.remove('hidden');
      gameCountText.textContent = `동시 접속자 차트 ${popularChartItems.length}개 중 0개 표시`;
      updateLoadMoreUI();
      return;
    }

    emptySearchBox.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    for (const game of sorted) {
      fragment.appendChild(createGameCard(game));
    }
    gamesGrid.appendChild(fragment);

    const onSaleCount = popularChartItems.filter((g) => g.discountPercent > 0).length;
    if (hasKeyword || saleOnly || koreanOnly) {
      gameCountText.textContent = `동시 접속자 차트 ${popularChartItems.length}개 중 ${sorted.length}개 표시 (할인 중 ${onSaleCount}개)`;
    } else {
      gameCountText.textContent = `실시간 동시 접속자 차트 TOP ${popularChartItems.length} (할인 중 ${onSaleCount}개)`;
    }

    if (popularSavedAt) {
      lastUpdatedText.textContent = `마지막 업데이트: ${formatDateTime(popularSavedAt)}`;
    }
    updateLoadMoreUI();
    return;
  }

  // 3. 주간 판매 순위 탭 렌더링
  if (activeTab === 'top-sellers') {
    const regionState = topSellersStateByRegion[topSellersRegion];
    const sourceItems = regionState ? regionState.items : [];
    const regionLabel = topSellersRegion === 'GLOBAL' ? '글로벌' : '한국';
    const saleOnly = chartSaleOnlyCheckbox.checked;

    let filtered = [...sourceItems];
    if (koreanOnly) {
      filtered = filtered.filter((game) => isKoreanSupportedGame(game));
    }
    if (saleOnly) {
      filtered = filtered.filter((game) => game.discountPercent > 0);
    }
    if (hasKeyword) {
      filtered = filtered.filter((game) => matchesGameQuery(game, expandedSearch));
    }

    const sorted = sortGameList(filtered, sortType);

    if (sourceItems.length === 0) {
      emptySearchBox.classList.add('hidden');
      gameCountText.textContent = `표시할 ${regionLabel} 주간 판매 순위 데이터가 없습니다.`;
      updateLoadMoreUI();
      return;
    }

    if (sorted.length === 0) {
      emptySearchText.textContent = hasKeyword
        ? `${regionLabel} 주간 판매 순위 TOP ${sourceItems.length}에 조건과 일치하는 "${rawQuery.trim()}" 게임이 없습니다. Steam 전체에서 직접 검색할 수 있습니다.`
        : `현재 필터 조건(한국어 지원 / 할인 중)과 일치하는 ${regionLabel} 주간 판매 순위 게임이 없습니다.`;
      emptySteamSearchBtn.classList.toggle('hidden', !hasKeyword);
      emptySearchBox.classList.remove('hidden');
      gameCountText.textContent = `${regionLabel} 주간 판매 순위 ${sourceItems.length}개 중 0개 표시`;
      updateLoadMoreUI();
      return;
    }

    emptySearchBox.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    for (const game of sorted) {
      fragment.appendChild(createGameCard(game));
    }
    gamesGrid.appendChild(fragment);

    const onSaleCount = sourceItems.filter((g) => g.discountPercent > 0).length;
    const weekPrefix = regionState.startDate ? `${formatShortDate(regionState.startDate)} 주차 ` : '';

    if (hasKeyword || saleOnly || koreanOnly) {
      gameCountText.textContent = `${weekPrefix}${regionLabel} 주간 판매 순위 ${sourceItems.length}개 중 ${sorted.length}개 표시 (할인 중 ${onSaleCount}개)`;
    } else {
      gameCountText.textContent = `${weekPrefix}${regionLabel} 주간 판매 순위 TOP ${sourceItems.length} (할인 중 ${onSaleCount}개)`;
    }

    if (regionState.savedAt) {
      lastUpdatedText.textContent = `마지막 업데이트: ${formatDateTime(regionState.savedAt)}`;
    }
    updateLoadMoreUI();
    return;
  }

  // 4. 기본 할인 목록 탭 렌더링
  let filtered = [...allSalesItems];
  if (koreanOnly) {
    filtered = filtered.filter((game) => isKoreanSupportedGame(game));
  }
  if (hasKeyword) {
    filtered = filtered.filter((game) => matchesGameQuery(game, expandedSearch));
  }

  const sorted = sortGameList(filtered, sortType);

  if (allSalesItems.length === 0) {
    emptySearchBox.classList.add('hidden');
    loadMoreWrap.classList.add('hidden');
    gameCountText.textContent = '현재 표시할 할인 게임이 없습니다.';
    return;
  }

  if (sorted.length === 0) {
    emptySearchText.textContent = hasKeyword
      ? `현재 불러온 ${allSalesItems.length}개 목록에 조건과 일치하는 "${rawQuery.trim()}" 게임이 없습니다. Steam 전체에서 직접 검색할 수 있습니다.`
      : `현재 불러온 ${allSalesItems.length}개 목록 중 한국어를 지원하는 게임이 없습니다. 하단 '더 보기'로 목록을 확장하거나 필터를 해제해 보세요.`;
    emptySteamSearchBtn.classList.toggle('hidden', !hasKeyword);
    emptySearchBox.classList.remove('hidden');
    gameCountText.textContent = `불러온 ${allSalesItems.length}개 중 0개 표시`;
    updateLoadMoreUI();
    return;
  }

  emptySearchBox.classList.add('hidden');

  const fragment = document.createDocumentFragment();
  for (const game of sorted) {
    fragment.appendChild(createGameCard(game));
  }
  gamesGrid.appendChild(fragment);

  if (hasKeyword || koreanOnly) {
    gameCountText.textContent = `불러온 ${allSalesItems.length}개 중 ${sorted.length}개 표시${koreanOnly ? ' (한국어 지원)' : ''}`;
  } else {
    gameCountText.textContent = `할인 중인 게임 ${allSalesItems.length}개 표시${hasMore ? ' (추가 목록 있음)' : ''}`;
  }

  if (salesSavedAt) {
    lastUpdatedText.textContent = `마지막 업데이트: ${formatDateTime(salesSavedAt)}`;
  }

  updateLoadMoreUI();
}

// 필터 및 검색 초기화
function resetSearchFilter() {
  koreanOnlyCheckbox.checked = false;
  chartSaleOnlyCheckbox.checked = false;
  exitSteamSearchMode(true);
  searchInput.focus();
}

// 할인 목록 불러오기
async function loadSales(forceRefresh = false) {
  isSteamSearchMode = false;
  steamSearchQuery = '';
  steamSearchItems = [];
  steamSearchBanner.classList.add('hidden');

  errorBox.classList.add('hidden');
  emptySearchBox.classList.add('hidden');
  fallbackBanner.classList.add('hidden');
  refreshBtn.disabled = true;
  gameCountText.textContent = '할인 게임을 불러오는 중입니다...';
  renderSkeletons(8);

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_SALES',
      forceRefresh,
      offset: 0
    });

    if (!response || !response.ok) {
      throw new Error(response?.error || '할인 목록을 불러오지 못했습니다.');
    }

    const data = response.data;
    allSalesItems = Array.isArray(data.items) ? data.items : [];
    salesSavedAt = data.savedAt || Date.now();
    currentCountry = data.country || 'KR';
    nextOffset = typeof data.nextOffset === 'number' ? data.nextOffset : allSalesItems.length;
    hasMore = Boolean(data.hasMore);

    updateTabUI();
    applyFilterAndSort();

    if (data.staleFallback) {
      showInfoBanner(`네트워크 오류(${data.warning})로 인해 마지막으로 저장된 캐시 데이터를 표시합니다.`);
    } else if (data.source === 'steam_fallback') {
      showInfoBanner('ITAD API 키가 없어 Steam 대표 특가 목록만 표시 중입니다. API 키를 설정하면 전체 할인 목록과 더 보기 기능을 이용할 수 있습니다.');
    }
  } catch (error) {
    allSalesItems = [];
    hasMore = false;
    nextOffset = 0;
    gamesGrid.textContent = '';
    loadMoreWrap.classList.add('hidden');
    gameCountText.textContent = '할인 목록 불러오기 실패';
    errorMessage.textContent = `오류가 발생했습니다: ${error.message}`;
    errorBox.classList.remove('hidden');
  } finally {
    refreshBtn.disabled = false;
  }
}

// 스팀 실시간 동시 접속자 차트(TOP 100) 불러오기
async function loadPopularCharts(forceRefresh = false) {
  isSteamSearchMode = false;
  steamSearchQuery = '';
  steamSearchItems = [];
  steamSearchBanner.classList.add('hidden');

  errorBox.classList.add('hidden');
  emptySearchBox.classList.add('hidden');
  fallbackBanner.classList.add('hidden');
  refreshBtn.disabled = true;
  gameCountText.textContent = '스팀 동시 접속자 차트 TOP 100을 불러오는 중입니다...';
  renderSkeletons(8);

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_POPULAR_CHARTS',
      forceRefresh
    });

    if (!response || !response.ok) {
      throw new Error(response?.error || '동시 접속자 차트를 불러오지 못했습니다.');
    }

    const data = response.data;
    popularChartItems = Array.isArray(data.items) ? data.items : [];
    popularSavedAt = data.savedAt || Date.now();
    popularLoaded = true;

    updateTabUI();
    applyFilterAndSort();

    if (data.staleFallback) {
      showInfoBanner(`네트워크 오류(${data.warning})로 인해 마지막으로 저장된 동시 접속자 차트 캐시를 표시합니다.`);
    }
  } catch (error) {
    gamesGrid.textContent = '';
    gameCountText.textContent = '동시 접속자 차트 불러오기 실패';
    errorMessage.textContent = `오류가 발생했습니다: ${error.message}`;
    errorBox.classList.remove('hidden');
  } finally {
    refreshBtn.disabled = false;
  }
}

// 스팀 주간 판매 순위(TOP 100) 불러오기
async function loadWeeklyTopSellers(region = topSellersRegion, forceRefresh = false) {
  const targetRegion = region === 'GLOBAL' ? 'GLOBAL' : 'KR';
  topSellersRegion = targetRegion;
  topSellersRegionSelect.value = targetRegion;

  isSteamSearchMode = false;
  steamSearchQuery = '';
  steamSearchItems = [];
  steamSearchBanner.classList.add('hidden');

  errorBox.classList.add('hidden');
  emptySearchBox.classList.add('hidden');
  fallbackBanner.classList.add('hidden');
  refreshBtn.disabled = true;
  const regionLabel = targetRegion === 'GLOBAL' ? '글로벌' : '한국';
  gameCountText.textContent = `스팀 ${regionLabel} 주간 판매 순위 TOP 100을 불러오는 중입니다...`;
  renderSkeletons(8);

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_WEEKLY_TOP_SELLERS',
      region: targetRegion,
      forceRefresh
    });

    if (!response || !response.ok) {
      throw new Error(response?.error || '주간 판매 순위를 불러오지 못했습니다.');
    }

    const data = response.data;
    topSellersStateByRegion[targetRegion] = {
      loaded: true,
      items: Array.isArray(data.items) ? data.items : [],
      startDate: data.startDate || null,
      savedAt: data.savedAt || Date.now()
    };

    updateTabUI();
    applyFilterAndSort();

    if (data.staleFallback) {
      showInfoBanner(`네트워크 오류(${data.warning})로 인해 마지막으로 저장된 주간 판매 순위 캐시를 표시합니다.`);
    }
  } catch (error) {
    gamesGrid.textContent = '';
    gameCountText.textContent = '주간 판매 순위 불러오기 실패';
    errorMessage.textContent = `오류가 발생했습니다: ${error.message}`;
    errorBox.classList.remove('hidden');
  } finally {
    refreshBtn.disabled = false;
  }
}

// 탭 전환 핸들러
function switchTab(nextTab) {
  if (!nextTab || (nextTab === activeTab && !isSteamSearchMode)) {
    return;
  }

  activeTab = nextTab;
  isSteamSearchMode = false;
  steamSearchBanner.classList.add('hidden');
  errorBox.classList.add('hidden');
  fallbackBanner.classList.add('hidden');
  updateTabUI();

  if (activeTab === 'popular') {
    if (!popularLoaded) {
      loadPopularCharts(false);
    } else {
      applyFilterAndSort();
    }
  } else if (activeTab === 'top-sellers') {
    const regionState = topSellersStateByRegion[topSellersRegion];
    if (!regionState || !regionState.loaded) {
      loadWeeklyTopSellers(topSellersRegion, false);
    } else {
      applyFilterAndSort();
    }
  } else {
    applyFilterAndSort();
  }
}

// 하단 '더 보기' 클릭 시 다음 페이지 추가 불러오기
async function loadMoreSales() {
  if (isLoadingMore || !hasMore || isSteamSearchMode || activeTab !== 'sales') {
    return;
  }

  isLoadingMore = true;
  updateLoadMoreUI();

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_SALES',
      forceRefresh: false,
      offset: nextOffset,
      country: currentCountry
    });

    if (!response || !response.ok) {
      throw new Error(response?.error || '추가 할인 목록을 불러오지 못했습니다.');
    }

    const data = response.data;
    const incoming = Array.isArray(data.items) ? data.items : [];
    const existingKeys = new Set(allSalesItems.map((item) => getGameUniqueKey(item)));

    for (const item of incoming) {
      const key = getGameUniqueKey(item);
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        allSalesItems.push(item);
      }
    }

    nextOffset = typeof data.nextOffset === 'number' ? data.nextOffset : nextOffset + incoming.length;
    hasMore = Boolean(data.hasMore) && incoming.length > 0;
  } catch (error) {
    showInfoBanner(`추가 목록 조회 실패: ${error.message}`);
  } finally {
    isLoadingMore = false;
    applyFilterAndSort();
  }
}

// 현재 활성 탭 새로고침
function refreshActiveTab() {
  if (activeTab === 'popular') {
    loadPopularCharts(true);
  } else if (activeTab === 'top-sellers') {
    loadWeeklyTopSellers(topSellersRegion, true);
  } else {
    loadSales(true);
  }
}

// 옵션 페이지에서 키를 저장했을 때 배너 및 할인 목록 갱신
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.itadApiKey) {
    checkApiKeyStatus();
    if (activeTab === 'sales') {
      loadSales(true);
    }
  }
});

// 탭 전환 및 차트 전용 필터 이벤트
tabSalesBtn.addEventListener('click', () => switchTab('sales'));
tabPopularBtn.addEventListener('click', () => switchTab('popular'));
tabTopSellersBtn.addEventListener('click', () => switchTab('top-sellers'));
koreanOnlyCheckbox.addEventListener('change', applyFilterAndSort);
chartSaleOnlyCheckbox.addEventListener('change', applyFilterAndSort);

topSellersRegionSelect.addEventListener('change', () => {
  const nextRegion = topSellersRegionSelect.value === 'GLOBAL' ? 'GLOBAL' : 'KR';
  const regionState = topSellersStateByRegion[nextRegion];
  if (regionState && regionState.loaded) {
    topSellersRegion = nextRegion;
    applyFilterAndSort();
  } else {
    loadWeeklyTopSellers(nextRegion, false);
  }
});

// 사이드 패널 하위 탭 전환 및 스토어 DRM 필터 이벤트
panelSubtabChartBtn.addEventListener('click', () => switchPanelSubtab('chart'));
panelSubtabDetailsBtn.addEventListener('click', () => switchPanelSubtab('details'));
steamDrmOnlyCheckbox.addEventListener('change', renderStorePricesList);

// 기간 선택 버튼 클릭 이벤트
periodButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextPeriod = btn.dataset.period;
    if (!nextPeriod || nextPeriod === selectedPeriod) {
      return;
    }
    selectedPeriod = nextPeriod;
    updatePeriodButtonsUI(selectedPeriod);
    updateChartAndSummaryForPeriod();
  });
});

// 검색창 입력 및 Enter 이벤트
searchInput.addEventListener('input', () => {
  if (isSteamSearchMode && searchInput.value.trim() !== steamSearchQuery) {
    isSteamSearchMode = false;
    steamSearchBanner.classList.add('hidden');
    updateTabUI();
  }
  applyFilterAndSort();
});

searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    runSteamServerSearch();
  }
});

steamSearchBtn.addEventListener('click', runSteamServerSearch);
emptySteamSearchBtn.addEventListener('click', runSteamServerSearch);
exitSteamSearchBtn.addEventListener('click', () => exitSteamSearchMode(true));

clearSearchBtn.addEventListener('click', resetSearchFilter);
resetFilterBtn.addEventListener('click', resetSearchFilter);
sortSelect.addEventListener('change', applyFilterAndSort);
loadMoreBtn.addEventListener('click', loadMoreSales);

// 스크린샷 모달 이벤트
closeModalBtn.addEventListener('click', closeScreenshotModal);
prevScreenshotBtn.addEventListener('click', () => openScreenshotModal(activeScreenshotIndex - 1));
nextScreenshotBtn.addEventListener('click', () => openScreenshotModal(activeScreenshotIndex + 1));

screenshotModal.addEventListener('click', (event) => {
  if (event.target === screenshotModal) {
    closeScreenshotModal();
  }
});

// 패널 닫기 및 키보드 단축키 이벤트
closePanelBtn.addEventListener('click', closeSidePanel);

document.addEventListener('keydown', (event) => {
  if (!screenshotModal.classList.contains('hidden')) {
    if (event.key === 'Escape') {
      closeScreenshotModal();
    } else if (event.key === 'ArrowLeft') {
      openScreenshotModal(activeScreenshotIndex - 1);
    } else if (event.key === 'ArrowRight') {
      openScreenshotModal(activeScreenshotIndex + 1);
    }
    return;
  }

  if (event.key === 'Escape' && layoutWrapper.classList.contains('panel-open')) {
    closeSidePanel();
  }
});

mainContent.addEventListener('click', (event) => {
  if (!screenshotModal.classList.contains('hidden')) {
    return;
  }
  if (layoutWrapper.classList.contains('panel-open') && !event.target.closest('.game-card')) {
    closeSidePanel();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  checkApiKeyStatus();
  updateTabUI();
  loadSales(false);
});

openOptionsBtn.addEventListener('click', openOptionsPage);
bannerOptionsBtn.addEventListener('click', openOptionsPage);
refreshBtn.addEventListener('click', refreshActiveTab);
retryBtn.addEventListener('click', refreshActiveTab);