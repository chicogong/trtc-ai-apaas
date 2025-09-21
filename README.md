# 🚀 TRTC AI aPaaS - 多场景 AI 语音应用平台

<div align="center">

[![TRTC AI](https://img.shields.io/badge/TRTC_AI-2.0.0-blue.svg)](https://cloud.tencent.com/product/trtc)
[![Node.js](https://img.shields.io/badge/Node.js-18.0.0-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

## ✨ 项目简介

基于腾讯 TRTC SDK 构建的多场景 AI 语音应用平台（aPaaS），提供了一系列开箱即用的 AI 语音应用，包括实时转录、同声传译、语音识别等多个独立应用。每个应用都是完整可运行的解决方案，可根据需求选择使用。

## 🎯 应用集合

本项目包含以下独立应用：

### 1. 📝 **实时转录应用** (`transcription.html`)
- 实时语音转文字
- 支持多人会议转录
- 支持热词识别
- 语音活动检测（VAD）

### 2. 🌍 **同声传译应用** (多个版本)
- **基础版** (`interpreter.html`) - 简单的实时翻译
- **双人版** (`interpreter_dual.html`) - 支持双人同时翻译
- **增强版** (`interpreter_v2.html`) - 支持多语言同时输出
- **调试版** (`interpreter_debug.html`, `interpreter_v2_debug.html`) - 包含详细参数控制

### 3. 🔧 **开发调试工具** (`trans_debug.html`)
- 转录参数调试
- 性能监控
- 实时日志查看

## 🌟 核心特性

- 🎯 **即插即用**：每个应用独立运行，无需复杂配置
- 🌍 **20+ 语言支持**：中英日韩及欧洲、东南亚语言
- 🔊 **实时 TTS**：多种音色选择的语音合成
- 🎙️ **智能降噪**：VAD、语义分段、背景噪声过滤
- 📱 **纯前端架构**：基于 WebRTC，无需安装客户端
- ⚡ **低延迟**：毫秒级响应，适合实时场景

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境

复制 `env.example` 为 `.env` 并配置腾讯云凭证：

```bash
cp env.example .env
```

必需的环境变量：
- `TENCENT_SECRET_ID` - 腾讯云 API 密钥 ID
- `TENCENT_SECRET_KEY` - 腾讯云 API 密钥
- `TRTC_SDK_APP_ID` - TRTC 应用 ID
- `TRTC_SECRET_KEY` - TRTC 密钥

### 3. 启动服务

```bash
npm start
# 服务运行在 http://127.0.0.1:3000
```

### 4. 访问应用

打开浏览器访问对应的应用页面：
- 实时转录：http://127.0.0.1:3000/transcription.html
- 同声传译：http://127.0.0.1:3000/interpreter_v2.html
- 更多应用见 `/public` 目录

## 📁 项目结构

```
├── public/                 # 前端应用集合
│   ├── assets/            # 共享静态资源
│   ├── transcription.html # 实时转录应用
│   ├── interpreter.html   # 基础同声传译
│   ├── interpreter_dual.html    # 双人同声传译
│   ├── interpreter_v2.html       # 增强版同声传译
│   ├── interpreter_v2_debug.html # 带调试功能的同声传译
│   ├── interpreter_debug.html    # 基础版调试界面
│   └── trans_debug.html         # 转录调试工具
├── server.js              # API 服务端
├── capi.js               # 腾讯云 API 封装
└── package.json          # 项目配置
```

## 🔧 技术架构

### 前端技术
- **WebRTC**：实时音视频通信
- **TRTC SDK**：腾讯实时音视频 SDK
- **原生 JavaScript**：零框架依赖，轻量高效

### 后端服务
- **Express.js**：轻量级 API 服务
- **TRTC API**：腾讯云 AI 语音服务接口

### API 端点

| 端点 | 方法 | 描述 |
|-----|------|-----|
| `/credentials` | POST | 生成 TRTC 用户凭证 |
| `/interpretation` | POST/DELETE | 启动/停止同声传译 |
| `/start-transcription` | POST | 启动语音转录 |
| `/stop-transcription` | POST | 停止语音转录 |
| `/transcription` | POST | 更新转录目标用户 |

## 🎯 应用场景

### 商业场景
- 🏢 **国际会议**：实时多语言翻译
- 📞 **客服中心**：通话实时记录与翻译
- 🎓 **在线教育**：课程实时字幕生成
- 📺 **直播字幕**：实时生成多语言字幕

### 技术特点
- **语音处理**：VAD 静音检测、语义断句、热词识别
- **多语言**：中文、英语、日韩、欧洲语言、东南亚语言
- **灵活部署**：支持公有云、私有化部署
- **高可用**：基于腾讯云基础设施，稳定可靠

## 📊 参数配置

### VAD 配置
- 静音阈值：240-2000ms 可调
- 远场降噪：0-3 级可选
- 语义分段：off/low/medium/high/auto

### 翻译配置
- 同时输出语言：最多 5 种
- TTS 音色：多种男女声可选
- 翻译模式：纯文本/语音合成

## 📄 许可证

MIT License

## 📞 联系与支持

- 📖 文档：[TRTC AI 文档](https://cloud.tencent.com/document/product/647/110584)
- 🐛 问题：[GitHub Issues](https://github.com/yourusername/trtc-ai-apaas/issues)
- 💬 交流：[开发者社区](https://cloud.tencent.com/developer/community)

---

<div align="center">
  <sub>Built with ❤️ using Tencent TRTC AI</sub>
</div>