/**
 * logger.js — 统一日志
 *
 * 在云函数中 console.log/error/info 会被微信云开发采集
 * 本模块做一层封装，统一格式：时间 / 级别 / 函数名 / 上下文 / 消息
 */

const START = Date.now();

function ts() {
  return new Date().toISOString();
}

function fmt(level, fn, msg, ctx) {
  const base = `[${ts()}] [${level}] [${fn || '-'}] ${msg}`;
  if (ctx && Object.keys(ctx).length) {
    try {
      return base + ' ' + JSON.stringify(ctx);
    } catch (e) {
      return base + ' [ctx serialize fail]';
    }
  }
  return base;
}

function info(fn, msg, ctx) {
  console.log(fmt('INFO', fn, msg, ctx));
}

function warn(fn, msg, ctx) {
  console.warn(fmt('WARN', fn, msg, ctx));
}

function error(fn, msg, ctx) {
  console.error(fmt('ERROR', fn, msg, ctx));
}

/**
 * 性能计时
 * @param {string} fn 函数名
 */
function timer(fn) {
  const t0 = Date.now();
  return {
    end: (label) => info(fn, `${label || 'cost'} ${Date.now() - t0}ms`)
  };
}

/**
 * 审计日志写入（audit_logs 集合）
 */
async function audit(operatorId, action, payload = {}, level = 1) {
  try {
    const cloud = require('wx-server-sdk');
    if (!cloud.database) return;
    await cloud.database().collection('audit_logs').add({
      data: {
        operatorId,
        action,
        payload,
        level,
        createTime: Date.now()
      }
    });
  } catch (e) {
    error('audit', 'write fail: ' + e.message);
  }
}

module.exports = { info, warn, error, timer, audit, START };
