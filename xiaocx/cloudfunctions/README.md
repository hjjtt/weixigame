# 知记 Zhiji — 云函数集合

> 项目：AI 笔记总结与知识卡片小程序
> 技术栈：微信云开发（CloudBase）+ ModelScope（OpenAI 兼容协议）
> 版本：v1.0 | 维护：Zhiji Team

本目录包含项目所有云函数源码，按"用户域 / AI 域 / 笔记域 / 工具域"组织。

---

## 一、目录总览

```
cloudfunctions/
├── common/                       # 共用工具（5 模块）
│   ├── wx-utils.js               # 统一响应 + 错误码
│   ├── auth.js                   # 用户身份 / 权限
│   ├── db.js                     # 数据库封装
│   ├── logger.js                 # 日志
│   ├── sensitive.js              # 敏感词过滤
│   ├── openai-client.js          # OpenAI 客户端工厂
│   └── rate-limit.js             # 限流
│
├── 用户域（4 个）
│   ├── login                     # 微信登录 / 签发 token
│   ├── getOpenid                 # 快速获取 openid
│   ├── getUserProfile            # 资料读 + 写
│   └── uploadFile                # 通用文件上传
│
├── AI 域（5 个）
│   ├── aiChat                    # 流式对话（推荐）
│   ├── aiImageUnderstand         # 图像理解（OCR / 笔记）
│   ├── aiTextToImage             # 文生图
│   ├── contentCheck              # 内容安全
│   └── aiProxy                   # 统一代理（兼容旧版）
│
└── 笔记域（5 个）
    ├── addRecord                 # 新增笔记
    ├── listRecords               # 列表查询
    ├── updateRecord              # 更新
    ├── deleteRecord              # 软/硬删除
    └── getStats                  # 学习统计
```

**共 15 个云函数 + 7 个共用模块**。

---

## 二、每个云函数说明

| # | 函数 | 作用 | 依赖 | 超时 | 权限 |
|---|------|------|------|------|------|
| 1 | `login` | 微信登录、签发 token、用户初始化 | - | 20s | code2Session |
| 2 | `getOpenid` | 快速返回当前用户 openid | - | 10s | - |
| 3 | `getUserProfile` | 读 / 更新用户资料 | - | 10s | - |
| 4 | `uploadFile` | 文件上传（base64 / fileContent） | - | 30s | - |
| 5 | `aiChat` | AI 流式对话 | MODELSCOPE_API_KEY | 60s | - |
| 6 | `aiImageUnderstand` | 图像理解（OCR / 笔记结构化） | MODELSCOPE_API_KEY | 60s | - |
| 7 | `aiTextToImage` | 文生图（保存到云存储） | MODELSCOPE_API_KEY | 120s | - |
| 8 | `contentCheck` | 内容审核（微信 + 本地词库） | - | 30s | msgSecCheck/imgSecCheck |
| 9 | `aiProxy` | 旧版统一代理（保留兼容） | MODELSCOPE_API_KEY | 60s | security.* |
| 10 | `addRecord` | 新增笔记 | - | 15s | - |
| 11 | `listRecords` | 笔记/总结/卡片 列表查询 | - | 15s | - |
| 12 | `updateRecord` | 更新记录 | - | 15s | - |
| 13 | `deleteRecord` | 软/硬删除 | - | 15s | - |
| 14 | `getStats` | 学习统计 | - | 15s | - |
| 15 | `getStats` | （同上） | - | 15s | - |

---

## 三、部署顺序

按以下顺序上传（确保 `common/` 模块先可用；但 common 本身不会被部署为函数，只是被引用）：

```
1. login          — 必须最先；其他函数依赖 login 流程
2. getOpenid      — 通用工具
3. getUserProfile — 通用工具
4. uploadFile     — 文件上传
5. contentCheck   — 内容审核
6. aiChat         — 核心 AI 能力
7. aiImageUnderstand
8. aiTextToImage
9. aiProxy        — 旧版兼容
10. addRecord     — 笔记域
11. listRecords
12. updateRecord
13. deleteRecord
14. getStats
```

> 实际上 `common/` 是被 `require('../common/...')` 引用，**不需要单独部署**。微信云开发会自动把 `common/` 下的文件连同主函数一起打包上传。

---

## 四、权限配置

### 4.1 配置文件（`config.json`）

```json
{
  "permissions": {
    "openapi": [
      "auth.code2Session",        // login 用
      "security.msgSecCheck",     // contentCheck
      "security.imgSecCheck"
    ]
  },
  "triggers": [],                 // 定时任务，留空
  "timeout": 60                   // 秒
}
```

### 4.2 集合权限（数据库层）

在云开发控制台 → 数据库 → 各集合 → 权限设置：

| 集合 | 推荐权限 |
|------|----------|
| users | 仅创建者可读，**所有写关闭**（走 login 云函数） |
| notes / summaries / cards | 仅创建者读写 |
| review_logs / ai_usage | 仅创建者可读，写关闭（云函数代理写） |
| _admins / _configs / _audit_logs / _stats_daily | **完全关闭**（仅云函数 + 管理后台） |
| subjects | 所有用户可读，写关闭 |

安全规则 JSON 示例（notes）：

