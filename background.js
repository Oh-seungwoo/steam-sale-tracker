// background.js - 서비스 워커 (할인 목록 + 인기 차트 + 한글 지원 여부 + 게임 상세·인기 태그·DLC + 타 공식 스토어 비교 + 가격 이력 캐싱)

const STORAGE_KEYS = {
  ITAD_API_KEY: 'itadApiKey',
  SALES_CACHE: 'itadSteamSalesCache_v4',
  POPULAR_CACHE: 'steamPopularChartsCache_v2',
  TOP_SELLERS_CACHE: 'steamWeeklyTopSellersCache_v2',
  APP_DETAILS_CACHE: 'steamAppDetailsCache_v4',
  TAG_LIST_CACHE: 'steamKoreanTagListCache_v3',
  STORE_PRICES_CACHE: 'itadStorePricesCache_v2',
  ITAD_ID_MAP: 'itadIdMapCache',
  PRICE_HISTORY_CACHE: 'itadPriceHistoryCache_v2'
};

const CACHE_TTL_MS = {
  SALES: 60 * 60 * 1000,               // 할인 목록 첫 페이지: 1시간
  POPULAR: 15 * 60 * 1000,             // 실시간 동시 접속자 차트: 15분
  TOP_SELLERS: 30 * 60 * 1000,         // 주간 판매 순위: 30분
  APP_DETAILS: 6 * 60 * 60 * 1000,     // 게임 상세 정보 및 DLC: 6시간
  TAG_LIST: 7 * 24 * 60 * 60 * 1000,   // 한국어·영문 태그 사전: 7일
  STORE_PRICES: 30 * 60 * 1000,        // 타 공식 스토어 현재가 비교: 30분
  HISTORY: 12 * 60 * 60 * 1000         // 가격 이력: 12시간
};

// ITAD에서 Steam 스토어의 고유 ID
const ITAD_STEAM_SHOP_ID = 61;

// Steam ELanguage 열거형에서 한국어(Korean) 코드
const STEAM_ELANGUAGE_KOREAN = 4;

// 페이지당 조회할 할인 게임 수
const DEALS_PAGE_LIMIT = 40;

// 전체 기간 조회용 시작 시점 (ISO 8601 형식)
const ITAD_HISTORY_SINCE_ALL = '2012-01-01T00:00:00Z';

// 1. 확장 아이콘 클릭 시 대시보드 새 탭 열기
chrome.action.onClicked.addListener(async () => {
  const dashboardUrl = chrome.runtime.getURL('dashboard/dashboard.html');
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
  return (result[STORAGE_KEYS.ITAD_API_KEY] || '').trim();
}

// 3. ITAD API 키 유효성 테스트
async function testItadApiKey(apiKey) {
  const trimmedKey = (apiKey || '').trim();
  if (!trimmedKey) {
    throw new Error('API 키가 입력되지 않았습니다.');
  }

  const testUrl = `https://api.isthereanydeal.com/games/lookup/v1?appid=730&key=${encodeURIComponent(trimmedKey)}`;
  const response = await fetch(testUrl, { method: 'GET' });

  if (response.status === 401 || response.status === 403) {
    throw new Error('유효하지 않거나 권한이 없는 API 키입니다.');
  }

  if (!response.ok) {
    let detail = '';
    try {
      detail = await response.text();
    } catch (_) {
      detail = '';
    }
    throw new Error(`ITAD 서버 응답 오류 (HTTP ${response.status})${detail ? ` - ${detail}` : ''}`);
  }

  return { valid: true };
}

// 4. ITAD 에셋 URL에서 Steam AppID 추출 보조 함수
function extractSteamAppIdFromAssets(assets) {
  if (!assets || typeof assets !== 'object') {
    return null;
  }
  const candidates = [
    assets.banner400,
    assets.banner600,
    assets.banner300,
    assets.boxart,
    assets.banner145
  ];
  for (const url of candidates) {
    if (typeof url === 'string') {
      const match = url.match(/\/apps\/(\d+)\//);
      if (match && match[1]) {
        return Number(match[1]);
      }
    }
  }
  return null;
}

// 5. Steam StoreItem 메타데이터에서 한국어 지원 여부 추출
function extractKoreanSupportFromStoreItem(meta) {
  if (!meta || !Array.isArray(meta.supported_languages)) {
    return {
      status: 'unknown',
      interface: false,
      audio: false,
      subtitles: false
    };
  }

  const koEntry = meta.supported_languages.find(
    (entry) => entry && Number(entry.elanguage) === STEAM_ELANGUAGE_KOREAN
  );

  if (!koEntry) {
    return {
      status: 'none',
      interface: false,
      audio: false,
      subtitles: false
    };
  }

  const hasAudio = Boolean(koEntry.full_audio);
  const hasSubtitles = Boolean(koEntry.subtitles);
  const hasInterface = Boolean(koEntry.supported) || hasAudio || hasSubtitles;

  if (!hasInterface && !hasAudio && !hasSubtitles) {
    return {
      status: 'none',
      interface: false,
      audio: false,
      subtitles: false
    };
  }

  return {
    status: hasAudio ? 'full' : 'text',
    interface: hasInterface,
    audio: hasAudio,
    subtitles: hasSubtitles
  };
}

// 6. appdetails의 supported_languages HTML 문자열 파싱 (서비스 워커 안전 문자열 처리)
function parseSupportedLanguagesHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') {
    return [];
  }

  // <br> 이후의 각주(*음성 지원 언어 등) 제거
  const mainPart = rawHtml.split(/<br\s*\/?>/i)[0] || '';
  const segments = mainPart.split(',');
  const languages = [];

  for (const seg of segments) {
    const hasAudio = seg.includes('*');
    const cleanName = seg
      .replace(/<[^>]*>/g, '')
      .replace(/\*/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleanName.length > 0) {
      languages.push({
        name: cleanName,
        hasAudio
      });
    }
  }

  return languages;
}

