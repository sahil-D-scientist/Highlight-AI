// content.js — listens for Ctrl+B / Cmd+B, shows draggable overlay with AI response

const SYSTEM_PROMPT = "You are a precise and helpful AI assistant. The user will provide a piece of selected text from a webpage. Your job is to understand and answer based strictly on that text. Be clear, concise, and accurate. Do not add information beyond what the text contains unless asked to explain or elaborate.";

// Cache settings in memory — avoids a storage round-trip on every Alt+B
let cachedSettings = { provider: "openai", model: "gpt-4o-mini", apiKey: "" };

chrome.storage.local.get(["provider", "model", "apiKey"], (data) => {
  Object.assign(cachedSettings, data);
});

chrome.storage.onChanged.addListener((changes) => {
  for (const key of ["provider", "model", "apiKey"]) {
    if (changes[key]) cachedSettings[key] = changes[key].newValue;
  }
});

// ─── Overlay state ────────────────────────────────────────────────────────────

let overlay = null;
let overlayBody = null;
let overlayCopyBtn = null;
let isLoading = false;

// ─── Keyboard handler (via Chrome commands API) ───────────────────────────────

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") removeOverlay();
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.type !== "TRIGGER_AI") return;
  if (isLoading) return;

  const selectedText = window.getSelection()?.toString().trim();
  if (!selectedText) return;

  const position = getSelectionPosition();
  const { provider, model, apiKey } = cachedSettings;

  if (!apiKey) {
    showOverlay("⚠️ No API key set. Click the extension icon to configure.", selectedText, position, true);
    return;
  }

  showOverlay(null, selectedText, position);
  isLoading = true;

  chrome.runtime.sendMessage(
    {
      type: "AI_QUERY",
      payload: {
        provider: provider || "openai",
        model: model || "gpt-4o-mini",
        apiKey,
        systemPrompt: SYSTEM_PROMPT,
        userText: selectedText
      }
    },
    (response) => {
      isLoading = false;
      if (chrome.runtime.lastError) {
        updateOverlay("Error: " + chrome.runtime.lastError.message, true);
        return;
      }
      updateOverlay(response.ok ? response.result : response.error, !response.ok);
    }
  );
});

document.addEventListener("mousedown", (e) => {
  if (overlay && !overlay.contains(e.target)) removeOverlay();
});

// ─── Overlay ──────────────────────────────────────────────────────────────────

function showOverlay(message, selectedText, position, isError = false) {
  removeOverlay();

  overlay = document.createElement("div");
  overlay.id = "ai-assistant-overlay";

  const header = document.createElement("div");
  header.className = "ai-overlay-header";
  const title = document.createElement("span");
  title.className = "ai-overlay-title";
  title.textContent = "AI Assistant";
  const closeBtn = document.createElement("button");
  closeBtn.className = "ai-overlay-close";
  closeBtn.title = "Close";
  closeBtn.textContent = "✕";
  closeBtn.addEventListener("click", removeOverlay);
  header.appendChild(title);
  header.appendChild(closeBtn);

  overlayBody = document.createElement("div");
  overlayBody.className = "ai-overlay-body";

  overlayCopyBtn = document.createElement("button");
  overlayCopyBtn.className = "ai-copy-btn";
  overlayCopyBtn.textContent = "Copy";
  overlayCopyBtn.style.display = "none";

  const footer = document.createElement("div");
  footer.className = "ai-overlay-footer";
  footer.appendChild(overlayCopyBtn);

  overlay.appendChild(header);

  if (selectedText) {
    const query = document.createElement("div");
    query.className = "ai-overlay-query";
    query.textContent = `"${truncate(selectedText, 120)}"`;
    overlay.appendChild(query);
  }

  overlay.appendChild(overlayBody);
  overlay.appendChild(footer);

  overlay.style.top = position.top + "px";
  overlay.style.left = position.left + "px";

  document.body.appendChild(overlay);
  makeDraggable(overlay, header);

  if (message) {
    updateOverlay(message, isError);
  } else {
    const spinner = document.createElement("div");
    spinner.className = "ai-spinner";
    overlayBody.appendChild(spinner);
  }
}

function updateOverlay(text, isError = false) {
  if (!overlay) return;
  overlayBody.innerHTML = "";

  if (isError) {
    const errEl = document.createElement("div");
    errEl.className = "ai-error";
    errEl.textContent = text;
    overlayBody.appendChild(errEl);
  } else {
    const responseEl = document.createElement("div");
    responseEl.className = "ai-response-text";
    responseEl.innerHTML = formatResponse(text);
    overlayBody.appendChild(responseEl);
    overlayCopyBtn.style.display = "inline-block";
    overlayCopyBtn.onclick = () => {
      navigator.clipboard.writeText(text).then(() => {
        overlayCopyBtn.textContent = "Copied!";
        setTimeout(() => { overlayCopyBtn.textContent = "Copy"; }, 1500);
      });
    };
  }
}

function removeOverlay() {
  if (!overlay) return;
  overlay.remove();
  overlay = overlayBody = overlayCopyBtn = null;
  isLoading = false;
}

// ─── Drag ─────────────────────────────────────────────────────────────────────

function makeDraggable(el, handle) {
  handle.addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("ai-overlay-close")) return;
    e.preventDefault();
    e.stopPropagation(); // prevent document mousedown from closing the overlay

    const startX    = e.clientX;
    const startY    = e.clientY;
    const startLeft = parseInt(el.style.left, 10);
    const startTop  = parseInt(el.style.top,  10);

    function onMove(e) {
      el.style.left = (startLeft + e.clientX - startX) + "px";
      el.style.top  = (startTop  + e.clientY - startY) + "px";
    }
    function onUp() {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup",   onUp);
    }
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup",   onUp);
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getSelectionPosition() {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return { top: 100, left: 100 };

  // position: fixed — all coords are viewport-relative, no scroll offset needed
  const rect = sel.getRangeAt(0).getBoundingClientRect();
  const top = Math.min(rect.bottom + 10, window.innerHeight - 60);
  let left = rect.left + rect.width / 2 - 200;
  left = Math.max(10, Math.min(left, window.innerWidth - 420));
  return { top, left };
}

function truncate(str, max) {
  return str.length > max ? str.slice(0, max) + "…" : str;
}

const RE_AMP    = /&/g;
const RE_LT     = /</g;
const RE_GT     = />/g;
const RE_CODE   = /```([\s\S]*?)```/g;
const RE_INLC   = /`([^`]+)`/g;
const RE_BOLD   = /\*\*([^*]+)\*\*/g;
const RE_ITALIC = /\*([^*]+)\*/g;
const RE_NL     = /\n/g;

function formatResponse(text) {
  return text
    .replace(RE_AMP, "&amp;")
    .replace(RE_LT, "&lt;")
    .replace(RE_GT, "&gt;")
    .replace(RE_CODE, "<pre><code>$1</code></pre>")
    .replace(RE_INLC, "<code>$1</code>")
    .replace(RE_BOLD, "<strong>$1</strong>")
    .replace(RE_ITALIC, "<em>$1</em>")
    .replace(RE_NL, "<br>");
}
