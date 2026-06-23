# 知记 Zhiji

AI 笔记总结与知识卡片微信小程序。用户拍照上传课堂笔记/板书，AI 自动提取文字、生成结构化摘要和知识卡片，并通过艾宾浩斯复习曲线推送复习提醒。目标用户为大中专学生，解决"记笔记容易、复习难"的痛点。

## Tech Stack

- **Language**: JavaScript (微信原生小程序 + Node.js 云函数)
- **Framework**: 微信小程序框架 (WXML/WXSS/JS)
- **Backend**: 微信云开发 (CloudBase)
  - 云数据库: NoSQL 文档数据库 (14 个集合)
  - 云存储: 图片/文件存储
  - 云函数: 19 个 Node.js 函数
- **AI Provider**: ModelScope 魔搭社区 (OpenAI 兼容协议)
  - 图像识别+对话: `qwen-vl-plus` (¥0.008-0.024/千 tokens)
  - 文生图: `stable-diffusion-3.5-large` (¥0.16/张)
  - 内容审核: `moderation-plus` (¥0.002/千次)
- **Key Libraries**:
  - `wx-server-sdk` ~2.6.3 (云函数 SDK)
  - `openai` ^4.20.0 (ModelScope 客户端)
  - `axios` ^1.6.0 (HTTP 请求)
  - `docx` ^9.7.1 (文档生成)

## Quick Commands

### 小程序开发
- **安装依赖**: `cd xiaocx && npm install`
- **开发调试**: 使用微信开发者工具打开 `xiaocx/` 目录
- **上传云函数**: 右键云函数目录 → "上传并部署：云端安装依赖"
- **预览**: 微信开发者工具 → "预览" → 扫码体验

### 云函数部署
```bash
# 进入云函数目录
cd xiaocx/cloudfunctions

# 安装依赖（每个函数都需要）
cd aiChat && npm install
cd ../aiImageUnderstand && npm install
cd ../aiTextToImage && npm install
cd ../aiContentCheck && npm install

# 在微信开发者工具中右键函数 → 上传并部署
```

### 数据库初始化
- 在微信开发者工具中右键 `cloudfunctions/initDatabase` → 上传并部署
- 在云开发控制台调用该函数创建 14 个集合及索引

### 环境变量配置
在云开发控制台为以下函数配置 `MODELSCOPE_API_KEY`：
- `aiChat`
- `aiImageUnderstand`
- `aiTextToImage`
- `aiContentCheck`

## Project Structure

```
weixigame/
├── xiaocx/                          # 小程序项目根目录
│   ├── miniprogram/                 # 前端代码
│   │   ├── pages/                   # 页面 (42 个)
│   │   │   ├── home/               # 首页模块 (5 页)
│   │   │   ├── study/              # 学习模块 (9 页)
│   │   │   ├── ai/                 # AI 功能模块 (7 页)
│   │   │   ├── me/                 # 个人中心 (9 页)
│   │   │   ├── admin/              # 管理后台 (1 页)
│   │   │   ├── share/              # 分享模块 (4 页)
│   │   │   └── common/             # 公共页面 (2 页)
│   │   ├── components/             # 自定义组件
│   │   ├── utils/                  # 工具函数
│   │   │   └── ai-client.js       # AI 调用封装
│   │   ├── images/                 # 静态资源
│   │   └── app.js/json/wxss       # 全局配置
│   ├── cloudfunctions/             # 云函数 (19 个)
│   │   ├── aiChat/                # AI 对话
│   │   ├── aiImageUnderstand/     # 图像识别
│   │   ├── aiTextToImage/         # 文生图
│   │   ├── aiContentCheck/        # 内容审核
│   │   ├── login/                 # 登录
│   │   ├── initDatabase/          # 数据库初始化
│   │   └── ...                    # 其他 CRUD 函数
│   └── project.config.json        # 项目配置
│
├── 01-选题与立项/                   # 立项文档
├── 02-需求调研/                     # 需求分析报告
├── 03-原型设计/                     # 页面跳转逻辑、信息架构
├── 04-数据库设计/                   # 14 个集合的完整设计
├── 05-AI接入方案/                   # ModelScope 接入文档
├── 07-合规清单/                     # 合规整改清单
├── 08-答辩材料/                     # 答辩 PPT、报告
└── 09-任务书/                       # 实训任务书
```