// 7. Steam StoreItem 메타데이터에서 가격 및 썸네일 추출 공통 함수
function parseStoreItemPriceAndThumb(meta, appId) {
  const isFree = Boolean(meta?.is_free);
  const bpo = meta?.best_purchase_option || null;

  let hasPrice = false;
  let finalPrice = 0;
  let originalPrice = 0;
  let discountPercent = 0;

  if (!isFree && bpo && bpo.final_price_in_cents !== undefined && bpo.final_price_in_cents !== null) {
    const finalCents = Number(bpo.final_price_in_cents);
    const origCents = bpo.original_price_in_cents !== undefined && bpo.original_price_in_cents !== null
      ? Number(bpo.original_price_in_cents)
      : finalCents;

    if (!Number.isNaN(finalCents)) {
      hasPrice = true;
      finalPrice = Math.round(finalCents / 100);
      originalPrice = !Number.isNaN(origCents) ? Math.round(origCents / 100) : finalPrice;

      if (typeof bpo.discount_pct === 'number') {
        discountPercent = bpo.discount_pct;
      } else if (originalPrice > 0 && finalPrice < originalPrice) {
        discountPercent = Math.round(((originalPrice - finalPrice) / originalPrice) * 100);
      }
    }
  }

  let fallbackThumbnail = '';
  if (meta?.assets?.asset_url_format && meta?.assets?.header) {
    fallbackThumbnail = `https://shared.fastly.steamstatic.com/store_item_assets/${meta.assets.asset_url_format.replace('${FILENAME}', meta.assets.header)}`;
  } else if (meta?.assets?.asset_url_format && meta?.assets?.small_capsule) {
    fallbackThumbnail = `https://shared.fastly.steamstatic.com/store_item_assets/${meta.assets.asset_url_format.replace('${FILENAME}', meta.assets.small_capsule)}`;
  }

  const thumbnail = appId
    ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`
    : fallbackThumbnail;

  return {
    isFree,
    hasPrice,
    finalPrice,
    originalPrice,
    discountPercent,
    thumbnail,
    fallbackThumbnail,
    koreanSupport: extractKoreanSupportFromStoreItem(meta)
  };
}

// 8. IStoreBrowseService/GetItems/v1 일괄 메타데이터 조회 (50개 단위 분할 + 지원 언어 포함)
async function fetchStoreItemsMetadata(appIds, { includeTagCount = 0 } = {}) {
  const metadataMap = new Map();
  if (!Array.isArray(appIds) || appIds.length === 0) {
    return metadataMap;
  }

  const chunkSize = 50;

  for (let i = 0; i < appIds.length; i += chunkSize) {
    const chunk = appIds.slice(i, i + chunkSize);
    const dataRequest = {
      include_basic_info: true,
      include_assets: true,
      include_supported_languages: true
    };
    if (includeTagCount > 0) {
      dataRequest.include_tag_count = includeTagCount;
    }

    const payload = {
      ids: chunk.map((appid) => ({ appid: Number(appid) })),
      context: {
        language: 'koreana',
        country_code: 'KR'
      },
      data_request: dataRequest
    };

    const url = `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(payload))}`;
    const response = await fetch(url, { method: 'GET' });

    if (!response.ok) {
      throw new Error(`Steam 상점 메타데이터 조회 오류 (HTTP ${response.status})`);
    }

    const json = await response.json();
    const storeItems = Array.isArray(json?.response?.store_items) ? json.response.store_items : [];

    for (const item of storeItems) {
      if (item && item.appid) {
        metadataMap.set(Number(item.appid), item);
      }
    }
  }

  return metadataMap;
}

// 9. 한국어 + 영문 폴백 스팀 인기 태그 ID -> 명칭 매핑 테이블 조회 (7일 캐싱)
async function fetchTagDictionaryByLang(lang) {
  const url = `https://store.steampowered.com/tagdata/populartags/${encodeURIComponent(lang)}`;
  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    return {};
  }

  const json = await response.json();
  const rawTags = Array.isArray(json)
    ? json
    : (Array.isArray(json?.tags) ? json.tags : []);

  const map = {};
  for (const tag of rawTags) {
    if (tag && tag.tagid !== undefined && tag.name) {
      map[String(tag.tagid)] = String(tag.name).trim();
    }
  }
  return map;
}

async function getKoreanTagNameMap() {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.TAG_LIST_CACHE]);
  const cache = stored[STORAGE_KEYS.TAG_LIST_CACHE];
  const now = Date.now();

  if (cache && cache.map && Object.keys(cache.map).length > 0 && (now - cache.savedAt < CACHE_TTL_MS.TAG_LIST)) {
    return cache.map;
  }

  const [enMap, koMap] = await Promise.all([
    fetchTagDictionaryByLang('english'),
    fetchTagDictionaryByLang('koreana')
  ]);

  const mergedMap = { ...enMap, ...koMap };

  if (Object.keys(mergedMap).length > 0) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.TAG_LIST_CACHE]: {
        map: mergedMap,
        savedAt: now
      }
    });
  }

  return mergedMap;
}

// 10. 개별 게임의 사용자 인기 태그 + 한국어 지원 구조체 동시 조회
async function fetchTagsAndLangSupportForApp(appId) {
  const [metaMap, tagMap] = await Promise.all([
    fetchStoreItemsMetadata([appId], { includeTagCount: 10 }),
    getKoreanTagNameMap()
  ]);

  const item = metaMap.get(Number(appId));
  if (!item) {
    return {
      userTags: [],
      koreanSupport: {
        status: 'unknown',
        interface: false,
        audio: false,
        subtitles: false
      }
    };
  }

  let orderedTagIds = [];

  if (Array.isArray(item.tags) && item.tags.length > 0) {
    const sortedEntries = [...item.tags].sort((a, b) => (Number(b?.weight) || 0) - (Number(a?.weight) || 0));
    orderedTagIds = sortedEntries
      .map((entry) => (typeof entry === 'object' && entry !== null ? Number(entry.tagid) : Number(entry)))
      .filter((id) => !Number.isNaN(id) && id > 0);
  } else if (Array.isArray(item.tagids) && item.tagids.length > 0) {
    orderedTagIds = item.tagids
      .map((id) => Number(id))
      .filter((id) => !Number.isNaN(id) && id > 0);
  }

  const userTags = orderedTagIds
    .map((id) => tagMap[String(id)] || '')
    .filter((name) => name.length > 0);

  return {
    userTags,
    koreanSupport: extractKoreanSupportFromStoreItem(item)
  };
}

