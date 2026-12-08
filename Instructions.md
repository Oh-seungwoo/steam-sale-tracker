# Instructions — Steam Sale Tracker

이 문서는 Gemini가 코드를 작성하고 수정할 때 반드시 따라야 하는 프로젝트 규칙입니다.
(로컬 프로젝트 폴더에 보관하며, 새로운 대화를 시작할 때 `prd.md`와 함께 첨부하여 기준을 유지합니다.)

---

## 1. 기술 스택 및 구조 고정
- **플랫폼**: Google Chrome 확장프로그램 (**Manifest V3**)
- **언어/프레임워크**: 순수 HTML5, CSS3, Vanilla JavaScript (ES6+)
  - React, TypeScript, Webpack, Vite 등 **빌드 도구는 사용하지 않는다.** (초기 설정 오류 최소화 목적)
- **개발 환경**: 코드는 Gemini와 협업하여 작성하고, 로컬 파일 관리 및 편집은 VS Code를 사용한다.
- **차트 라이브러리**: `Chart.js` (UMD 번들 파일을 `lib/chart.umd.min.js`에 로컬 저장하여 사용)
- **사이드 패널 방식**: 크롬 `chrome.sidePanel` API 대신, **새 탭(`dashboard.html`) 내부의 우측 슬라이드 패널(HTML/CSS)**로 구현한다. (`prd.md` 5장, 7.2장 기준)

### 폴더 구조
```text
steam-sale-tracker/
├── manifest.json
├── background.js
├── dashboard/
│   ├── dashboard.html
│   ├── dashboard.css
│   └── dashboard.js
├── options/
│   ├── options.html
│   └── options.js
├── lib/
│   └── chart.umd.min.js
└── icons/
```

---

## 2. Manifest V3 필수 준수 사항 (오류 방지)
1. **원격 코드 금지 (CSP 준수)**:
   - HTML에 `<script src="https://...">` 같은 CDN 링크를 절대 넣지 않는다.
   - 인라인 스크립트(`<script>...</script>`)나 인라인 이벤트 핸들러(`onclick="..."`)를 절대 사용하지 않는다. 모든 이벤트는 `.js` 파일에서 `addEventListener`로 연결한다.
2. **서비스 워커(`background.js`) 규칙**:
   - `window`, `document`, `localStorage`는 사용할 수 없다. 데이터 저장은 반드시 `chrome.storage.local`을 사용한다.
   - 메시지 리스너(`chrome.runtime.onMessage.addListener`)에서 비동기(`async/await`) 응답을 보낼 때는 반드시 **`return true;`**를 반환하여 메시지 채널이 닫히지 않게 한다.
3. **권한 최소화**:
   - `permissions`: `["storage"]`
   - `host_permissions`: `["https://store.steampowered.com/*", "https://api.isthereanydeal.com/*"]`

---

## 3. 데이터 처리 및 보안 규칙
- **API 키 보안**: ITAD API 키는 절대 소스코드에 하드코딩하지 않고, 옵션 페이지에서 입력받아 `chrome.storage.local`에만 저장한다.
- **캐싱 정책 준수 (`prd.md` 6.3장)**:
  - 할인 게임 목록: `1시간`
  - Steam AppID ↔ ITAD ID 매핑: `영구`
  - 게임별 가격 이력: `12시간`
- **원화(KRW) 미지원 대비**:
  - ITAD 가격 이력 API가 KRW를 지원하지 않거나 데이터가 비어 있을 경우, 앱이 멈추지 않도록 USD 표시 + 통화 라벨 명시 또는 "가격 이력 없음" 안내 문구로 안전하게 처리한다.
- **에러 및 폴백 처리**:
  - 모든 `fetch()` 호출은 `try / catch`와 `response.ok` 체크를 포함한다.
  - 네트워크 실패 시 마지막으로 캐시된 데이터가 있으면 이를 표시하고 "마지막 업데이트 시각"을 함께 안내한다.

---

## 4. 코드 스타일 및 커뮤니케이션
- **언어**: UI 텍스트, 코드 주석, 설명, 커밋 메시지는 모두 **한국어**로 작성한다.
- **DOM 보안**: 외부 API에서 받은 텍스트(게임명 등)를 화면에 넣을 때는 `innerHTML` 대신 `textContent`를 우선 사용하여 XSS와 렌더링 오류를 방지한다.
- **함수 분리**: 한 함수가 너무 길어지지 않도록 "데이터 요청 / 데이터 가공 / 화면 렌더링" 역할을 명확히 나눈다.
- **리스크 사전 고지**: 구현 중 API 스펙 변경, CORS 문제, 권한 오류 등 막힐 가능성이 있는 지점을 발견하면 코드 작성 전에 사용자에게 알리고 대안을 제안한다.

---

## 5. 마일스톤 진행 순서 (`prd.md` 9장)
반드시 아래 순서대로 **한 단계씩** 구현하고 테스트한 뒤 다음 단계로 넘어간다.
- **M1**: 프로젝트 폴더 셋업, `manifest.json`, 아이콘 클릭 시 대시보드 새 탭 열기, 옵션 페이지(ITAD API 키 저장/테스트)
- **M2**: Steam Store API로 할인 게임 목록 조회 및 카드 그리드 표시 (로딩/에러 처리 포함)
- **M3**: ITAD API 연동 (AppID 매칭 + 가격 이력 조회, KRW 지원 여부 확인)
- **M4**: 우측 사이드 패널 UI + `Chart.js` 계단형 가격변동 그래프 + 요약 정보
- **M5**: 정렬, 검색, 기간 필터(3개월/6개월/1년/전체), 캐싱, 역대 최저가 배지
- **M6**: 전체 테스트, 예외 상황 점검, UI 다듬기