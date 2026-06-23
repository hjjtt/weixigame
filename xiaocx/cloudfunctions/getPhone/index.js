/**
 * getPhone — 手机号授权获取（任务书模块1-用户登录体系）
 *
 * 支持两种微信接口（按入参自动选择）：
 *   1. 旧版 cloudID 方式：event.cloudID → cloud.getOpenData
 *      （前端 utils/auth.js getPhoneNumber 用的就是这个）
 *   2. 新版 code 方式：event.code → phonenumber.getPhoneNumber
 *      （微信 2023 起推荐）
 *
 * 入参：{ cloudID?: string, code?: string }
 * 返回：{ phone, hasPhone }
 *
 * 注意：手机号仅返回给当前用户自己，不暴露给其它用户；
 *       云函数内部同时把手机号写入 users 集合（脱敏字段 phone 用于展示）。
 */

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function ok(data) { return { code: 0, data }; }
function fail(code, msg) { return { code, msg }; }
const CODE = { PARAM_MISSING: 4000, UNAUTHORIZED: 4002, UPSTREAM_ERROR: 5002 };

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  if (!openid) return fail(CODE.UNAUTHORIZED, '未登录');

  let phone = '';

  // 1) 优先用新版 code 方式
  if (event.code) {
    try {
      const r = await cloud.openapi.phonenumber.getPhoneNumber({ code: event.code });
      phone = (r.phoneInfo && r.phoneInfo.phoneNumber) || '';
    } catch (e) {
      console.warn('[getPhone] code 方式失败：', e.errMsg || e.message);
    }
  }

  // 2) 回退到旧版 cloudID 方式
  if (!phone && event.cloudID) {
    try {
      const r = await cloud.getOpenData({ list: [event.cloudID] });
      if (r.list && r.list[0] && r.list[0].data) {
        // data 形如 { phoneNumber: "138...", purePhoneNumber: "...", countryCode: "86" }
        phone = (r.list[0].data.phoneNumber) || '';
      }
    } catch (e) {
      console.warn('[getPhone] cloudID 方式失败：', e.errMsg || e.message);
    }
  }

  if (!phone) {
    return fail(CODE.UPSTREAM_ERROR, '手机号解析失败');
  }

  // 3) 写入 users 集合（脱敏展示用 phone 字段，明文不入库以降低泄露面）
  const db = cloud.database();
  const masked = maskPhone(phone);
  try {
    await db.collection('users').where({ _openid: openid }).update({
      data: { phone: masked, hasPhone: true, updateTime: Date.now() },
    });
  } catch (e) {
    console.warn('[getPhone] 写入 users 失败：', e.errMsg || e.message);
  }

  return ok({ phone, hasPhone: true });
};

/** 手机号脱敏 138****8000 */
function maskPhone(p) {
  if (!p || p.length < 7) return p;
  return p.slice(0, 3) + '****' + p.slice(-4);
}