// 11. 게임 상세 설명, 장르, 인기 태그, 한글 지원 상세, 메타크리틱, 사양, 출시일, 스크린샷, DLC 목록 통합 조회
async function handleGetAppDetails({ appId, forceRefresh = false } = {}) {
  const numericAppId = Number(appId);
  if (!numericAppId || Number.isNaN(numericAppId)) {
    throw new Error('유효한 Steam AppID가 아닙니다.');
  }

  const cacheKey = String(numericAppId);
  const stored = await chrome.storage.local.get([STORAGE_KEYS.APP_DETAILS_CACHE]);
  const detailsCache = stored[STORAGE_KEYS.APP_DETAILS_CACHE] || {};
  const cachedEntry = detailsCache[cacheKey];
  const now = Date.now();

  if (!forceRefresh && cachedEntry && (now - cachedEntry.savedAt < CACHE_TTL_MS.APP_DETAILS)) {
    return {
      ...cachedEntry.data,
      fromCache: true
    };
  }

  const detailsUrl = `https://store.steampowered.com/api/appdetails?appids=${numericAppId}&cc=kr&l=koreana`;

  const [detailsResult, browseResult] = await Promise.allSettled([
    fetch(detailsUrl, { method: 'GET' }),
    fetchTagsAndLangSupportForApp(numericAppId)
  ]);

  if (detailsResult.status !== 'fulfilled') {
    throw new Error(detailsResult.reason?.message || 'Steam 상세 정보 요청에 실패했습니다.');
  }

  const response = detailsResult.value;
  if (response.status === 429) {
    throw new Error('Steam 상점 API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.');
  }
  if (!response.ok) {
    throw new Error(`Steam 상세 정보 응답 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const entry = json?.[cacheKey];

  if (!entry || !entry.success || !entry.data) {
    return {
      found: false,
      appId: numericAppId
    };
  }

  const data = entry.data;
  const userTags = browseResult.status === 'fulfilled' && Array.isArray(browseResult.value?.userTags)
    ? browseResult.value.userTags
    : [];

  const supportedLanguages = parseSupportedLanguagesHtml(data.supported_languages || '');

  let koreanSupport = browseResult.status === 'fulfilled' && browseResult.value?.koreanSupport
    ? browseResult.value.koreanSupport
    : { status: 'unknown', interface: false, audio: false, subtitles: false };

  // IStoreBrowseService에서 언어 상태를 얻지 못한 경우 appdetails 문자열에서 보조 판별
  if (koreanSupport.status === 'unknown' && supportedLanguages.length > 0) {
    const koLang = supportedLanguages.find(
      (lang) => lang.name === '한국어' || lang.name.toLowerCase() === 'korean'
    );
    if (koLang) {
      koreanSupport = {
        status: koLang.hasAudio ? 'full' : 'text',
        interface: true,
        audio: koLang.hasAudio,
        subtitles: true
      };
    } else {
      koreanSupport = {
        status: 'none',
        interface: false,
        audio: false,
        subtitles: false
      };
    }
  }

  const genres = Array.isArray(data.genres)
    ? data.genres.map((g) => g.description).filter(Boolean)
    : [];

  const categories = Array.isArray(data.categories)
    ? data.categories.map((c) => c.description).filter(Boolean)
    : [];

  const metacritic = data.metacritic && typeof data.metacritic.score === 'number'
    ? {
      score: data.metacritic.score,
      url: data.metacritic.url || ''
    }
    : null;

  const screenshots = Array.isArray(data.screenshots)
    ? data.screenshots
      .slice(0, 12)
      .map((s) => ({
        id: s.id,
        thumbnail: s.path_thumbnail || '',
        full: s.path_full || s.path_thumbnail || ''
      }))
      .filter((s) => s.thumbnail)
    : [];

  const allDlcIds = Array.isArray(data.dlc)
    ? data.dlc.map(Number).filter((id) => !Number.isNaN(id) && id > 0)
    : [];

  const targetDlcIds = allDlcIds.slice(0, 20);
  const dlcItems = [];

  if (targetDlcIds.length > 0) {
    try {
      const dlcMetaMap = await fetchStoreItemsMetadata(targetDlcIds);
      for (const dlcId of targetDlcIds) {
        const meta = dlcMetaMap.get(dlcId);
        if (!meta || !meta.name) {
          continue;
        }
        const parsed = parseStoreItemPriceAndThumb(meta, dlcId);
        dlcItems.push({
          appId: dlcId,
          name: meta.name,
          isFree: parsed.isFree,
          hasPrice: parsed.hasPrice,
          finalPrice: parsed.finalPrice,
          originalPrice: parsed.originalPrice,
          discountPercent: parsed.discountPercent,
          currency: 'KRW',
          thumbnail: parsed.thumbnail,
          fallbackThumbnail: parsed.fallbackThumbnail,
          storeUrl: `https://store.steampowered.com/app/${dlcId}/`
        });
      }
    } catch (_) {
      // DLC 메타데이터 조회 실패 시 빈 배열 유지
    }
  }

  const payload = {
    found: true,
    appId: numericAppId,
    name: data.name || '',
    type: data.type || 'game',
    shortDescription: data.short_description || '',
    detailedDescription: data.detailed_description || data.about_the_game || '',
    developers: Array.isArray(data.developers) ? data.developers : [],
    publishers: Array.isArray(data.publishers) ? data.publishers : [],
    releaseDate: data.release_date?.date || '',
    comingSoon: Boolean(data.release_date?.coming_soon),
    metacritic,
    genres,
    userTags,
    koreanSupport,
    supportedLanguages,
    categories,
    pcRequirements: {
      minimum: data.pc_requirements?.minimum || '',
      recommended: data.pc_requirements?.recommended || ''
    },
    macRequirements: {
      minimum: data.mac_requirements?.minimum || '',
      recommended: data.mac_requirements?.recommended || ''
    },
    linuxRequirements: {
      minimum: data.linux_requirements?.minimum || '',
      recommended: data.linux_requirements?.recommended || ''
    },
    screenshots,
    totalDlcCount: allDlcIds.length,
    dlcItems,
    savedAt: now
  };

  const keys = Object.keys(detailsCache);
  if (keys.length >= 50) {
    keys.sort((a, b) => (detailsCache[a]?.savedAt || 0) - (detailsCache[b]?.savedAt || 0));
    for (let i = 0; i <= keys.length - 50; i += 1) {
      delete detailsCache[keys[i]];
    }
  }

  detailsCache[cacheKey] = {
    data: payload,
    savedAt: now
  };
  await chrome.storage.local.set({ [STORAGE_KEYS.APP_DETAILS_CACHE]: detailsCache });

  return {
    ...payload,
    fromCache: false
  };
}

// 12. ITAD deals/v2 응답 항목 정제
function normalizeItadDealItem(entry) {
  if (!entry || !entry.id || !entry.deal || !entry.deal.price) {
    return null;
  }

  const deal = entry.deal;
  const currency = deal.price.currency || 'KRW';
  const rawFinal = Number(deal.price.amount);
  const rawRegular = deal.regular ? Number(deal.regular.amount) : rawFinal;

  if (Number.isNaN(rawFinal)) {
    return null;
  }

  const finalPrice = currency === 'KRW' ? Math.round(rawFinal) : rawFinal;
  const originalPrice = currency === 'KRW' ? Math.round(rawRegular) : rawRegular;
  const discountPercent = typeof deal.cut === 'number' ? deal.cut : 0;

  const rawHistoryLow = deal.historyLow && typeof deal.historyLow.amount === 'number'
    ? (currency === 'KRW' ? Math.round(deal.historyLow.amount) : deal.historyLow.amount)
    : null;

  const isHistoricalLow = Boolean(
    deal.flag === 'H' ||
    (rawHistoryLow !== null && finalPrice > 0 && finalPrice <= rawHistoryLow)
  );

  const assets = entry.assets || {};
  const steamAppId = extractSteamAppIdFromAssets(assets);
  const fallbackThumb = assets.banner400 || assets.banner300 || assets.boxart || assets.banner145 || '';
  const thumbnail = steamAppId
    ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/header.jpg`
    : fallbackThumb;

  const englishName = entry.title || '이름 없음';
  const storeUrl = steamAppId
    ? `https://store.steampowered.com/app/${steamAppId}/`
    : (deal.url || `https://store.steampowered.com/search/?term=${encodeURIComponent(englishName)}`);

  return {
    itadId: entry.id,
    appId: steamAppId,
    name: englishName,
    englishName,
    koreanName: '',
    koreanSupport: {
      status: 'unknown',
      interface: false,
      audio: false,
      subtitles: false
    },
    isFree: false,
    hasPrice: true,
    discountPercent,
    originalPrice,
    finalPrice,
    currency,
    historyLowPrice: rawHistoryLow,
    isHistoricalLow,
    thumbnail,
    fallbackThumbnail: fallbackThumb,
    storeUrl
  };
}

