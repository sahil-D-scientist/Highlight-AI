# Highlight AI — Chrome Extension

Select any text on a webpage, press **Ctrl+B** (or **Cmd+B** on Mac), and get an instant AI-powered response right on the page.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=googlechrome)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)

## Features

- **Multi-provider support** — OpenAI (GPT), Anthropic (Claude), and Google (Gemini)
- **Multiple models** — GPT-4.1, Claude Sonnet 4.5, Gemini 2.5 Pro, and more
- **Keyboard shortcut** — Select text → Ctrl+B → get answer
- **Draggable overlay** — Move the response popup anywhere on screen
- **Copy to clipboard** — One-click copy of AI responses
- **Privacy first** — API key stored locally on your device only, never sent to any server except the chosen AI provider
- **Clear button** — Instantly wipe your API key from storage

## Supported Models

| Provider | Models |
|----------|--------|
| **OpenAI** | GPT-4.1, GPT-4.1 Mini, GPT-4.5 Preview, GPT-4o, GPT-4o Mini, GPT-4 Turbo, GPT-3.5 Turbo |
| **Claude** | Claude Opus 4, Claude Sonnet 4, Claude Sonnet 4.5, Claude Haiku 4.5 |
| **Gemini** | Gemini 2.5 Pro, Gemini 2.5 Flash, Gemini 3.0 Pro, Gemini 3.0 Flash |

## Installation

1. Download or clone this repository
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the project folder
5. Click the extension icon in the toolbar
6. Select your AI provider, model, and paste your API key
7. Click **Save Settings**

## Usage

1. Go to any webpage
2. **Select text** with your mouse
3. Press **Ctrl+B** (Windows/Linux) or **Cmd+B** (Mac)
4. A draggable popup appears with the AI response
5. Press **Escape** or click outside to close

## Getting API Keys

- **OpenAI** — [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
- **Anthropic** — [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
- **Google Gemini** — [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

## Privacy

- Your API key is stored **only in Chrome's local storage** on your device
- Keys are sent **only** to the respective AI provider's API endpoint
- No analytics, no tracking, no third-party servers
- Use the **Clear** button to permanently delete your key

## License

MIT
