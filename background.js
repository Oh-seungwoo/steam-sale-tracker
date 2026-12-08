// background.js - 서비스 워커 (Steam/ITAD API 호출, 전체 기간 이력 조회, 캐싱 일원화)

const STORAGE_KEYS = {
  ITAD_API_KEY: "itadApiKey",
  SALES_CACHE: "steamSalesCache",
  ITAD_ID_MAP: "itadIdMapCache",
  PRICE_HISTORY_CACHE: "itadPriceHistoryCache_v2",
};

const CACHE_TTL_MS = {
  SALES: 60 * 60 * 1000, // 할인 목록: 1시간
  HISTORY: 12 * 60 * 60 * 1000, // 가격 이력: 12시간
};

// ITAD에서 Steam 스토어의 고유 ID
const ITAD_STEAM_SHOP_ID = 61;

// 전체 기간 조회용 시작 시점 (ISO 8601 형식)
const ITAD_HISTORY_SINCE_ALL = "2012-01-01T00:00:00Z";

// 1. 확장 아이콘 클릭 시 대시보드 새 탭 열기 (이미 열려 있으면 해당 탭 활성화)
chrome.action.onClicked.addListener(async () => {
  const dashboardUrl = chrome.runtime.getURL("dashboard/dashboard.html");
  const existingTabs = await chrome.tabs.query({ url: dashboardUrl });

  if (existingTabs.length > 0 && existingTabs[0].id !== undefined) {
    await chrome.tabs.update(existingTabs[0].id, { active: true });
    if (existingTabs[0].windowId !== undefined) {
      await chrome.windows.update(existingTabs[0].windowId, { focused: true });
    }
  } else {
    await chrome.tabs.create({ url: dashboardUrl });
  }
});

// 2. 저장된 ITAD API 키 조회
async function getSavedItadApiKey() {
  const result = await chrome.storage.local.get([STORAGE_KEYS.ITAD_API_KEY]);
  return (result[STORAGE_KEYS.ITAD_API_KEY] || "").trim();
}

// 3. ITAD API 키 유효성 테스트
async function testItadApiKey(apiKey) {
  const trimmedKey = (apiKey || "").trim();
  if (!trimmedKey) {
    throw new Error("API 키가 입력되지 않았습니다.");
  }

  const testUrl = `https://api.isthereanydeal.com/games/lookup/v1?appid=730&key=${encodeURIComponent(trimmedKey)}`;
  const response = await fetch(testUrl, { method: "GET" });

  if (response.status === 401 || response.status === 403) {
    throw new Error("유효하지 않거나 권한이 없는 API 키입니다.");
  }

  if (!response.ok) {
    let detail = "";
    try {
      detail = await response.text();
    } catch (_) {
      detail = "";
    }
    throw new Error(
      `ITAD 서버 응답 오류 (HTTP ${response.status})${detail ? ` - ${detail}` : ""}`,
    );
  }

  return { valid: true };
}

// 4. Steam Store API 원화 할인 목록 조회 및 정제
async function fetchSteamSalesFromApi() {
  const url =
    "https://store.steampowered.com/api/featuredcategories?cc=kr&l=koreana";
  const response = await fetch(url, { method: "GET" });

  if (!response.ok) {
    throw new Error(`Steam API 응답 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const rawItems = json?.specials?.items;

  if (!Array.isArray(rawItems)) {
    throw new Error(
      "Steam API 응답에서 할인 목록(specials.items)을 찾을 수 없습니다.",
    );
  }

  const seenIds = new Set();
  const normalized = [];

  for (const item of rawItems) {
    if (!item || !item.id || seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);

    const originalPrice =
      typeof item.original_price === "number"
        ? Math.round(item.original_price / 100)
        : 0;
    const finalPrice =
      typeof item.final_price === "number"
        ? Math.round(item.final_price / 100)
        : 0;

    normalized.push({
      appId: item.id,
      name: item.name || "이름 없음",
      discountPercent: Number(item.discount_percent) || 0,
      originalPrice,
      finalPrice,
      currency: item.currency || "KRW",
      thumbnail:
        item.large_capsule_image ||
        item.header_image ||
        item.small_capsule_image ||
        "",
      storeUrl: `https://store.steampowered.com/app/${item.id}/`,
    });
  }

  return normalized;
}

