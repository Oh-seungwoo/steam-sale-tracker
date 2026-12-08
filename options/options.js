// options.js - ITAD API 키 저장 및 유효성 테스트

const STORAGE_KEY = "itadApiKey";

const apiKeyInput = document.getElementById("apiKeyInput");
const saveBtn = document.getElementById("saveBtn");
const testBtn = document.getElementById("testBtn");
const toggleVisibilityBtn = document.getElementById("toggleVisibilityBtn");
const statusMessage = document.getElementById("statusMessage");

// 상태 메시지 출력 (XSS 방지를 위해 textContent 사용)
function showStatus(text, type = "") {
  statusMessage.textContent = text;
  statusMessage.className = type ? `status ${type}` : "status";
}

// 저장된 API 키 불러오기
async function loadApiKey() {
  try {
    const result = await chrome.storage.local.get([STORAGE_KEY]);
    if (result[STORAGE_KEY]) {
      apiKeyInput.value = result[STORAGE_KEY];
      showStatus("저장된 API 키를 불러왔습니다.", "success");
    }
  } catch (error) {
    showStatus(`설정 불러오기 실패: ${error.message}`, "error");
  }
}

// API 키 저장
async function saveApiKey() {
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showStatus("저장할 API 키를 입력해 주세요.", "error");
    return;
  }

  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: apiKey });
    showStatus("API 키가 안전하게 저장되었습니다.", "success");
  } catch (error) {
    showStatus(`저장 실패: ${error.message}`, "error");
  }
}

// API 키 유효성 테스트 (서비스 워커에 요청)
async function testApiKey() {
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showStatus("테스트할 API 키를 입력해 주세요.", "error");
    return;
  }

  testBtn.disabled = true;
  showStatus("ITAD API 서버에 연결하여 키를 확인하고 있습니다...");

  try {
    const response = await chrome.runtime.sendMessage({
      type: "TEST_ITAD_KEY",
      apiKey,
    });

    if (response && response.ok) {
      showStatus("API 키가 정상적으로 확인되었습니다.", "success");
    } else {
      const errorMsg = response?.error || "알 수 없는 오류가 발생했습니다.";
      showStatus(`테스트 실패: ${errorMsg}`, "error");
    }
  } catch (error) {
    showStatus(`통신 오류: ${error.message}`, "error");
  } finally {
    testBtn.disabled = false;
  }
}

// 키 표시/숨김 전환
function toggleKeyVisibility() {
  const isPassword = apiKeyInput.type === "password";
  apiKeyInput.type = isPassword ? "text" : "password";
  toggleVisibilityBtn.textContent = isPassword ? "키 숨기기" : "키 표시";
}

document.addEventListener("DOMContentLoaded", loadApiKey);
saveBtn.addEventListener("click", saveApiKey);
testBtn.addEventListener("click", testApiKey);
toggleVisibilityBtn.addEventListener("click", toggleKeyVisibility);