// 13. ITAD GET /deals/v2 호출 + Steam 한국어 공식 제목 및 한글 지원 여부 병합
async function fetchItadSteamDealsPage(apiKey, country = 'KR', offset = 0, limit = DEALS_PAGE_LIMIT) {
  const url =
    `https://api.isthereanydeal.com/deals/v2` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&country=${encodeURIComponent(country)}` +
    `&shops=${ITAD_STEAM_SHOP_ID}` +
    `&limit=${limit}` +
    `&offset=${offset}`;

  const response = await fetch(url, { method: 'GET' });

  if (response.status === 401 || response.status === 403) {
    throw new Error('ITAD API 키가 유효하지 않습니다. 설정 페이지에서 키를 확인해 주세요.');
  }

  if (response.status === 429) {
    throw new Error('ITAD API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.');
  }

  if (!response.ok) {
    throw new Error(`ITAD 할인 목록 조회 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const rawList = Array.isArray(json?.list) ? json.list : [];
  const seenIds = new Set();
  const items = [];

  for (const entry of rawList) {
    const normalized = normalizeItadDealItem(entry);
    if (!normalized || seenIds.has(normalized.itadId)) {
      continue;
    }
    seenIds.add(normalized.itadId);
    items.push(normalized);
  }

  const appIds = items
    .map((item) => item.appId)
    .filter((id) => typeof id === 'number' && id > 0);

  if (appIds.length > 0) {
    try {
      const metadataMap = await fetchStoreItemsMetadata(appIds);
      for (const item of items) {
        if (!item.appId) {
          continue;
        }
        const meta = metadataMap.get(item.appId);
        if (!meta) {
          continue;
        }
        const koName = (meta.name || '').trim();
        if (koName) {
          item.koreanName = koName;
          item.name = koName;
        }
        item.koreanSupport = extractKoreanSupportFromStoreItem(meta);
      }
    } catch (_) {
      // 한국어 메타데이터 조회 실패 시 기존 영문 제목 유지
    }
  }

  const hasMore = Boolean(json?.hasMore);
  const nextOffset = typeof json?.nextOffset === 'number'
    ? json.nextOffset
    : offset + rawList.length;

  return {
    items,
    country,
    hasMore,
    nextOffset
  };
}

// 14. API 키 미설정 시 폴백용 Steam 대표 특가 조회
async function fetchSteamFeaturedFallback() {
  const url = 'https://store.steampowered.com/api/featuredcategories?cc=kr&l=koreana';
  const response = await fetch(url, { method: 'GET' });

  if (!response.ok) {
    throw new Error(`Steam API 응답 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const rawItems = json?.specials?.items;

  if (!Array.isArray(rawItems)) {
    throw new Error('Steam API 응답에서 할인 목록(specials.items)을 찾을 수 없습니다.');
  }

  const seenIds = new Set();
  const items = [];

  for (const item of rawItems) {
    if (!item || !item.id || seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);

    const originalPrice = typeof item.original_price === 'number'
      ? Math.round(item.original_price / 100)
      : 0;
    const finalPrice = typeof item.final_price === 'number'
      ? Math.round(item.final_price / 100)
      : 0;

    items.push({
      itadId: null,
      appId: item.id,
      name: item.name || '이름 없음',
      englishName: '',
      koreanName: item.name || '',
      koreanSupport: {
        status: 'unknown',
        interface: false,
        audio: false,
        subtitles: false
      },
      isFree: false,
      hasPrice: true,
      discountPercent: Number(item.discount_percent) || 0,
      originalPrice,
      finalPrice,
      currency: item.currency || 'KRW',
      historyLowPrice: null,
      isHistoricalLow: false,
      thumbnail: item.large_capsule_image || item.header_image || item.small_capsule_image || '',
      fallbackThumbnail: '',
      storeUrl: `https://store.steampowered.com/app/${item.id}/`
    });
  }

  const appIds = items.map((i) => i.appId).filter((id) => typeof id === 'number' && id > 0);
  if (appIds.length > 0) {
    try {
      const metadataMap = await fetchStoreItemsMetadata(appIds);
      for (const item of items) {
        const meta = metadataMap.get(item.appId);
        if (meta) {
          item.koreanSupport = extractKoreanSupportFromStoreItem(meta);
        }
      }
    } catch (_) {
      // 무시
    }
  }

  return {
    items,
    country: 'KR',
    hasMore: false,
    nextOffset: items.length
  };
}