// 5. 할인 목록 조회 (1시간 캐시 + 실패 시 기존 캐시 폴백)
async function handleGetSales(forceRefresh = false) {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.SALES_CACHE]);
  const cache = stored[STORAGE_KEYS.SALES_CACHE];
  const now = Date.now();

  if (
    !forceRefresh &&
    cache &&
    Array.isArray(cache.data) &&
    now - cache.savedAt < CACHE_TTL_MS.SALES
  ) {
    return {
      items: cache.data,
      savedAt: cache.savedAt,
      fromCache: true,
      staleFallback: false,
    };
  }

  try {
    const items = await fetchSteamSalesFromApi();
    const savedAt = Date.now();

    await chrome.storage.local.set({
      [STORAGE_KEYS.SALES_CACHE]: {
        data: items,
        savedAt,
      },
    });

    return {
      items,
      savedAt,
      fromCache: false,
      staleFallback: false,
    };
  } catch (error) {
    if (cache && Array.isArray(cache.data) && cache.data.length > 0) {
      return {
        items: cache.data,
        savedAt: cache.savedAt,
        fromCache: true,
        staleFallback: true,
        warning: error.message,
      };
    }
    throw error;
  }
}

// 6. Steam AppID -> ITAD 게임 ID 매칭 (영구 캐시 적용)
async function lookupItadGameId(appId, apiKey) {
  const appIdKey = String(appId);
  const stored = await chrome.storage.local.get([STORAGE_KEYS.ITAD_ID_MAP]);
  const idMap = stored[STORAGE_KEYS.ITAD_ID_MAP] || {};

  if (idMap[appIdKey] && idMap[appIdKey].id) {
    return idMap[appIdKey];
  }

  const url = `https://api.isthereanydeal.com/games/lookup/v1?key=${encodeURIComponent(apiKey)}&appid=${encodeURIComponent(appIdKey)}`;
  const response = await fetch(url, { method: "GET" });

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      "ITAD API 키가 유효하지 않습니다. 설정에서 키를 확인해 주세요.",
    );
  }

  if (!response.ok) {
    throw new Error(`ITAD 게임 매칭 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  if (!json || !json.found || !json.game || !json.game.id) {
    return null;
  }

  const mapped = {
    id: json.game.id,
    title: json.game.title || "",
    slug: json.game.slug || "",
  };

  idMap[appIdKey] = mapped;
  await chrome.storage.local.set({ [STORAGE_KEYS.ITAD_ID_MAP]: idMap });

  return mapped;
}

// 7. ITAD 가격 이력 조회 요청 (전체 기간 since 파라미터 적용)
async function requestItadHistory(
  itadId,
  apiKey,
  country,
  useFullSince = true,
) {
  let url =
    `https://api.isthereanydeal.com/games/history/v2` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&id=${encodeURIComponent(itadId)}` +
    `&country=${encodeURIComponent(country)}` +
    `&shops=${ITAD_STEAM_SHOP_ID}`;

  if (useFullSince) {
    url += `&since=${encodeURIComponent(ITAD_HISTORY_SINCE_ALL)}`;
  }

  const response = await fetch(url, { method: "GET" });

  // 특정 항목에서 since 파라미터 형식 거부(400) 시 기본 기간으로 폴백 재요청
  if (response.status === 400 && useFullSince) {
    return requestItadHistory(itadId, apiKey, country, false);
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      "ITAD API 키가 유효하지 않습니다. 설정에서 키를 확인해 주세요.",
    );
  }

  if (response.status === 429) {
    throw new Error(
      "ITAD API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.",
    );
  }

  if (!response.ok) {
    throw new Error(`ITAD 가격 이력 조회 오류 (HTTP ${response.status})`);
  }

  const rawList = await response.json();
  if (!Array.isArray(rawList)) {
    return [];
  }

  // 날짜 오름차순 정렬 및 필드 정제
  const points = rawList
    .filter(
      (entry) => entry && entry.timestamp && entry.deal && entry.deal.price,
    )
    .map((entry) => ({
      timestamp: entry.timestamp,
      price: Number(entry.deal.price.amount),
      regular: entry.deal.regular ? Number(entry.deal.regular.amount) : null,
      cut: typeof entry.deal.cut === "number" ? entry.deal.cut : 0,
      currency: entry.deal.price.currency || "",
    }))
    .filter((pt) => !Number.isNaN(pt.price))
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );

  return points;
}

