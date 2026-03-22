const MODELS = {
  openai: [
    // GPT-4.1 family (Apr 2025)
    { id: "gpt-4.1",       label: "GPT-4.1" },
    { id: "gpt-4.1-mini",  label: "GPT-4.1 Mini" },
    // GPT-4.5
    { id: "gpt-4.5-preview", label: "GPT-4.5 Preview" },
    // GPT-4o family
    { id: "gpt-4o",        label: "GPT-4o" },
    { id: "gpt-4o-mini",   label: "GPT-4o Mini" },
    // Legacy
    { id: "gpt-4-turbo",   label: "GPT-4 Turbo" },
    { id: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" }
  ],
  claude: [
    // Claude 4 series
    { id: "claude-opus-4-20250514",        label: "Claude Opus 4" },
    { id: "claude-sonnet-4-20250514",      label: "Claude Sonnet 4" },
    // Claude 4.5 series
    { id: "claude-sonnet-4-5-20250929",    label: "Claude Sonnet 4.5" },
    { id: "claude-haiku-4-5-20251001",     label: "Claude Haiku 4.5" }
  ],
  gemini: [
    // Gemini 2.5 series
    { id: "gemini-2.5-pro",   label: "Gemini 2.5 Pro" },
    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
    // Gemini 3 series
    { id: "gemini-3.0-pro",   label: "Gemini 3.0 Pro" },
    { id: "gemini-3.0-flash", label: "Gemini 3.0 Flash" }
  ]
};

const providerEl = document.getElementById("provider");
const modelEl = document.getElementById("model");
const apiKeyEl = document.getElementById("apiKey");
const saveBtn = document.getElementById("save");
const clearBtn = document.getElementById("clear");
const statusEl = document.getElementById("status");
const toggleKeyBtn = document.getElementById("toggleKey");

function populateModels(provider) {
  modelEl.innerHTML = "";
  MODELS[provider].forEach(m => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m.label;
    modelEl.appendChild(opt);
  });
}

providerEl.addEventListener("change", () => populateModels(providerEl.value));

toggleKeyBtn.addEventListener("click", () => {
  const isPassword = apiKeyEl.type === "password";
  apiKeyEl.type = isPassword ? "text" : "password";
  toggleKeyBtn.textContent = isPassword ? "🙈" : "👁";
});

// Load saved settings
chrome.storage.local.get(["provider", "model", "apiKey"], (data) => {
  const provider = data.provider || "openai";
  providerEl.value = provider;
  populateModels(provider);
  if (data.model) modelEl.value = data.model;
  if (data.apiKey) apiKeyEl.value = data.apiKey;
});

clearBtn.addEventListener("click", () => {
  chrome.storage.local.remove("apiKey", () => {
    apiKeyEl.value = "";
    apiKeyEl.type = "password";
    toggleKeyBtn.textContent = "👁";
    showStatus("API key cleared.");
  });
});

saveBtn.addEventListener("click", () => {
  const apiKey = apiKeyEl.value.trim();
  if (!apiKey) {
    showStatus("Please enter an API key.", true);
    return;
  }
  chrome.storage.local.set({
    provider: providerEl.value,
    model: modelEl.value,
    apiKey
  }, () => {
    showStatus("Settings saved!");
  });
});

function showStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.className = isError ? "error" : "";
  setTimeout(() => { statusEl.textContent = ""; statusEl.className = ""; }, 2500);
}
