/**
 * getUserProfile — 获取/更新用户资料
 *
 * 入参：
 *   - action: 'get' | 'update' (默认 update)
 *   - nickname / avatarUrl / gender / grade / subjects
 *
 * 返回：完整用户信息
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid, getUser } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;
const usersCollection = db.collection('users');

/**
 * 字段清洗（XSS 防护 + 长度限制）
 */
function sanitizeString(str, maxLen = 32) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[<>"'&]/g, '')
    .trim()
    .slice(0, maxLen);
}

function buildPublicUser(u, openid) {
  return {
    _id: u._id,
    _openid: openid,
    nickname: u.nickname || u.nickName || '学习者',
    avatarUrl: u.avatarUrl || '',
    gender: u.gender || 0,
    grade: u.grade || '',
    subjects: u.subjects || [],
    memberLevel: u.memberLevel || 0,
    memberExpireAt: u.memberExpireAt || null,
    aiQuotaUsed: u.aiQuotaUsed || 0,
    aiQuotaLimit: u.aiQuotaLimit || 10,
    totalCards: u.totalCards || 0,
    streakDays: u.streakDays || 0,
    isProfileCompleted: u.isProfileCompleted !== false,
    createTime: u.createTime || u.createdAt || 0
  };
}

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  const action = event.action || 'update';

  // 1) get：仅返回当前用户资料
  if (action === 'get') {
    const u = await getUser(openid);
    if (!u) return fail(CODE.NOT_FOUND, '用户不存在');
    return ok(buildPublicUser(u, openid));
  }

  // 2) update：写入字段
  const cleanNick = sanitizeString(event.nickname || event.nickName, 24);
  const cleanAvatar = sanitizeString(event.avatarUrl, 512);

  if (!cleanNick && !cleanAvatar && event.gender === undefined && !event.grade && !event.subjects) {
    return fail(CODE.PARAM_MISSING, '至少传入一个可更新字段');
  }

  const u = await getUser(openid);
  if (!u) return fail(CODE.NOT_FOUND, '用户不存在，请先调用 login');

  const data = { updateTime: Date.now() };
  if (cleanNick) data.nickname = cleanNick;
  if (cleanAvatar) {
    if (cleanAvatar.startsWith('cloud://') || /^https?:\/\//.test(cleanAvatar)) {
      data.avatarUrl = cleanAvatar;
    } else {
      return fail(CODE.PARAM_MISSING, '头像 URL 必须为 cloud:// 或 https://');
    }
  }
  if (event.gender !== undefined) data.gender = Number(event.gender) || 0;
  if (event.grade !== undefined) data.grade = String(event.grade).slice(0, 16);
  if (Array.isArray(event.subjects)) data.subjects = event.subjects.slice(0, 10).map(String);

  // 首次资料完善标记
  const isFirstComplete = !u.isProfileCompleted && !!(cleanNick && cleanAvatar);
  if (isFirstComplete) {
    data.isProfileCompleted = true;
    data.profileCompletedAt = Date.now();
  }

  await usersCollection.doc(u._id).update({ data });

  const updated = await getUser(openid);
  return ok({
    isFirstComplete,
    userInfo: buildPublicUser(updated, openid)
  });
});
