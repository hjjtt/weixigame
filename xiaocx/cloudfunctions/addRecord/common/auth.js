/**
 * auth.js — 用户身份与权限校验
 *
 * 主要功能：
 *  1. 解析 wxContext 获取 openid/unionid
 *  2. 校验用户是否存在/被封禁
 *  3. 管理员角色校验
 */

const cloud = require('wx-server-sdk');
const { fail, CODE } = require('./wx-utils');

/**
 * 获取当前用户 openid（未登录则抛 4002）
 */
function requireOpenid(wxContext) {
  const openid = wxContext && wxContext.OPENID;
  if (!openid) {
    const e = new Error('未登录');
    e.code = CODE.UNAUTHORIZED;
    throw e;
  }
  return openid;
}

/**
 * 获取用户记录（不存在自动创建）
 * @param {string} openid
 */
async function getOrCreateUser(openid) {
  const db = cloud.database();
  const _ = db.command;

  const userCol = db.collection('users');
  const r = await userCol.where({ _openid: openid }).limit(1).get();
  if (r.data && r.data.length) {
    const u = r.data[0];
    if (u.status && u.status !== 1) {
      const e = new Error('账号已被封禁');
      e.code = CODE.FORBIDDEN;
      throw e;
    }
    return u;
  }

  // 不存在则创建（首次登录）
  const now = Date.now();
  const doc = {
    _openid: openid,
    nickname: '学习者',
    avatarUrl: '',
    memberLevel: 0,
    aiQuotaUsed: 0,
    aiQuotaLimit: 10,
    totalCards: 0,
    streakDays: 0,
    status: 1,
    createTime: now,
    updateTime: now
  };
  const add = await userCol.add({ data: doc });
  return { _id: add._id, ...doc };
}

/**
 * 获取用户记录（不创建）
 */
async function getUser(openid) {
  const db = cloud.database();
  const r = await db.collection('users').where({ _openid: openid }).limit(1).get();
  return (r.data && r.data[0]) || null;
}

/**
 * 是否管理员
 * @param {string} openid
 * @param {number} minRole 1=超管 2=运营 3=客服 4=审计
 */
async function isAdmin(openid, minRole = 1) {
  const db = cloud.database();
  const r = await db.collection('admins')
    .where({ _openid: openid, status: 1 })
    .limit(1)
    .get();
  if (!r.data || !r.data.length) return false;
  return r.data[0].role <= minRole;
}

/**
 * 断言为管理员，否则抛 4003
 */
async function requireAdmin(openid, minRole = 1) {
  const ok = await isAdmin(openid, minRole);
  if (!ok) {
    const e = new Error('需要管理员权限');
    e.code = CODE.FORBIDDEN;
    throw e;
  }
}

/**
 * 校验 AI 配额（每日）
 * @param {string} openid
 * @param {number} cost 本次消耗
 */
async function checkAiQuota(openid, cost = 1) {
  const u = await getUser(openid);
  if (!u) return; // 没记录则不扣量（首次调用兜底）
  const today = new Date().toISOString().slice(0, 10);
  const lastReset = u.aiQuotaResetDate || '';
  let used = u.aiQuotaUsed || 0;
  let limit = u.aiQuotaLimit || 10;
  // 会员提额
  if ((u.memberLevel || 0) >= 1) limit = 100;

  if (lastReset !== today) {
    used = 0;
  }
  if (used + cost > limit) {
    const e = new Error('今日 AI 次数已用完，明天再来吧～');
    e.code = CODE.RATE_LIMIT;
    throw e;
  }
  // 异步累加（不阻塞）
  const db = cloud.database();
  const _ = db.command;
  db.collection('users').where({ _openid: openid }).update({
    data: {
      aiQuotaUsed: _.inc(cost),
      aiQuotaResetDate: today,
      updateTime: Date.now()
    }
  }).catch(e => console.error('quota update fail', e));
}

module.exports = {
  requireOpenid,
  getOrCreateUser,
  getUser,
  isAdmin,
  requireAdmin,
  checkAiQuota
};
