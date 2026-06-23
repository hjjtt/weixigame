/**
 * wx-utils.js — 统一响应格式与错误码
 *
 * 用法：
 *   const { ok, fail, CODE } = require('../common/wx-utils');
 *   return ok({ x: 1 });
 *   return fail(CODE.PARAM_MISSING, '缺少 field');
 */

// 业务错误码
const CODE = {
  SUCCESS: 0,            // 成功
  PARAM_MISSING: 4000,   // 参数缺失
  SENSITIVE: 4001,       // 敏感内容
  UNAUTHORIZED: 4002,    // 未登录
  FORBIDDEN: 4003,       // 无权限
  NOT_FOUND: 4004,       // 资源不存在
  CONFLICT: 4005,        // 资源冲突
  RATE_LIMIT: 429,       // 限流
  UPSTREAM_TIMEOUT: 5001,// 上游超时
  UPSTREAM_ERROR: 5002,  // 上游错误
  AI_DOWN: 5000,         // AI 服务不可用
  DB_ERROR: 6000,        // 数据库错误
  STORAGE_ERROR: 6001,   // 存储错误
  INTERNAL: 9999         // 内部错误
};

const MSG = {
  0: 'success',
  4000: '请求参数错误',
  4001: '内容含敏感信息',
  4002: '请先登录',
  4003: '无权访问该资源',
  4004: '资源不存在',
  4005: '资源已存在',
  429: '操作太频繁，请稍后再试',
  5000: 'AI 服务暂不可用',
  5001: '网络较慢，请重试',
  5002: '上游服务异常',
  6000: '数据库错误',
  6001: '存储错误',
  9999: '内部错误'
};

/**
 * 成功响应
 * @param {object} data 业务数据
 * @param {object} extra 附加字段（如 usage、costMs）
 */
function ok(data = null, extra = {}) {
  const resp = { code: 0, msg: 'success' };
  if (data !== null) resp.data = data;
  Object.assign(resp, extra);
  return resp;
}

/**
 * 失败响应
 * @param {number} code 业务码
 * @param {string} msg  错误信息（可选，默认按 code 取）
 * @param {object} extra 附加字段（detail 等）
 */
function fail(code, msg = '', extra = {}) {
  const resp = { code, msg: msg || MSG[code] || 'unknown error' };
  Object.assign(resp, extra);
  return resp;
}

/**
 * 异步异常包装：自动捕获 try/catch 中的异常
 * @param {Function} fn 业务函数
 */
function safe(fn) {
  return async (event, context) => {
    try {
      return await fn(event, context);
    } catch (e) {
      console.error('[safe]', e);
      // 自定义 code
      if (e && typeof e.code === 'number' && e.code >= 1000) {
        return fail(e.code, e.message);
      }
      return fail(CODE.INTERNAL, e.message || 'internal error', { detail: e.stack });
    }
  };
}

/**
 * 参数校验
 * @param {object} obj 被校验对象
 * @param {string[]} fields 必填字段列表
 */
function requireFields(obj, fields) {
  const missing = fields.filter(f => obj[f] === undefined || obj[f] === null || obj[f] === '');
  if (missing.length) {
    const e = new Error(`缺少参数: ${missing.join(', ')}`);
    e.code = CODE.PARAM_MISSING;
    throw e;
  }
}

/**
 * 截断文本（避免超出 LLM 上下文）
 * @param {string} text
 * @param {number} max
 */
function truncate(text, max = 4000) {
  if (!text) return '';
  const s = String(text);
  return s.length > max ? s.slice(0, max) : s;
}

module.exports = {
  CODE,
  MSG,
  ok,
  fail,
  safe,
  requireFields,
  truncate
};
