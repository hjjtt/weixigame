# 知记 Zhiji — AI 笔记总结与知识卡片

> 微信小程序 · 微信云开发 · ModelScope AI · 艾宾浩斯复习

**知记**是一款面向大中专学生的 AI 笔记助手微信小程序。用户拍照上传课堂笔记/板书，AI 自动提取文字、生成结构化摘要和知识卡片，并通过艾宾浩斯遗忘曲线智能推送复习提醒，解决"记笔记容易、复习难"的痛点。

## 目录

- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [架构设计](#架构设计)
  - [4-Tab 页面结构](#4-tab-页面结构)
  - [云函数清单](#云函数清单)
  - [数据库集合](#数据库集合)
  - [AI 接入方案](#ai-接入方案)
- [页面路由](#页面路由)
- [设计系统](#设计系统)
- [项目管理文档](#项目管理文档)
- [合规与安全](#合规与安全)
- [成本预估](#成本预估)
- [开发约定](#开发约定)
- [许可证](#许可证)

## 功能特性

- **拍照识别**：拍摄课堂笔记/板书，AI 自动 OCR 提取文字并结构化
- **知识卡片**：AI 将笔记总结为问答式知识卡片，支持分类、标签、收藏
- **艾宾浩斯复习**：基于遗忘曲线的智能推送，在最佳复习时间点提醒
- **AI 对话**：针对笔记内容自由提问，AI 辅助理解与扩展
- **文生图**：根据知识点生成配图，辅助记忆（会员功能）
- **学习统计**：可视化学习时长、卡片掌握度、复习进度
- **笔记广场**：公开分享笔记卡片，支持收藏、点赞
- **内容审核**：AI 生成内容 + 用户上传内容双重安全审核
- **VIP 会员**：订阅制解锁文生图、更长的 AI 对话等高级功能

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端框架 | 微信小程序原生 | WXML + WXSS + JavaScript (ES5/ES6) |
| 后端 | 微信云开发 CloudBase | 云函数 (Node.js) + 云数据库 + 云存储 |
| AI 服务 | ModelScope 魔搭社区 | OpenAI 兼容协议，多模型支持 |
| 图像识别 | `qwen-vl-plus` | 多模态视觉理解，¥0.008-0.024/千 tokens |
| 文本对话 | `Qwen/Qwen3-VL-8B-Instruct` | 通用对话，笔记问答 |
| 文生图 | `stable-diffusion-3.5-large` | 知识配图生成，¥0.16/张 |
| 内容审核 | `moderation-plus` | 文本/图片安全审核，¥0.002/千次 |
| 文档生成 | `docx` ^9.7.1 | 笔记导出 Word |
| 图片处理 | `image-size` ^2.0.2 | 图片尺寸检测 |

## 项目结构

```
weixigame/
├── xiaocx/                              # 小程序项目（微信开发者工具打开此目录）
│   ├── miniprogram/                     # 前端代码
│   │   ├── app.js                       # 全局入口（云开发初始化、DEV_MODE 开关）
│   │   ├── app.json                     # 全局配置（路由、TabBar、权限）
│   │   ├── app.wxss                     # 全局样式
│   │   ├── pages/                       # 页面目录（51 个页面）
│   │   │   ├── home/                    # 首页模块
│   │   │   │   ├── index/              # 首页仪表盘
│   │   │   │   ├── search/             # 搜索
│   │   │   │   ├── notification/       # 消息通知
│   │   │   │   └── ...
│   │   │   ├── study/                   # 学习模块
│   │   │   │   ├── index/              # 学习概览
│   │   │   │   ├── card-list/          # 卡片列表
│   │   │   │   ├── card-detail/        # 卡片详情
│   │   │   │   ├── review/             # 复习页面
│   │   │   │   ├── wrong-detail/       # 错题详情
│   │   │   │   └── ...
│   │   │   ├── ai/                      # AI 功能模块
│   │   │   │   ├── index/              # AI 助手首页
│   │   │   │   ├── chat/               # AI 对话
│   │   │   │   ├── camera/             # 拍照识别
│   │   │   │   ├── image-gen/          # 文生图
│   │   │   │   └── ...
│   │   │   ├── me/                      # 个人中心
│   │   │   │   ├── index/              # 我的页面
│   │   │   │   ├── profile/            # 个人资料
│   │   │   │   ├── settings/           # 设置
│   │   │   │   ├── vip/                # VIP 会员
│   │   │   │   └── ...
│   │   │   ├── admin/                   # 管理后台
│   │   │   │   └── dashboard/          # 管理仪表盘
│   │   │   ├── share/                   # 分享模块
│   │   │   │   ├── square/             # 笔记广场
│   │   │   │   ├── card-preview/       # 卡片预览
│   │   │   │   └── ...
│   │   │   └── common/                  # 公共页面
│   │   │       ├── login/              # 登录页
│   │   │       └── privacy/            # 隐私政策
│   │   ├── components/                  # 自定义组件
│   │   │   ├── card-item/              # 知识卡片组件
│   │   │   ├── navbar/                 # 自定义导航栏
│   │   │   ├── empty-state/            # 空状态占位
│   │   │   └── ...
│   │   ├── utils/                       # 工具函数库
│   │   │   ├── ai-client.js            # AI 调用封装（AIClient class）
│   │   │   ├── auth.js                 # 登录/登出、管理员检查
│   │   │   ├── request.js              # 云函数调用封装（带 loading）
│   │   │   ├── storage.js              # 本地存储封装（TTL + 加密）
│   │   │   ├── router.js               # 路由导航（带登录守卫）
│   │   │   └── config.js               # 学科白名单、难度等级、艾宾浩斯间隔
│   │   ├── style/                       # 全局样式
│   │   │   ├── variables.wxss          # CSS 自定义属性（设计 Token）
│   │   │   └── common.wxss             # 全局工具类
│   │   └── images/                      # 静态资源（TabBar 图标等）
│   ├── cloudfunctions/                  # 云函数（19 个）
│   │   ├── common/                      # 共享模块（源，需拷贝到各函数）
│   │   │   ├── auth.js                 # 认证中间件
│   │   │   ├── db.js                   # 数据库封装
│   │   │   ├── logger.js               # 日志工具
│   │   │   ├── openai-client.js        # ModelScope API 客户端
│   │   │   ├── rate-limit.js           # 用户级限流
│   │   │   ├── sensitive.js            # 敏感词过滤
│   │   │   └── wx-utils.js             # 微信工具函数
│   │   ├── login/                       # 用户登录
│   │   ├── getOpenid/                   # 获取 OpenID
│   │   ├── getPhone/                    # 获取手机号
│   │   ├── addRecord/                   # 添加笔记记录
│   │   ├── listRecords/                 # 查询笔记列表
│   │   ├── updateRecord/               # 更新笔记
│   │   ├── deleteRecord/               # 删除笔记（软删除）
│   │   ├── getData/                     # 统一查询入口（type 分发）
│   │   ├── getStats/                    # 学习统计
│   │   ├── getConfig/                   # 获取配置
│   │   ├── getUserProfile/             # 获取用户资料
│   │   ├── aiChat/                      # AI 对话
│   │   ├── aiProxy/                     # AI 通用代理
│   │   ├── aiImageUnderstand/          # 图像识别（拍照笔记）
│   │   ├── aiTextToImage/              # 文生图
│   │   ├── contentCheck/               # 内容安全审核
│   │   ├── purchaseVip/                # VIP 购买
│   │   ├── syncCoins/                   # 金币同步
│   │   ├── adminStats/                  # 管理统计
│   │   ├── adminOperate/               # 管理操作
│   │   ├── uploadFile/                  # 文件上传
│   │   └── initDatabase/               # 数据库初始化
│   └── project.config.json             # 微信开发者工具配置
│
├── 01-选题与立项/                        # 4 个备选方案 + 对比分析
├── 02-需求调研/                          # 需求调研报告
├── 03-原型设计/                          # 页面信息架构 + 页面跳转逻辑
├── 04-数据库设计/                        # 14 个集合的完整设计文档
├── 05-AI接入方案/                        # ModelScope 接入技术方案
├── 07-合规清单/                          # 小程序合规整改清单
├── 08-答辩材料/                          # 实训报告大纲 + 答辩 PPT 大纲
├── 09-任务书/                            # 实训任务书 + 生成脚本
│
├── test-mini/                           # 测试用最小小程序项目
├── package.json                         # Node 依赖（docx 文档生成）
├── AGENTS.md                            # AI 开发助手指南
└── README.md                            # 本文件
```

## 快速开始

### 环境要求

- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)（最新稳定版）
- Node.js 16+
- 微信小程序 AppID（已配置：`wx250d61269b06e223`）
- 微信云开发环境（已配置：`cloud1-d0gqse69u309b1cfc`）
- ModelScope API Key（需在云开发控制台配置环境变量）

### 本地开发

```bash
# 1. 安装前端依赖
cd xiaocx/miniprogram
npm install

# 2. 安装云函数依赖（每个函数独立安装）
cd ../cloudfunctions/aiChat && npm install
cd ../aiImageUnderstand && npm install
cd ../aiTextToImage && npm install
cd ../contentCheck && npm install
# ... 其他云函数同理

# 3. 用微信开发者工具打开 xiaocx/ 目录
# 4. 在 app.js 中设置 DEV_MODE = true 可使用 mock 数据开发
```

### 云函数部署

1. 在微信开发者工具中，右键 `cloudfunctions/` 下的函数目录
2. 选择 **"上传并部署：云端安装依赖"**
3. 在云开发控制台为 AI 相关函数配置环境变量 `MODELSCOPE_API_KEY`

### 数据库初始化

1. 右键 `cloudfunctions/initDatabase` → 上传并部署
2. 在云开发控制台调用该函数，自动创建 14 个集合及索引

## 架构设计

### 4-Tab 页面结构

```
首页 (home)          学习 (study)         AI助手 (ai)          我的 (me)
├─ 仪表盘            ├─ 学习概览          ├─ AI 对话            ├─ 个人信息
├─ 快捷入口          ├─ 知识卡片列表      ├─ 拍照识别           ├─ 我的笔记
├─ 今日待复习        ├─ 卡片详情          ├─ 文生图             ├─ 我的收藏
├─ 学习日历          ├─ 学科筛选          ├─ 识别历史           ├─ 学习统计
├─ 通知中心          ├─ 复习队列          ├─ 图片预览           ├─ VIP 中心
└─ 搜索              ├─ 复习结果          ├─ 上下文管理         ├─ 设置
                     ├─ 错题详情          └─ 使用配额           ├─ 帮助反馈
                     ├─ 学习统计                              └─ 关于
                     └─ 复习记录
```

### 云函数清单

| 类别 | 函数名 | 功能 | 限流 |
|------|--------|------|------|
| 用户 | `login` | 微信登录，返回自定义 token | - |
| 用户 | `getOpenid` | 获取用户 OpenID | - |
| 用户 | `getPhone` | 获取微信绑定手机号 | - |
| 核心 CRUD | `addRecord` | 添加笔记记录（含 AI 处理触发） | ✓ |
| 核心 CRUD | `listRecords` | 分页查询笔记列表 | - |
| 核心 CRUD | `updateRecord` | 更新笔记内容/状态 | ✓ |
| 核心 CRUD | `deleteRecord` | 软删除笔记 | ✓ |
| 查询 | `getData` | 统一查询（type 分发 9 种查询） | - |
| 查询 | `getStats` | 学习统计数据聚合 | - |
| 查询 | `getConfig` | 获取系统配置 | - |
| 查询 | `getUserProfile` | 获取用户详细资料 | - |
| AI | `aiChat` | AI 对话（流式/非流式） | ✓ |
| AI | `aiProxy` | AI 通用代理（转发请求） | ✓ |
| AI | `aiImageUnderstand` | 图像识别（拍照→文字→卡片） | ✓ |
| AI | `aiTextToImage` | 文生图（知识配图） | ✓ |
| AI | `contentCheck` | 内容安全审核 | - |
| 业务 | `purchaseVip` | VIP 会员购买 | ✓ |
| 业务 | `syncCoins` | 金币余额同步 | - |
| 管理 | `adminStats` | 管理后台统计数据 | - |
| 管理 | `adminOperate` | 管理操作（封禁/删除等） | ✓ |
| 系统 | `uploadFile` | 文件上传到云存储 | - |
| 系统 | `initDatabase` | 数据库集合与索引初始化 | - |

> `getData` 云函数通过 `type` 参数分发：`homeDashboard`、`studyOverview`、`subjects`、`cardList`、`cardDetail`、`studyStats`、`studyRecords`、`wrongDetail`、`dueCards`

### 数据库集合

| 集合名 | 说明 | 权限 |
|--------|------|------|
| `users` | 用户信息（积分、VIP状态、学习偏好） | 仅创建者可读写 |
| `notes` | 原始笔记（图片URL、OCR文本） | 仅创建者可读写 |
| `cards` | 知识卡片（问答对、标签、掌握度） | 仅创建者可读写 |
| `review_logs` | 复习记录（艾宾浩斯间隔、正确率） | 仅创建者可读写 |
| `ai_usage` | AI 调用记录（模型、tokens、费用） | 仅创建者可读 |
| `favorites` | 收藏关系（用户→卡片） | 仅创建者可读写 |
| `shares` | 分享记录（广场公开卡片） | 仅创建者可读写 |
| `groups` | 学习小组 | 仅创建者可读写 |
| `audit_logs` | 操作审计日志 | 管理员只读 |
| `stats_daily` | 每日统计快照 | 管理员只读 |
| `subjects` | 学科分类配置 | 所有人可读 |
| `_admins` | 管理员账号 | 仅管理员可读写 |
| `_configs` | 系统配置（下划线前缀=禁止前端直写） | 仅管理员可读写 |

> 所有集合必填字段：`_id`、`_openid`、`createTime`。软删除使用 `isDeleted: true` 标记。

### AI 接入方案

```
用户拍照/提问
    ↓
前端 → 云函数 aiChat / aiImageUnderstand / aiTextToImage
    ↓
[第1层] contentCheck 内容审核 (moderation-plus)
    ↓ (通过)
[第2层] 本地敏感词库过滤
    ↓ (通过)
[第3层] ModelScope API 调用
    ├─ qwen-vl-plus (图像识别)
    ├─ Qwen3-VL-8B-Instruct (对话)
    └─ stable-diffusion-3.5-large (文生图)
    ↓
[第4层] 输出敏感词过滤
    ↓
返回结果 + ai_usage 落库
```

**关键安全措施**：
- API Key 仅存储在云函数环境变量，前端代码不持有
- 所有 AI 请求必须经过内容审核
- usage 记录到 `ai_usage` 集合用于成本统计和异常检测
- 用户级限流（`rate-limit.js`）：免费 10 次/天 AI 调用，会员 100 次/天

## 页面路由

全部 51 个页面在 `xiaocx/miniprogram/app.json` 中注册，主要路由：

```
pages/home/index              → 首页仪表盘
pages/study/index             → 学习概览
pages/study/card-list         → 知识卡片列表
pages/study/card-detail       → 卡片详情（含复习）
pages/study/review            → 复习队列
pages/study/stats             → 学习统计
pages/ai/index                → AI 助手首页
pages/ai/chat                 → AI 对话
pages/ai/camera               → 拍照识别
pages/ai/image-gen            → 文生图
pages/me/index                → 个人中心
pages/me/vip                  → VIP 会员
pages/me/settings             → 设置
pages/admin/dashboard         → 管理后台
pages/share/square            → 笔记广场
pages/common/login            → 登录
pages/common/privacy          → 隐私政策
```

## 设计系统

全局样式定义在 `xiaocx/miniprogram/style/` 目录：

### CSS 变量 (`variables.wxss`)

- **主色调**：品牌蓝 `#4A90D9`，辅助色 `#67C23A`(成功) / `#F56C6C`(错误) / `#E6A23C`(警告)
- **文字层级**：标题 `#1A1A1A` / 正文 `#333333` / 辅助 `#999999` / 禁用 `#CCCCCC`
- **间距体系**：基于 8px 的增量（8/12/16/20/24/32）
- **圆角**：`4px`(小) / `8px`(中) / `12px`(大) / `50%`(圆形)
- **阴影**：三级阴影（卡片/浮层/模态框）
- **z-index**：`100`(dropdown) / `500`(sticky) / `1000`(modal) / `2000`(toast)

### 工具类 (`common.wxss`)

- Flex 布局：`.flex`, `.flex-center`, `.flex-between`, `.flex-wrap`
- 文字：`.text-left`, `.text-center`, `.text-ellipsis`
- 间距：`.mt-8`, `.mb-16`, `.p-20` 等
- 卡片：`.card`, `.card-shadow`, `.card-border`
- 按钮：`.btn-primary`, `.btn-outline`, `.btn-ghost`
- 安全区：`.safe-top`, `.safe-bottom`

## 项目管理文档

项目包含从选题到答辩的完整文档链：

| 阶段 | 目录 | 内容 |
|------|------|------|
| 选题与立项 | `01-选题与立项/` | 4 个备选方案（AI单词卡片/AI口语陪练/AI笔记总结/AI错题本）及对比分析 |
| 需求调研 | `02-需求调研/` | 用户需求调研报告，含目标用户画像和功能优先级 |
| 原型设计 | `03-原型设计/` | 51 个页面的信息架构和页面跳转逻辑 |
| 数据库设计 | `04-数据库设计/` | 14 个集合的字段定义、索引策略、关系图 |
| AI 方案 | `05-AI接入方案/` | ModelScope 接入技术方案、模型选型、成本分析 |
| 合规 | `07-合规清单/` | 微信小程序审核合规整改清单 |
| 答辩 | `08-答辩材料/` | 实训报告大纲 + 答辩 PPT 大纲 |
| 任务书 | `09-任务书/` | 实训任务书（含 Node.js 自动生成脚本） |

## 合规与安全

- **隐私政策**：首次启动强制展示，用户必须勾选同意才能使用
- **内容审核**：AI 生成内容标注"仅供参考，不构成专业意见"
- **数据清理**：用户笔记图片 30 天后自动清理
- **类目选择**：工具 → 效率（不涉及 K12 学科辅导，避开办学资质）
- **敏感词过滤**：本地敏感词库 + AI 审核双重保障
- **软删除**：所有删除操作使用 `isDeleted` 标记，不物理删除数据

## 成本预估

| 日活用户 | AI 月成本 | 主要构成 |
|----------|-----------|----------|
| 100 | ~¥470 | 文生图 51% + AI 问答 36% + 拍照识别 13% |
| 500 | ~¥2,350 | 同上比例 |
| 1000 | ~¥4,705 | 同上比例 |

> 微信云开发配额：云函数调用 10 万次/月免费额度，云数据库 2GB 免费存储

## 开发约定

### 代码风格

- 小程序页面使用 ES5 兼容语法（避免 `...` 展开、解构赋值）
- 云函数可使用 ES6+（`async/await`、箭头函数等）
- 缩进：2 空格
- 文件名：小写 + 连字符（`card-list/index.js`）
- 变量：驼峰命名（`userId`, `cardData`）
- 常量：全大写 + 下划线（`MODELSCOPE_API_KEY`）

### 云函数规范

- 返回格式统一：`{code: 0, data: {...}}` 或 `{code: 错误码, msg: '错误信息'}`
- 错误码定义：
  - `0` — 成功
  - `4000` — 参数错误
  - `4001` — 敏感内容
  - `4010` — 未登录
  - `4030` — 权限不足
  - `4290` — 限流
  - `5000` — 服务异常

### 数据库规范

- 集合命名：小写 + 下划线（`review_logs`、`ai_usage`）
- 管理集合以下划线前缀（`_admins`、`_configs`）
- 必填字段：`_id`、`_openid`、`createTime`
- 软删除：`isDeleted: true`
- 游标分页：`_id < lastId`（避免 `skip` 性能问题）

### DEV_MODE

`xiaocx/miniprogram/app.js` 顶部有 `DEV_MODE` 开关：
- `true` — 使用 mock 数据，跳过云函数调用
- `false` — 连接真实云开发环境

## 许可证

本项目为课程实训项目，仅用于学习交流。
