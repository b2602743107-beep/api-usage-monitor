# 🖥️ API Usage Monitor

> 实时监控你的 API 用量，不花一分钱，不耗一丝 Token。

---

## English | 中文

**English:**

API Usage Monitor is a free, open-source desktop app that lets you track the usage of any API in real time. It polls your API provider's usage endpoint every 30 seconds and displays the data on a clean dashboard — daily usage, monthly usage, cost estimates, and trend charts.

**Key Features:**
- 🔌 **Any API, Any Provider** — Works with OpenAI, DeepSeek, Qwen, Claude, or any custom API that exposes a usage endpoint
- 📊 **Real-time Dashboard** — Daily usage, monthly usage, cost estimate, and trend line chart powered by ECharts
- ⚠️ **Threshold Alerts** — Set usage/cost limits; triggers desktop notification + alert sound when exceeded
- 💾 **Local Storage** — All data stored in local SQLite (sql.js); **nothing leaves your machine**
- 🌍 **8 Languages** — English, 中文, Deutsch, Español, Français, 日本語, 한국어, Português
- 🎨 **Dark Tech UI** — Built with Vue 3 + TypeScript + Electron
- 📦 **Windows Installer** — One-click `.exe` setup, no command line needed

**中文：**

API Usage Monitor 是一款免费开源的桌面应用，实时监控任意 API 的用量数据。每 30 秒自动查询一次你配置的 API 用量接口，以仪表盘形式展示当日用量、本月用量、预估费用和趋势折线图。

**核心功能：**
- 🔌 **支持任意 API** — 兼容 OpenAI / DeepSeek / 通义千问 / Claude 或任何提供用量查询接口的 API 服务
- 📊 **实时仪表盘** — 当日用量、本月用量、费用预估、ECharts 趋势折线图
- ⚠️ **阈值告警** — 设置用量/费用上限，超限时桌面通知 + 提示音
- 💾 **本地存储** — 所有数据存储在本地 SQLite（sql.js），**绝不上传任何数据**
- 🌍 **8 种语言** — 中文、English、Deutsch、Español、Français、日本語、한국어、Português
- 🎨 **深色科技风 UI** — Vue 3 + TypeScript + Electron 构建
- 📦 **Windows 安装包** — 一键 `.exe` 安装，无需命令行

---

## ⚠️ Important Disclaimer | 重要声明

|  | English | 中文 |
|--|---------|------|
| **No Extra Cost** | This software does **NOT** charge any fees. It is completely free and open source (MIT License). | 本软件**不收取**任何费用，完全免费开源（MIT 协议）。 |
| **No Extra API Consumption** | This software queries your API provider's **usage/statistics endpoint only**. It does **NOT** call any AI/LLM completion endpoints and will **NOT** consume your API tokens or credits. | 本软件**仅**查询 API 服务商提供的**用量统计接口**，**不会**调用任何 AI/大模型推理接口，**不会**消耗你的 API Token 或额度。 |
| **Privacy First** | All data is stored **locally** on your machine. No telemetry, no analytics, no data collection of any kind. | 所有数据**仅存储在本地**。无遥测、无统计、无任何数据收集。 |
| **Usage Estimate** | Cost estimates are calculated locally based on unit price × usage. They are approximate and may differ from your provider's billing. | 费用预估为本地计算（单价 × 用量），仅供参考，实际计费以服务商账单为准。 |

---

## 📸 Screenshots / 截图

*(Coming soon)*

---

## 🚀 Quick Start / 快速开始

### Download / 下载

Go to [Releases](../../releases) and download the latest `API Usage Monitor Setup x.x.x.exe`.

前往 [Releases](../../releases) 下载最新版 `API Usage Monitor Setup x.x.x.exe`。

### Build from Source / 从源码构建

```bash
# Clone / 克隆
git clone https://github.com/YOUR_USERNAME/api-usage-monitor.git
cd api-usage-monitor

# Install / 安装依赖
npm install

# Dev / 开发模式
npm run dev

# Build installer / 构建安装包
npm run dist
```

---

## 🔧 How It Works / 工作原理

```
┌──────────────┐     Every 30s      ┌──────────────────┐
│  API Usage   │ ──── poll ────────▶│  Your API        │
│  Monitor     │                    │  Provider        │
│  (Electron)  │◀── JSON response ──│  (Usage endpoint)│
└──────┬───────┘                    └──────────────────┘
       │
       ▼
┌──────────────┐
│  Local SQLite │  ← All data stays on your machine
└──────────────┘
```

1. Configure your API: name, API key, usage query URL, request headers
2. Define response field mapping (e.g., `data.daily_usage` for today's usage)
3. Set unit price for cost estimation (optional)
4. Set usage/cost thresholds for alerts (optional)
5. The app polls every 30 seconds and updates the dashboard automatically

---

## 🛠️ Tech Stack / 技术栈

| Layer | Technology |
|-------|-----------|
| Framework | Electron 34 |
| Frontend | Vue 3 + TypeScript + Vite |
| State | Pinia |
| Charts | ECharts + vue-echarts |
| Database | sql.js (SQLite WASM) |
| i18n | vue-i18n |
| UI | Custom dark theme |
| Build | electron-vite + electron-builder |

---

## 📄 License / 协议

MIT — Free for personal and commercial use.

MIT — 个人和商业用途均免费。

---

## 🤝 Contributing / 贡献

Issues and PRs are welcome! Please open an issue first to discuss what you'd like to change.

欢迎提 Issue 和 PR！改动前请先开 Issue 讨论。