// 15. Steam 실시간 동시 접속자 순위 조회 (ISteamChartsService)
async function fetchSteamConcurrentRanks() {
  const url = 'https://api.steampowered.com/ISteamChartsService/GetGamesByConcurrentPlayers/v1/';
  const response = await fetch(url, { method: 'GET' });

  if (!response.ok) {
    throw new Error(`Steam 인기 차트 API 응답 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const ranks = json?.response?.ranks;

  if (!Array.isArray(ranks) || ranks.length === 0) {
    throw new Error('Steam 인기 차트 순위 데이터를 찾을 수 없습니다.');
  }

  return {
    rollupDate: json?.response?.rollup_date || null,
    ranks
  };
}

// 16. Steam 실시간 동시 접속자 차트 조회 핸들러 (15분 캐싱)
async function handleGetPopularCharts(forceRefresh = false) {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.POPULAR_CACHE]);
  const cache = stored[STORAGE_KEYS.POPULAR_CACHE];
  const now = Date.now();

  if (!forceRefresh && cache && Array.isArray(cache.items) && (now - cache.savedAt < CACHE_TTL_MS.POPULAR)) {
    return {
      items: cache.items,
      savedAt: cache.savedAt,
      fromCache: true,
      staleFallback: false
    };
  }

  try {
    const { ranks } = await fetchSteamConcurrentRanks();
    const appIds = ranks.map((entry) => Number(entry.appid)).filter((id) => !Number.isNaN(id) && id > 0);
    const metadataMap = await fetchStoreItemsMetadata(appIds);

    const items = [];
    for (const entry of ranks) {
      const appId = Number(entry.appid);
      if (Number.isNaN(appId) || appId <= 0) {
        continue;
      }

      const meta = metadataMap.get(appId) || null;
      const parsed = parseStoreItemPriceAndThumb(meta, appId);

      items.push({
        itadId: null,
        appId,
        name: meta?.name || `Steam App ${appId}`,
        englishName: '',
        koreanName: meta?.name || '',
        koreanSupport: parsed.koreanSupport,
        rank: Number(entry.rank) || items.length + 1,
        concurrentPlayers: Number(entry.concurrent_in_game) || 0,
        peakPlayers: Number(entry.peak_in_game) || 0,
        isFree: parsed.isFree,
        hasPrice: parsed.hasPrice,
        discountPercent: parsed.discountPercent,
        originalPrice: parsed.originalPrice,
        finalPrice: parsed.finalPrice,
        currency: 'KRW',
        historyLowPrice: null,
        isHistoricalLow: false,
        thumbnail: parsed.thumbnail,
        fallbackThumbnail: parsed.fallbackThumbnail,
        storeUrl: `https://store.steampowered.com/app/${appId}/`
      });
    }

    const savedAt = Date.now();
    await chrome.storage.local.set({
      [STORAGE_KEYS.POPULAR_CACHE]: {
        items,
        savedAt
      }
    });

    return {
      items,
      savedAt,
      fromCache: false,
      staleFallback: false
    };
  } catch (error) {
    if (cache && Array.isArray(cache.items) && cache.items.length > 0) {
      return {
        items: cache.items,
        savedAt: cache.savedAt,
        fromCache: true,
        staleFallback: true,
        warning: error.message
      };
    }
    throw error;
  }
}

// 17. Steam 주간 최고 인기 제품(판매 순위) 조회
async function fetchSteamWeeklyTopSellers(region = 'KR') {
  const payload = {
    context: {
      language: 'koreana',
      country_code: 'KR'
    },
    data_request: {
      include_basic_info: true,
      include_assets: true,
      include_supported_languages: true
    },
    page_count: 100,
    page_start: 0
  };

  if (region && region !== 'GLOBAL') {
    payload.country_code = region;
  }

  const url =
    `https://api.steampowered.com/IStoreTopSellersService/GetWeeklyTopSellers/v1/` +
    `?input_json=${encodeURIComponent(JSON.stringify(payload))}`;

  const response = await fetch(url, { method: 'GET' });

  if (!response.ok) {
    throw new Error(`Steam 주간 판매 순위 API 응답 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const ranks = json?.response?.ranks;

  if (!Array.isArray(ranks) || ranks.length === 0) {
    throw new Error('Steam 주간 판매 순위 데이터를 찾을 수 없습니다.');
  }

  const missingMetaAppIds = [];
  for (const entry of ranks) {
    const appId = Number(entry?.appid || entry?.item?.appid) || 0;
    if (appId > 0 && (!entry.item || !entry.item.name || !Array.isArray(entry.item.supported_languages))) {
      missingMetaAppIds.push(appId);
    }
  }

  const fallbackMetaMap = missingMetaAppIds.length > 0
    ? await fetchStoreItemsMetadata(missingMetaAppIds)
    : new Map();

  const items = [];
  for (const entry of ranks) {
    const appId = Number(entry?.appid || entry?.item?.appid) || null;
    const enrichedMeta = appId ? fallbackMetaMap.get(appId) : null;
    const meta = (enrichedMeta && enrichedMeta.name)
      ? enrichedMeta
      : ((entry?.item && entry.item.name) ? entry.item : null);

    const name = meta?.name || (appId ? `Steam App ${appId}` : null);
    if (!name) {
      continue;
    }

    const parsed = parseStoreItemPriceAndThumb(meta, appId);
    const storeUrl = appId
      ? `https://store.steampowered.com/app/${appId}/`
      : (meta?.store_url_path
        ? `https://store.steampowered.com/${meta.store_url_path.replace(/^\/+/, '')}`
        : `https://store.steampowered.com/search/?term=${encodeURIComponent(name)}`);

    items.push({
      itadId: null,
      appId,
      itemId: meta?.id ? Number(meta.id) : null,
      name,
      englishName: '',
      koreanName: name,
      koreanSupport: parsed.koreanSupport,
      rank: Number(entry.rank) || items.length + 1,
      lastWeekRank: typeof entry.last_week_rank === 'number' && entry.last_week_rank > 0 ? entry.last_week_rank : null,
      consecutiveWeeks: typeof entry.consecutive_weeks === 'number' && entry.consecutive_weeks > 0 ? entry.consecutive_weeks : null,
      firstTop100: Boolean(entry.first_top100),
      isFree: parsed.isFree,
      hasPrice: parsed.hasPrice,
      discountPercent: parsed.discountPercent,
      originalPrice: parsed.originalPrice,
      finalPrice: parsed.finalPrice,
      currency: 'KRW',
      historyLowPrice: null,
      isHistoricalLow: false,
      thumbnail: parsed.thumbnail,
      fallbackThumbnail: parsed.fallbackThumbnail,
      storeUrl
    });
  }

  const startDateUnix = typeof json?.response?.start_date === 'number'
    ? json.response.start_date * 1000
    : null;

  return {
    items,
    startDate: startDateUnix
  };
}

// 18. Steam 주간 판매 순위 핸들러 (지역별 30분 캐싱)
async function handleGetWeeklyTopSellers({ region = 'KR', forceRefresh = false } = {}) {
  const regionKey = region === 'GLOBAL' ? 'GLOBAL' : 'KR';
  const stored = await chrome.storage.local.get([STORAGE_KEYS.TOP_SELLERS_CACHE]);
  const allRegionCache = stored[STORAGE_KEYS.TOP_SELLERS_CACHE] || {};
  const cache = allRegionCache[regionKey];
  const now = Date.now();

  if (!forceRefresh && cache && Array.isArray(cache.items) && (now - cache.savedAt < CACHE_TTL_MS.TOP_SELLERS)) {
    return {
      items: cache.items,
      startDate: cache.startDate || null,
      region: regionKey,
      savedAt: cache.savedAt,
      fromCache: true,
      staleFallback: false
    };
  }

  try {
    const result = await fetchSteamWeeklyTopSellers(regionKey);
    const savedAt = Date.now();

    allRegionCache[regionKey] = {
      items: result.items,
      startDate: result.startDate,
      savedAt
    };

    await chrome.storage.local.set({
      [STORAGE_KEYS.TOP_SELLERS_CACHE]: allRegionCache
    });

    return {
      items: result.items,
      startDate: result.startDate,
      region: regionKey,
      savedAt,
      fromCache: false,
      staleFallback: false
    };
  } catch (error) {
    if (cache && Array.isArray(cache.items) && cache.items.length > 0) {
      return {
        items: cache.items,
        startDate: cache.startDate || null,
        region: regionKey,
        savedAt: cache.savedAt,
        fromCache: true,
        staleFallback: true,
        warning: error.message
      };
    }
    throw error;
  }
}

// 19. 단일 키워드 Steam storesearch 호출 헬퍼
async function fetchSteamStoreSearchSingle(keyword) {
  const url =
    `https://store.steampowered.com/api/storesearch/` +
    `?term=${encodeURIComponent(keyword)}` +
    `&cc=kr` +
    `&l=koreana`;

  const response = await fetch(url, { method: 'GET' });

  if (response.status === 429) {
    throw new Error('Steam 검색 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.');
  }

  if (!response.ok) {
    throw new Error(`Steam 검색 API 응답 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  return {
    total: typeof json?.total === 'number' ? json.total : 0,
    items: Array.isArray(json?.items) ? json.items : []
  };
}

// 20. Steam 서버 직접 검색 (원어 + 한글 별칭 변환 키워드 통합 조회 + 한글 지원 여부 결합)
async function handleSearchSteamGames({ query = '', aliasQueries = [] } = {}) {
  const primaryKeyword = String(query || '').trim();
  if (!primaryKeyword) {
    return {
      query: '',
      usedAlias: '',
      total: 0,
      items: []
    };
  }

  const extraKeywords = Array.isArray(aliasQueries)
    ? aliasQueries
      .map((q) => String(q || '').trim())
      .filter((q) => q && q.toLowerCase() !== primaryKeyword.toLowerCase())
    : [];

  const searchOrder = extraKeywords.length > 0
    ? [extraKeywords[0], primaryKeyword]
    : [primaryKeyword];

  const seenIds = new Set();
  const items = [];
  let maxTotal = 0;

  for (const term of searchOrder) {
    const res = await fetchSteamStoreSearchSingle(term);
    if (res.total > maxTotal) {
      maxTotal = res.total;
    }

    for (const item of res.items) {
      if (!item || !item.id || seenIds.has(item.id)) {
        continue;
      }
      seenIds.add(item.id);

      const priceObj = item.price || null;
      const hasPrice = Boolean(priceObj && typeof priceObj.final === 'number');
      const currency = priceObj?.currency || 'KRW';

      let originalPrice = 0;
      let finalPrice = 0;
      let discountPercent = 0;

      if (hasPrice) {
        const rawFinal = priceObj.final / 100;
        const rawInitial = typeof priceObj.initial === 'number' ? priceObj.initial / 100 : rawFinal;

        finalPrice = currency === 'KRW' ? Math.round(rawFinal) : Number(rawFinal.toFixed(2));
        originalPrice = currency === 'KRW' ? Math.round(rawInitial) : Number(rawInitial.toFixed(2));

        if (originalPrice > 0 && finalPrice < originalPrice) {
          discountPercent = Math.round(((originalPrice - finalPrice) / originalPrice) * 100);
        }
      }

      items.push({
        itadId: null,
        appId: item.id,
        name: item.name || '이름 없음',
        englishName: '',
        koreanName: item.name || '',
        koreanSupport: {
          status: 'unknown',
          interface: false,
          audio: false,
          subtitles: false
        },
        isFree: false,
        hasPrice,
        discountPercent,
        originalPrice,
        finalPrice,
        currency,
        historyLowPrice: null,
        isHistoricalLow: false,
        thumbnail: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.id}/header.jpg`,
        fallbackThumbnail: item.tiny_image || '',
        storeUrl: `https://store.steampowered.com/app/${item.id}/`,
        fromSteamSearch: true
      });
    }
  }

  const sliced = items.slice(0, 15);
  const appIds = sliced.map((i) => i.appId).filter((id) => typeof id === 'number' && id > 0);
  if (appIds.length > 0) {
    try {
      const metadataMap = await fetchStoreItemsMetadata(appIds);
      for (const item of sliced) {
        const meta = metadataMap.get(item.appId);
        if (meta) {
          item.koreanSupport = extractKoreanSupportFromStoreItem(meta);
        }
      }
    } catch (_) {
      // 메타데이터 보조 조회 실패 시 무시
    }
  }

  return {
    query: primaryKeyword,
    usedAlias: extraKeywords.length > 0 ? extraKeywords[0] : '',
    total: maxTotal || sliced.length,
    items: sliced
  };
}

