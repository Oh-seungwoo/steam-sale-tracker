# Skills — Steam Sale Tracker

이 문서는 프로젝트 구현 중 자주 쓰이거나 오류가 나기 쉬운 핵심 기술 패턴을 정리한 가이드입니다. Gemini는 관련 기능을 구현할 때 아래 패턴을 우선 적용합니다.

## Skill 1: 확장 아이콘 클릭 시 대시보드 새 탭 열기 (MV3)

* `manifest.json`의 `action`에 `default_popup`을 **지정하지 않는다.** (지정하면 `onClicked` 이벤트가 실행되지 않음)

* `background.js`에서 `chrome.action.onClicked`를 사용해 이미 열린 대시보드 탭이 있으면 활성화하고, 없으면 새 탭을 연다.

```javascript
// background.js 패턴
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL('dashboard/dashboard.html');
  const tabs = await chrome.tabs.query({ url });
  if (tabs.length > 0) {
    chrome.tabs.update(tabs[0].id, { active: true });
  } else {
    chrome.tabs.create({ url });
  }
});
```

## Skill 2: 서비스 워커 ↔ 대시보드 비동기 메시징

* API 호출은 모두 `background.js`에서 수행하고, `dashboard.js`는 `chrome.runtime.sendMessage`로 요청한다.

* **주의**: `onMessage` 콜백 자체를 `async`로 선언하지 말고, 내부에서 비동기 함수를 실행한 뒤 반드시 `return true;`를 반환한다.

```javascript
// background.js 패턴
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SALES') {
    handleGetSales()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true; // 비동기 응답을 위해 필수
  }
});
```

## Skill 3: `chrome.storage.local` TTL(유효시간) 캐싱

* 데이터를 저장할 때 `{ data, savedAt: Date.now() }` 형태로 묶어 저장한다.

* 조회 시 `Date.now() - savedAt < ttlMs`이면 캐시를 반환하고, 만료되었거나 네트워크 오류가 나면 기존 캐시로 폴백한다.

## Skill 4: Steam Store API & ITAD API 연동 주의사항

1. **Steam 할인 목록**:

   * `https://store.steampowered.com/api/featuredcategories?cc=kr&l=koreana`의 `specials.items`를 우선 사용한다.

   * 가격은 보통 100배 단위(예: `1500000` → `₩15,000`)로 내려오는 경우가 있으므로 실제 응답을 콘솔로 1회 확인 후 변환 함수를 작성한다.

2. **ITAD API**:

   * 공식 문서(`github.com/isthereanydeal/api`) 기준 최신 엔드포인트를 사용한다.

   * 요청 헤더나 쿼리에 사용자가 저장한 API 키를 포함하되, 키가 비어 있으면 API를 호출하지 않고 "설정 페이지에서 API 키를 입력하세요" 상태를 반환한다.

   * **대안(리스크 대응)**: ITAD가 KRW 가격 이력을 제공하지 않으면 그래프 통화를 USD로 표기하고, 상단 요약 카드의 현재가는 Steam API 원화 가격을 유지한다.

## Skill 5: 우측 사이드 패널 & Chart.js 계단형 그래프

* **레이아웃**: CSS Flex/Grid를 사용하여 사이드 패널이 열릴 때(`.panel-open` 클래스 토글) 메인 카드 그리드 영역이 자연스럽게 줄어들도록 구성한다.

* **닫기 동작**: 닫기 버튼 클릭, `ESC` 키(`keydown`), 패널 바깥 영역 클릭 시 모두 패널이 닫히도록 처리한다.

* **Chart.js 메모리 누수 방지**:

  * 다른 게임을 클릭해 그래프를 다시 그릴 때는 반드시 기존 차트 인스턴스를 `chartInstance.destroy()`로 제거한 뒤 새로 생성한다.

  * 가격 변동 특성상 `stepped: true` 옵션을 사용해 할인 구간이 계단 형태로 명확히 보이게 한다.

## Skill 6: 크롬 확장프로그램 디버깅 체크리스트

오류가 발생했을 때 사용자에게 아래 확인 방법을 안내한다.

1. `chrome://extensions` 접속 → 우측 상단 **개발자 모드** 켜기 → **압축해제된 확장 프로그램을 로드합니다** 클릭 후 프로젝트 폴더 선택.

2. 코드 수정 후에는 확장프로그램 카드의 **새로고침(↻)** 버튼 클릭.

3. 에러 확인 위치:

   * 대시보드 화면/그래프 에러: 대시보드 탭에서 `F12` → Console 탭

   * API 호출/캐싱 에러: `chrome://extensions`의 **서비스 워커(Service Worker)** 링크 클릭 → Console 탭