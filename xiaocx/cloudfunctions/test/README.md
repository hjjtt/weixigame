# Cloud Functions — Test Suite

本目录提供 2 套测试：

| 文件 | 用途 | 运行 |
|------|------|------|
| `smoke.test.js` | 纯逻辑测试（common 模块） | `node test/smoke.test.js` |
| `integration.test.js` | 集成测试（mock wx-server-sdk） | `node test/integration.test.js` |

## 1. 冒烟测试

测试 `common/` 下所有模块的纯逻辑（无副作用、无云函数调用）。

```bash
cd D:/vis/weixigame/06-项目源码/cloudfunctions
node test/smoke.test.js
```

**覆盖**：
- `wx-utils.ok / fail / safe / requireFields / truncate`
- `sensitive.hasSensitive / findSensitive / maskOutput / maskDeep`
- `logger.timer`

## 2. 集成测试

通过 mock `wx-server-sdk`，在本地 Node 环境运行云函数（不依赖微信云开发）。

```bash
cd D:/vis/weixigame/06-项目源码/cloudfunctions
# 首次需要安装 wx-server-sdk（即使 mock 也需要 require 通过）
npm install --no-save wx-server-sdk@~2.6.3
node test/integration.test.js
```

**覆盖**：
- `login`（mock OPENID + 模拟用户创建）
- `addRecord`（写入 notes 集合）
- `listRecords`（查询）
- `getStats`（统计聚合）

## 3. 真实环境测试

在部署到云开发后，通过小程序开发者工具的真机调试或体验版二维码进行端到端测试。

```bash
# 1) 在小程序 app.js 中初始化
wx.cloud.init({ env: 'your-env-id' });

# 2) 调用示例
wx.cloud.callFunction({
  name: 'getOpenid',
  data: {},
  success: console.log,
  fail: console.error
});
```

## 4. 持续集成建议

```yaml
# .github/workflows/test.yml
name: Cloud Functions Test
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '16'
      - run: npm install --no-save wx-server-sdk@~2.6.3
      - run: node test/smoke.test.js
      - run: node test/integration.test.js
```

---

最后更新：2026-06-16