// 21. 할인 목록 조회 핸들러
async function handleGetSales({ forceRefresh = false, offset = 0, country = 'KR' } = {}) {
  const apiKey = await getSavedItadApiKey();

  if (!apiKey) {
    const fallbackData = await fetchSteamFeaturedFallback();
    return {
      ...fallbackData,
      savedAt: Date.now(),
      source: 'steam_fallback',
      fromCache: false,
      staleFallback: false
    };
  }

  if (offset > 0) {
    const pageData = await fetchItadSteamDealsPage(apiKey, country, offset, DEALS_PAGE_LIMIT);
    return {
      ...pageData,
      savedAt: Date.now(),
      source: 'itad',
      fromCache: false,
      staleFallback: false
    };
  }

  const stored = await chrome.storage.local.get([STORAGE_KEYS.SALES_CACHE]);
  const cache = stored[STORAGE_KEYS.SALES_CACHE];
  const now = Date.now();

  if (!forceRefresh && cache && Array.isArray(cache.items) && (now - cache.savedAt < CACHE_TTL_MS.SALES)) {
    return {
      items: cache.items,
      country: cache.country || 'KR',
      hasMore: Boolean(cache.hasMore),
      nextOffset: typeof cache.nextOffset === 'number' ? cache.nextOffset : cache.items.length,
      savedAt: cache.savedAt,
      source: 'itad',
      fromCache: true,
      staleFallback: false
    };
  }

  try {
    let pageData = await fetchItadSteamDealsPage(apiKey, 'KR', 0, DEALS_PAGE_LIMIT);
    if (pageData.items.length === 0) {
      pageData = await fetchItadSteamDealsPage(apiKey, 'US', 0, DEALS_PAGE_LIMIT);
    }

    const savedAt = Date.now();
    await chrome.storage.local.set({
      [STORAGE_KEYS.SALES_CACHE]: {
        items: pageData.items,
        country: pageData.country,
        hasMore: pageData.hasMore,
        nextOffset: pageData.nextOffset,
        savedAt
      }
    });

    return {
      ...pageData,
      savedAt,
      source: 'itad',
      fromCache: false,
      staleFallback: false
    };
  } catch (error) {
    if (cache && Array.isArray(cache.items) && cache.items.length > 0) {
      return {
        items: cache.items,
        country: cache.country || 'KR',
        hasMore: Boolean(cache.hasMore),
        nextOffset: typeof cache.nextOffset === 'number' ? cache.nextOffset : cache.items.length,
        savedAt: cache.savedAt,
        source: 'itad',
        fromCache: true,
        staleFallback: true,
        warning: error.message
      };
    }
    throw error;
  }
}