## Conventions

### 代码风格
- **JavaScript**: ES6+ 语法，使用 `async/await` 处理异步
- **命名规范**:
  - 文件名: 小写+连字符 (如 `card-list/index.js`)
  - 变量名: 驼峰命名 (如 `userId`, `cardData`)
  - 常量: 全大写+下划线 (如 `MODELSCOPE_API_KEY`)
- **缩进**: 2 空格 (见 `project.config.json` editorSetting)

### 云函数规范
- 所有云函数必须包含错误处理和日志记录
- 返回格式统一: `{code: 0, data: {...}}` 或 `{code: 错误码, msg: '错误信息'}`
- 敏感操作（AI 调用、支付等）必须经云函数，前端不持有 API Key
- 用户级限流：使用 `rate-limit.js` 共享模块

### 数据库规范
- 集合命名: 小写+下划线 (如 `review_logs`, `ai_usage`)
- 管理集合: 下划线前缀 (如 `_admins`, `_configs`) 禁止前端直写
- 必填字段: `_id`, `_openid`, `createTime`
- 软删除: 使用 `isDeleted: true` 标记，不物理删除

### AI 调用规范
- 所有 AI 请求必须先过内容审核 (`moderation-plus`)
- 输出必须过本地敏感词库过滤
- usage 必须落库到 `ai_usage` 集合用于成本统计
- 错误码: 4000(参数错误) / 4001(敏感内容) / 429(限流) / 5000(服务异常)

## Important Notes

### 开发注意事项
1. **API Key 安全**: 绝不将 `MODELSCOPE_API_KEY` 提交到 Git 或前端代码
2. **云函数部署**: 修改云函数后必须重新上传并部署，本地修改不会自动同步
3. **数据库索引**: 新增查询场景时需手动在云开发控制台添加索引
4. **图片上传**: 前端上传前压缩到 1080p，避免 base64 过大
5. **AI 成本**: 文生图占成本 51%，需严格控制配额（免费 3 次/天，会员 50 次/天）

### 合规要求
- 首次启动必须展示用户协议和隐私政策，强制勾选同意
- 用户笔记图片 30 天后自动清理（定时云函数）
- AI 生成内容需标注"仅供参考，不构成专业意见"
- 不提供 K12 学科辅导，选择"工具→效率"类目避开办学资质

### 性能优化
- 相同图片 hash 命中后直接复用 AI 结果（缓存命中率 30%+）
- 待复习卡片查询使用 `nextReviewTime` 索引，避免全表扫描
- 公开笔记广场使用游标分页 (`_id < lastId`)，避免 `skip` 性能问题

### 成本预估
- 日活 100 用户: 约 ¥470/月
- 日活 1000 用户: 约 ¥4,705/月
- 主要成本: 文生图 (51%) > AI 问答 (36%) > 拍照识别 (13%)

### 答辩演示要点
- 可现场用评委的板书/PPT 拍照生成知识卡，互动感强
- 5s 内完成"拍照→识别→总结→生成卡片"全流程
- 展示艾宾浩斯复习推送（微信订阅消息）
- 强调"微信生态+AI 三模态+知识卡片"三重差异化

## Key Contacts & Resources

- **ModelScope 控制台**: https://modelscope.cn (API Key 管理)
- **微信云开发文档**: https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html
- **项目 AppID**: `wx250d61269b06e223` (见 `project.config.json`)
- **云开发环境**: 需在 `app.js` 中配置 `wx.cloud.init({env: 'your-env-id'})`
