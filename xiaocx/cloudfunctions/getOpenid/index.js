/**
 * getOpenid — 快速获取当前用户的 openid
 *
 * 用途：小程序端首次进入时调用，把 openid 存到 globalData
 * 区别于 login：不签发 token、不写 users 库，纯查询
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = safe(async (event) => {
  const { OPENID, APPID, UNIONID } = cloud.getWXContext();
  if (!OPENID) {
    return fail(CODE.UNAUTHORIZED, '未登录');
  }
  return ok({ openid: OPENID, appid: APPID, unionid: UNIONID || '' });
});