// 22. Steam AppID -> ITAD 게임 ID 매칭 (영구 캐시 적용)
async function lookupItadGameId(appId, apiKey) {
  const appIdKey = String(appId);
  const stored = await chrome.storage.local.get([STORAGE_KEYS.ITAD_ID_MAP]);
  const idMap = stored[STORAGE_KEYS.ITAD_ID_MAP] || {};

  if (idMap[appIdKey] && idMap[appIdKey].id) {
    return idMap[appIdKey];
  }

  const url = `https://api.isthereanydeal.com/games/lookup/v1?key=${encodeURIComponent(apiKey)}&appid=${encodeURIComponent(appIdKey)}`;
  const response = await fetch(url, { method: 'GET' });

  if (response.status === 401 || response.status === 403) {
    throw new Error('ITAD API 키가 유효하지 않습니다. 설정에서 키를 확인해 주세요.');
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
    title: json.game.title || '',
    slug: json.game.slug || ''
  };

  idMap[appIdKey] = mapped;
  await chrome.storage.local.set({ [STORAGE_KEYS.ITAD_ID_MAP]: idMap });

  return mapped;
}

// 23. ITAD 가격 이력 조회 요청 (전체 기간 since 파라미터 적용)
async function requestItadHistory(itadId, apiKey, country, useFullSince = true) {
  let url =
    `https://api.isthereanydeal.com/games/history/v2` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&id=${encodeURIComponent(itadId)}` +
    `&country=${encodeURIComponent(country)}` +
    `&shops=${ITAD_STEAM_SHOP_ID}`;

  if (useFullSince) {
    url += `&since=${encodeURIComponent(ITAD_HISTORY_SINCE_ALL)}`;
  }

  const response = await fetch(url, { method: 'GET' });

  if (response.status === 400 && useFullSince) {
    return requestItadHistory(itadId, apiKey, country, false);
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error('ITAD API 키가 유효하지 않습니다. 설정에서 키를 확인해 주세요.');
  }

  if (response.status === 429) {
    throw new Error('ITAD API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.');
  }

  if (!response.ok) {
    throw new Error(`ITAD 가격 이력 조회 오류 (HTTP ${response.status})`);
  }

  const rawList = await response.json();
  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList
    .filter((entry) => entry && entry.timestamp && entry.deal && entry.deal.price)
    .map((entry) => ({
      timestamp: entry.timestamp,
      price: Number(entry.deal.price.amount),
      regular: entry.deal.regular ? Number(entry.deal.regular.amount) : null,
      cut: typeof entry.deal.cut === 'number' ? entry.deal.cut : 0,
      currency: entry.deal.price.currency || ''
    }))
    .filter((pt) => !Number.isNaN(pt.price))
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

// 24. 가격 이력에서 역대 최저가 계산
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
    timestamp: lowest.timestamp
  };
}

// 25. 게임별 가격 이력 조회
async function handleGetPriceHistory({ itadId = null, appId = null, forceRefresh = false } = {}) {
  const apiKey = await getSavedItadApiKey();
  if (!apiKey) {
    const err = new Error('ITAD API 키가 설정되지 않았습니다. 설정 페이지에서 API 키를 입력해 주세요.');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  let resolvedItadId = itadId;
  let resolvedTitle = '';

  if (!resolvedItadId && appId) {
    const gameMeta = await lookupItadGameId(appId, apiKey);
    if (!gameMeta) {
      return {
        found: false,
        appId,
        itadId: null,
        country: 'KR',
        currency: '',
        regionFallback: false,
        history: [],
        historyLow: null,
        savedAt: Date.now()
      };
    }
    resolvedItadId = gameMeta.id;
    resolvedTitle = gameMeta.title;
  }

  if (!resolvedItadId) {
    return {
      found: false,
      appId,
      itadId: null,
      country: 'KR',
      currency: '',
      regionFallback: false,
      history: [],
      historyLow: null,
      savedAt: Date.now()
    };
  }

  const stored = await chrome.storage.local.get([STORAGE_KEYS.PRICE_HISTORY_CACHE]);
  const historyCache = stored[STORAGE_KEYS.PRICE_HISTORY_CACHE] || {};
  const cachedEntry = historyCache[resolvedItadId];
  const now = Date.now();

  if (!forceRefresh && cachedEntry && (now - cachedEntry.savedAt < CACHE_TTL_MS.HISTORY)) {
    return {
      ...cachedEntry.data,
      fromCache: true,
      staleFallback: false
    };
  }

  try {
    let country = 'KR';
    let regionFallback = false;
    let points = await requestItadHistory(resolvedItadId, apiKey, 'KR', true);

    if (points.length === 0) {
      const usPoints = await requestItadHistory(resolvedItadId, apiKey, 'US', true);
      if (usPoints.length > 0) {
        points = usPoints;
        country = 'US';
        regionFallback = true;
      }
    }

    const currency = points.length > 0 ? points[points.length - 1].currency : '';
    const historyLow = computeHistoryLow(points);
    const savedAt = Date.now();

    const payload = {
      found: true,
      appId,
      itadId: resolvedItadId,
      itadTitle: resolvedTitle,
      country,
      currency,
      regionFallback,
      history: points,
      historyLow,
      savedAt
    };

    historyCache[resolvedItadId] = {
      data: payload,
      savedAt
    };
    await chrome.storage.local.set({ [STORAGE_KEYS.PRICE_HISTORY_CACHE]: historyCache });

    return {
      ...payload,
      fromCache: false,
      staleFallback: false
    };
  } catch (error) {
    if (cachedEntry && cachedEntry.data) {
      return {
        ...cachedEntry.data,
        fromCache: true,
        staleFallback: true,
        warning: error.message
      };
    }
    throw error;
  }
}

// 26. ITAD POST /games/prices/v3 호출 헬퍼 (전체 공식 스토어 가격 비교)
async function requestItadStorePrices(itadId, apiKey, country) {
  const url =
    `https://api.isthereanydeal.com/games/prices/v3` +
    `?key=${encodeURIComponent(apiKey)}` +
    `&country=${encodeURIComponent(country)}` +
    `&vouchers=true`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify([itadId])
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('ITAD API 키가 유효하지 않습니다. 설정에서 키를 확인해 주세요.');
  }

  if (response.status === 429) {
    throw new Error('ITAD API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.');
  }

  if (!response.ok) {
    throw new Error(`타 스토어 가격 비교 조회 오류 (HTTP ${response.status})`);
  }

  const json = await response.json();
  const gameEntry = Array.isArray(json) ? json[0] : null;
  const rawDeals = Array.isArray(gameEntry?.deals) ? gameEntry.deals : [];

  const offers = [];
  for (const deal of rawDeals) {
    if (!deal || !deal.price || typeof deal.price.amount !== 'number') {
      continue;
    }

    const currency = deal.price.currency || (country === 'KR' ? 'KRW' : 'USD');
    const rawPrice = Number(deal.price.amount);
    const rawRegular = deal.regular && typeof deal.regular.amount === 'number'
      ? Number(deal.regular.amount)
      : rawPrice;

    if (Number.isNaN(rawPrice)) {
      continue;
    }

    const price = currency === 'KRW' ? Math.round(rawPrice) : Number(rawPrice.toFixed(2));
    const regular = currency === 'KRW' ? Math.round(rawRegular) : Number(rawRegular.toFixed(2));
    const cut = typeof deal.cut === 'number' ? deal.cut : 0;

    const shopId = Number(deal.shop?.id) || 0;
    const shopName = deal.shop?.name || '공식 스토어';
    const isSteam = shopId === ITAD_STEAM_SHOP_ID;

    const drmList = Array.isArray(deal.drm) ? deal.drm : [];
    const drmNames = drmList
      .map((d) => (d && d.name ? String(d.name).trim() : ''))
      .filter(Boolean);

    const isSteamKey = isSteam || drmList.some(
      (d) => Number(d?.id) === ITAD_STEAM_SHOP_ID || String(d?.name || '').toLowerCase().includes('steam')
    );

    offers.push({
      shopId,
      shopName,
      isSteam,
      isSteamKey,
      drmNames,
      price,
      regular,
      currency,
      cut,
      voucher: deal.voucher ? String(deal.voucher).trim() : '',
      flag: deal.flag || '',
      expiry: deal.expiry || null,
      url: deal.url || ''
    });
  }

  offers.sort((a, b) => (a.price - b.price) || (b.cut - a.cut));
  return offers;
}

