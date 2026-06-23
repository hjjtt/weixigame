# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

知记 Zhiji — AI 笔记总结与知识卡片微信小程序。用户拍照上传课堂笔记/板书，AI 自动提取文字、生成结构化摘要和知识卡片，通过艾宾浩斯复习曲线推送复习提醒。

## Repository Layout

- `xiaocx/` — 小程序项目（前端 + 云函数），所有开发在此目录
- `01-09-*` — 项目管理文档（选题、需求、原型、数据库设计、AI方案、合规、答辩、任务书）
- `AGENTS.md` — 详细的技术文档和规范参考

## Development

没有 CLI 构建命令。所有开发通过**微信开发者工具**完成。

```
# 安装前端依赖
cd xiaocx/miniprogram && npm install

# 安装云函数依赖（每个函数独立）
cd xiaocx/cloudfunctions/<functionName> && npm install

# 开发调试：用微信开发者工具打开 xiaocx/ 目录
# 上传云函数：右键云函数目录 → "上传并部署：云端安装依赖"
# 预览：微信开发者工具 → "预览" → 扫码
```

### DEV_MODE

`xiaocx/miniprogram/app.js` 顶部有 `DEV_MODE` 开关。`true` 时跳过云函数调用使用 mock 数据，`false` 时连接真实云环境。

## Architecture

### 4-Tab 结构

首页(home) / 学习(study) / AI助手(ai) / 我的(me)，共 51 个页面。

### Cloud Environment

- 云环境 ID: `cloud1-d0gqse69u309b1cfc` (在 `app.js` 的 `wx.cloud.init`)
- AppID: `wx250d61269b06e223`

### Cloud Functions (24 个)

| 类别 | 函数 |
|---|---|
| 核心 CRUD | `addRecord`, `listRecords`, `updateRecord`, `deleteRecord`, `getStats` |
| 查询 | `getData` (统一查询，type 分发), `getConfig`, `getUserProfile` |
| 用户 | `login`, `getOpenid`, `getPhone` |
| AI | `aiChat` (对话), `aiProxy` (通用), `aiImageUnderstand` (图像识别), `aiTextToImage` (文生图), `contentCheck` (审核) |
| 管理 | `adminStats`, `adminOperate`, `uploadFile`, `initDatabase` |
| 业务 | `purchaseVip`, `syncCoins` |

**云函数重要约束**：每个函数独立部署，共享模块 (`cloudfunctions/common/`) 必须**拷贝**到各函数的 `./common/` 目录，不能用 `../common/` 引用。

**getData 云函数**：统一查询入口，通过 `type` 参数分发不同查询（`homeDashboard`, `studyOverview`, `subjects`, `cardList`, `cardDetail`, `studyStats`, `studyRecords`, `wrongDetail`, `dueCards`）。

### Cloud Database (14 个集合)

- 用户集合: `users`, `notes`, `cards`, `review_logs`, `ai_usage`
- 系统集合: `admins`, `configs` (管理集合，前端不可直写)
- 社交: `favorites`, `shares`, `groups`
- 审计: `audit_logs`, `stats_daily`
- 配置: `subjects`, `_configs`

### Frontend Utilities

- `utils/ai-client.js` — AI 调用封装 (AIClient class)
- `utils/auth.js` — 登录/登出、管理员检查
- `utils/request.js` — 云函数调用封装（带 loading 管理）
- `utils/storage.js` — 本地存储封装（TTL + 敏感数据混淆加密）
- `utils/router.js` — 路由导航（带登录守卫）
- `utils/config.js` — 学科白名单、难度等级、艾宾浩斯间隔

### Design System

- `style/variables.wxss` — CSS 自定义属性（颜色、字体、间距、圆角、阴影、z-index）
- `style/common.wxss` — 全局工具类（flex、text、spacing、cards、buttons、safe areas）

## Coding Conventions

- **Syntax**: ES5 兼容语法用于小程序页面（避免 `...` 展开、解构赋值等需要 babel runtime 的写法）；云函数可用 ES6+
- **缩进**: 2 空格
- **文件名**: 小写+连字符 (`card-list/index.js`)
- **变量名**: 驼峰 (`userId`, `cardData`)
- **常量**: 全大写+下划线 (`MODELSCOPE_API_KEY`)
- **云函数返回**: `{code: 0, data: {...}}` 或 `{code: 错误码, msg: '错误信息'}`
- **软删除**: 使用 `isDeleted: true`，不物理删除
- **必填字段**: `_id`, `_openid`, `createTime`

## AI Integration

- Provider: ModelScope 魔搭社区，OpenAI 兼容协议
- API Base: `https://api-inference.modelscope.cn/v1`
- 模型: `Qwen/Qwen3-VL-8B-Instruct` (chat), `qwen-vl-plus` (vision), `stable-diffusion-3.5-large` (image), `moderation-plus` (safety)
- API Key 通过云函数环境变量 `MODELSCOPE_API_KEY` 配置，**绝不**提交到代码
- AI 调用前必须过内容审核，usage 必须落库到 `ai_usage` 集合

## Key Constraints

- 小程序页面用 ES5 语法，已安装 `@babel/runtime` 但部分 ES6 特性仍可能报错
- 云函数独立部署，每个函数自带 `./common/` 共享模块副本
- 文生图占成本 51%，需控制配额（免费 3 次/天，会员 50 次/天）
- 首次启动必须展示隐私政策，用户笔记图片 30 天后自动清理
- 不提供 K12 学科辅导，选"工具→效率"类目
- TabBar 图标必须使用 PNG 格式（不支持 SVG）