```json
{
  "read": "doc._openid == auth.openid",
  "write": "doc._openid == auth.openid"
}
```

### 4.3 云存储权限

| 目录 | 权限 |
|------|------|
| notes/ | 仅创建者 |
| avatars/ | 仅创建者 |
| ai-images/ | 仅创建者 |
| temp/ | 公开读（用于临时预览） |

---

## 五、环境变量配置

### 5.1 必填项

| 变量名 | 必填函数 | 说明 | 示例 |
|--------|----------|------|------|
| `MODELSCOPE_API_KEY` | 所有 AI 函数 | ModelScope 推理 API Key | `ms-xxxxxxxx` |
| `LOGIN_TOKEN_SECRET` | login | token 签名密钥 | 32 位随机串 |
| `WX_APPID` | login (兜底) | 微信小程序 appid | `wxabcdef...` |
| `WX_SECRET` | login (兜底) | 微信小程序 secret | `xxxxxxxx` |

### 5.2 可选项

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `MODELSCOPE_BASE_URL` | `https://api-inference.modelscope.cn/v1` | 推理端点（可指向自部署网关） |

### 5.3 配置方法

#### 方式一：控制台（推荐）

1. 打开 [微信云开发控制台](https://console.cloud.tencent.com/tcb)
2. 进入环境 → 云函数 → 选中函数 → 函数配置
3. 找到"环境变量"区域 → 添加
4. **每次新增/修改环境变量后必须重新部署函数**

#### 方式二：CLI 工具

```bash
tcb fn config update aiChat --env '{"MODELSCOPE_API_KEY":"ms-xxxx"}'
tcb fn config update login --env '{"LOGIN_TOKEN_SECRET":"<32位>","WX_APPID":"wx...","WX_SECRET":"..."}'
```

### 5.4 密钥安全 4 条铁律

1. 绝不把 Key 写进 `index.js` / 注释 / README
2. 绝不把 Key 传到前端 `globalData` / `storage`
3. 绝不在云函数日志里 `console.log(apiKey)`
4. 绝不在 Git 中提交（`.gitignore` 阻断 `*.env`、`*.local`）

---

## 六、上传并部署

### 6.1 微信开发者工具（推荐）

1. 打开微信开发者工具，导入 `06-项目源码` 目录
2. 打开「云开发」面板，绑定环境
3. 在 `cloudfunctions/` 目录右键 → 在外部终端中打开
4. 执行：
   ```bash
   # 每个函数首次部署时执行（云函数根目录）
   npm install
   ```
5. 右键单个函数文件夹（如 `login`）→ **「上传并部署：云端安装依赖」**
6. 等待上传完成（首次约 30-60s）

> **批量上传**：右键 `cloudfunctions/` 父目录 → 「同步云函数列表」可一次性比对并部署差异。

### 6.2 CLI 工具

```bash
# 安装
npm install -g @cloudbase/cli

# 登录
tcb login

# 一键部署所有（推荐）
tcb fn deployall

# 单个部署
tcb fn deploy login
tcb fn deploy aiChat
# ... 重复
```

### 6.3 部署后验证

```bash
# 在小程序端测试
wx.cloud.callFunction({
  name: 'getOpenid',
  data: {}
}).then(res => console.log(res));
```

或运行 `test/` 目录下的脚本（见下）。

---

## 七、调试与监控

### 7.1 日志查看

- 控制台 → 云函数 → 选中函数 → 「日志」标签
- 关键日志前缀：`[INFO] [aiChat] ...`、`[ERROR] [aiProxy] ...`

### 7.2 性能监控

在控制台 → 监控，设置告警：
- 错误率 > 1% 告警
- 平均耗时 > 10s 告警
- 单日调用量 > 10000 告警

### 7.3 配额管理

- 微信云开发：默认 4 万次/月（免费），超额 ¥0.5/万次
- ModelScope：免费档 60 QPM；按量付费需申请

---

## 八、扩展开发

### 8.1 新增云函数

1. 在 `cloudfunctions/` 下新建目录，命名遵循业务
2. 创建 `index.js` / `package.json` / `config.json`
3. 引用 `common/` 工具：
   ```js
   const { ok, fail, safe } = require('../common/wx-utils');
   const { requireOpenid } = require('../common/auth');
   const { checkRateLimit } = require('../common/rate-limit');
   ```
4. 按上述方式上传

### 8.2 共用模块更新

修改 `common/` 下任一文件后，**所有引用该文件的函数都需重新部署**才能生效（云函数间是隔离沙箱）。

### 8.3 数据库集合变更

修改集合字段时，同步更新：
- `04-数据库设计/数据库设计文档.md`
- 集合安全规则（控制台）
- 索引（控制台或 initDatabase 函数）

---

## 九、附录：完整函数清单

```
[用户域] login, getOpenid, getUserProfile, uploadFile
[AI 域]  aiChat, aiImageUnderstand, aiTextToImage, contentCheck, aiProxy
[笔记域] addRecord, listRecords, updateRecord, deleteRecord, getStats
```

**合计 15 个云函数 + 7 个共用模块**。

---

**最后更新**：2026-06-16 | **负责人**：Zhiji Team
