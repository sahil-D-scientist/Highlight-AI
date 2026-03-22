// background.js — handles API calls and keyboard command forwarding

// Forward Ctrl+B / Cmd+B command to the active tab's content script
chrome.commands.onCommand.addListener((command) => {
  if (command !== "trigger-ai") return;
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab?.id || !tab.url?.startsWith("http")) return; // skip chrome:// and new tab pages
    chrome.tabs.sendMessage(tab.id, { type: "TRIGGER_AI" }, () => {
      void chrome.runtime.lastError; // suppress uncaught error if content script not ready
    });
  });
});

// Pre-built static headers per provider
const HEADERS_OPENAI = (apiKey) => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${apiKey}`
});

const HEADERS_CLAUDE = (apiKey) => ({
  "Content-Type": "application/json",
  "x-api-key": apiKey,
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-direct-browser-access": "true"
});

const HEADERS_GEMINI = {
  "Content-Type": "application/json"
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "AI_QUERY") return;
  handleAIQuery(message.payload)
    .then(result => sendResponse({ ok: true, result }))
    .catch(err  => sendResponse({ ok: false, error: err.message }));
  return true; // keep channel open for async response
});

async function handleAIQuery({ provider, model, apiKey, systemPrompt, userText }) {
  switch (provider) {
    case "openai":  return callOpenAI(model, apiKey, systemPrompt, userText);
    case "claude":  return callClaude(model, apiKey, systemPrompt, userText);
    case "gemini":  return callGemini(model, apiKey, systemPrompt, userText);
    default: throw new Error("Unknown provider: " + provider);
  }
}

async function callOpenAI(model, apiKey, systemPrompt, userText) {
  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user",   content: userText }
  ];

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: HEADERS_OPENAI(apiKey),
    body: JSON.stringify({ model, messages, max_tokens: 1024 })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `OpenAI error ${res.status}`);
  }
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

async function callClaude(model, apiKey, systemPrompt, userText) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: HEADERS_CLAUDE(apiKey),
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: userText }]
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Claude error ${res.status}`);
  }
  const data = await res.json();
  return data.content[0].text.trim();
}

async function callGemini(model, apiKey, systemPrompt, userText) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: HEADERS_GEMINI,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userText }] }]
      })
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini error ${res.status}`);
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text.trim();
}