// 8. 가격 이력에서 역대 최저가 계산
function computeHistoryLow(points) {
  if (!points || points.length === 0) {
    return null;
  }

  let lowest = points[0];
  for (const pt of points) {
    if (pt.price < lowest.price) {
      lowest = pt;
    }
  }

  return {
    price: lowest.price,
    regular: lowest.regular,
    cut: lowest.cut,
    currency: lowest.currency,
    timestamp: lowest.timestamp,
  };
}

// 9. 게임별 가격 이력 조회 (12시간 캐시 + KR 실패/빈 응답 시 US 폴백)
async function handleGetPriceHistory(appId, forceRefresh = false) {
  const apiKey = await getSavedItadApiKey();
  if (!apiKey) {
    const err = new Error(
      "ITAD API 키가 설정되지 않았습니다. 설정 페이지에서 API 키를 입력해 주세요.",
    );
    err.code = "MISSING_API_KEY";
    throw err;
  }

  const gameMeta = await lookupItadGameId(appId, apiKey);
  if (!gameMeta) {
    return {
      found: false,
      appId,
      itadId: null,
      country: "KR",
      currency: "",
      regionFallback: false,
      history: [],
      historyLow: null,
      savedAt: Date.now(),
    };
  }

  const stored = await chrome.storage.local.get([
    STORAGE_KEYS.PRICE_HISTORY_CACHE,
  ]);
  const historyCache = stored[STORAGE_KEYS.PRICE_HISTORY_CACHE] || {};
  const cachedEntry = historyCache[gameMeta.id];
  const now = Date.now();

  if (
    !forceRefresh &&
    cachedEntry &&
    now - cachedEntry.savedAt < CACHE_TTL_MS.HISTORY
  ) {
    return {
      ...cachedEntry.data,
      fromCache: true,
      staleFallback: false,
    };
  }

  try {
    let country = "KR";
    let regionFallback = false;
    let points = await requestItadHistory(gameMeta.id, apiKey, "KR", true);

    if (points.length === 0) {
      const usPoints = await requestItadHistory(
        gameMeta.id,
        apiKey,
        "US",
        true,
      );
      if (usPoints.length > 0) {
        points = usPoints;
        country = "US";
        regionFallback = true;
      }
    }

    const currency =
      points.length > 0 ? points[points.length - 1].currency : "";
    const historyLow = computeHistoryLow(points);
    const savedAt = Date.now();

    const payload = {
      found: true,
      appId,
      itadId: gameMeta.id,
      itadTitle: gameMeta.title,
      country,
      currency,
      regionFallback,
      history: points,
      historyLow,
      savedAt,
    };

    historyCache[gameMeta.id] = {
      data: payload,
      savedAt,
    };
    await chrome.storage.local.set({
      [STORAGE_KEYS.PRICE_HISTORY_CACHE]: historyCache,
    });

    return {
      ...payload,
      fromCache: false,
      staleFallback: false,
    };
  } catch (error) {
    if (cachedEntry && cachedEntry.data) {
      return {
        ...cachedEntry.data,
        fromCache: true,
        staleFallback: true,
        warning: error.message,
      };
    }
    throw error;
  }
}

// 10. 메시지 리스너 (비동기 응답을 위해 반드시 return true 반환)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) {
    return false;
  }

  if (message.type === "TEST_ITAD_KEY") {
    testItadApiKey(message.apiKey)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "GET_API_KEY_STATUS") {
    getSavedItadApiKey()
      .then((key) => sendResponse({ ok: true, data: { hasKey: Boolean(key) } }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "GET_SALES") {
    handleGetSales(Boolean(message.forceRefresh))
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "GET_PRICE_HISTORY") {
    handleGetPriceHistory(message.appId, Boolean(message.forceRefresh))
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error.message,
          code: error.code || "",
        }),
      );
    return true;
  }

  return false;
});