// 27. 스팀 + 타 공식 스토어 실시간 가격 비교 핸들러
async function handleGetStorePrices({ itadId = null, appId = null, forceRefresh = false } = {}) {
  const apiKey = await getSavedItadApiKey();
  if (!apiKey) {
    const err = new Error('ITAD API 키가 설정되지 않았습니다.');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  let resolvedItadId = itadId;
  if (!resolvedItadId && appId) {
    const gameMeta = await lookupItadGameId(appId, apiKey);
    if (gameMeta) {
      resolvedItadId = gameMeta.id;
    }
  }

  if (!resolvedItadId) {
    return {
      found: false,
      itadId: null,
      country: 'KR',
      regionFallback: false,
      hasMixedCurrencies: false,
      offers: [],
      savedAt: Date.now()
    };
  }

  const stored = await chrome.storage.local.get([STORAGE_KEYS.STORE_PRICES_CACHE]);
  const pricesCache = stored[STORAGE_KEYS.STORE_PRICES_CACHE] || {};
  const cachedEntry = pricesCache[resolvedItadId];
  const now = Date.now();

  if (!forceRefresh && cachedEntry && (now - cachedEntry.savedAt < CACHE_TTL_MS.STORE_PRICES)) {
    return {
      ...cachedEntry.data,
      fromCache: true
    };
  }

  let country = 'KR';
  let regionFallback = false;
  let hasMixedCurrencies = false;
  let offers = await requestItadStorePrices(resolvedItadId, apiKey, 'KR');

  // 한국(KR) 스토어 목록에 Steam 외 공식 판매처가 없으면 해외(US) 공식 스토어 가격을 함께 조회해 병합
  const hasNonSteamInKr = offers.some((offer) => !offer.isSteam);
  if (!hasNonSteamInKr) {
    const usOffers = await requestItadStorePrices(resolvedItadId, apiKey, 'US');
    if (offers.length === 0 && usOffers.length > 0) {
      offers = usOffers;
      country = 'US';
      regionFallback = true;
    } else if (offers.length > 0) {
      const nonSteamUsOffers = usOffers.filter((offer) => !offer.isSteam);
      if (nonSteamUsOffers.length > 0) {
        offers = [...offers, ...nonSteamUsOffers];
        regionFallback = true;
        hasMixedCurrencies = true;
      }
    }
  }

  const payload = {
    found: true,
    itadId: resolvedItadId,
    country,
    regionFallback,
    hasMixedCurrencies,
    offers,
    savedAt: now
  };

  const keys = Object.keys(pricesCache);
  if (keys.length >= 80) {
    keys.sort((a, b) => (pricesCache[a]?.savedAt || 0) - (pricesCache[b]?.savedAt || 0));
    for (let i = 0; i <= keys.length - 80; i += 1) {
      delete pricesCache[keys[i]];
    }
  }

  pricesCache[resolvedItadId] = {
    data: payload,
    savedAt: now
  };
  await chrome.storage.local.set({ [STORAGE_KEYS.STORE_PRICES_CACHE]: pricesCache });

  return {
    ...payload,
    fromCache: false
  };
}

// 28. 메시지 리스너
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) {
    return false;
  }

  if (message.type === 'TEST_ITAD_KEY') {
    testItadApiKey(message.apiKey)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'GET_API_KEY_STATUS') {
    getSavedItadApiKey()
      .then((key) => sendResponse({ ok: true, data: { hasKey: Boolean(key) } }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'GET_SALES') {
    handleGetSales({
      forceRefresh: Boolean(message.forceRefresh),
      offset: Number(message.offset) || 0,
      country: message.country || 'KR'
    })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'GET_POPULAR_CHARTS') {
    handleGetPopularCharts(Boolean(message.forceRefresh))
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'GET_WEEKLY_TOP_SELLERS') {
    handleGetWeeklyTopSellers({
      region: message.region || 'KR',
      forceRefresh: Boolean(message.forceRefresh)
    })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'SEARCH_STEAM_GAMES') {
    handleSearchSteamGames({
      query: message.query || '',
      aliasQueries: message.aliasQueries || []
    })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'GET_PRICE_HISTORY') {
    handleGetPriceHistory({
      itadId: message.itadId || null,
      appId: message.appId || null,
      forceRefresh: Boolean(message.forceRefresh)
    })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message, code: error.code || '' }));
    return true;
  }

  if (message.type === 'GET_STORE_PRICES') {
    handleGetStorePrices({
      itadId: message.itadId || null,
      appId: message.appId || null,
      forceRefresh: Boolean(message.forceRefresh)
    })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message, code: error.code || '' }));
    return true;
  }

  if (message.type === 'GET_APP_DETAILS') {
    handleGetAppDetails({
      appId: message.appId || null,
      forceRefresh: Boolean(message.forceRefresh)
    })
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  return false;
});