/**
 * login — 微信登录与用户初始化
 *
 * 流程：
 *   1. 通过 cloud.getWXContext() 获取 openid/unionid
 *   2. 在 users 集合中查找/创建用户记录
 *   3. 生成自定义登录态 token（HMAC-SHA256，含 openid + 过期时间）
 *   4. 返回 token + 用户基本信息
 *
 * 依赖：wx-server-sdk
 * 环境变量：LOGIN_TOKEN_SECRET（强烈建议在控制台配置）
 */

const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const { ok, fail, safe, requireFields, CODE } = require('./common/wx-utils');
const { getOrCreateUser } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const TOKEN_SECRET = process.env.LOGIN_TOKEN_SECRET || 'zhiji_default_secret_change_me_in_prod';
const TOKEN_TTL = 7 * 24 * 60 * 60 * 1000; // 7 天

/**
 * 生成自定义登录态 token
 * 格式：base64url(payload).base64url(signature)
 */
function generateToken(openid) {
  const payload = { openid, exp: Date.now() + TOKEN_TTL };
  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payloadBase64)
    .digest('base64url');
  return `${payloadBase64}.${signature}`;
}

/**
 * 验证 token（保留扩展能力）
 */
function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadBase64, signature] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payloadBase64).digest('base64url');
  if (expected !== signature) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString());
    if (payload.exp && payload.exp < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

exports.main = safe(async (event) => {
  const { OPENID, UNIONID } = cloud.getWXContext();

  let openid = OPENID;
  let unionid = UNIONID;

  if (!openid && event.code) {
    const wxApiRes = await cloud.openapi.auth.code2Session({
      appid: process.env.WX_APPID || '',
      secret: process.env.WX_SECRET || '',
      js_code: event.code,
      grant_type: 'authorization_code'
    });
    openid = wxApiRes.openid;
    unionid = wxApiRes.unionid;
  }

  if (!openid) {
    return fail(CODE.UNAUTHORIZED, '获取 openid 失败');
  }

  const user = await getOrCreateUser(openid);
  const token = generateToken(openid);

  const updateData = { updateTime: Date.now() };
  if (unionid) updateData.unionid = unionid;
  db.collection('users').where({ _openid: openid }).update({
    data: updateData
  }).catch(() => {});

  return ok({
    token,
    openid,
    unionid: unionid || '',
    isNew: false,
    userInfo: {
      _id: user._id,
      _openid: openid,
      nickname: user.nickname || '学习者',
      avatarUrl: user.avatarUrl || '',
      memberLevel: user.memberLevel || 0,
      totalCards: user.totalCards || 0,
      streakDays: user.streakDays || 0,
      isProfileCompleted: true
    }
  });
});

module.exports.verifyToken = verifyToken;
