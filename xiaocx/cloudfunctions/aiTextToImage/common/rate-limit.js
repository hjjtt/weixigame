/**
 * rate-limit.js — 限流模块
 *
 * 内存版（单实例生效）。生产环境建议替换为 Redis：
 *   const redis = require('redis').createClient(...)
 *
 * 策略：固定窗口（每 windowSec 秒内最多 max 次）
 */

const cache = new Map();

/**
 * 限流检查
 * @param {string} uid  用户 openid 或 IP
 * @param {string} action  动作名（chat/image_understand/...）
 * @param {number} max  最大次数
 * @param {number} windowSec  窗口秒数
 */
async function checkRateLimit(uid, action, max, windowSec) {
  const bucket = Math.floor(Date.now() / 1000 / windowSec);
  const key = `${uid}_${action}_${bucket}`;
  const cur = (cache.get(key) || 0) + 1;
  cache.set(key, cur);
  // 窗口结束后清理
  setTimeout(() => cache.delete(key), windowSec * 1000 + 100);
  if (cur > max) {
    const e = new Error('请求过于频繁，请稍后再试');
    e.code = 429;
    throw e;
  }
}

module.exports = { checkRateLimit };
