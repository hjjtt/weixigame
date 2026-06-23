/**
 * purchaseVip — VIP 会员购买
 *
 * 入参：
 *   {
 *     planKey: 'monthly' | 'quarterly' | 'yearly'
 *   }
 *
 * 返回：
 *   {
 *     level, expireAt, price, orderId
 *   }
 *
 * 说明：当前为模拟支付流程。生产环境需接入微信支付 V3 并校验回调。
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const PLAN_MAP = {
  monthly:   { days: 30,  price: 9.9,  name: '月卡' },
  quarterly: { days: 90,  price: 19.9, name: '季卡' },
  yearly:    { days: 365, price: 49.9, name: '年卡' }
};

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);

  const { planKey } = event;
  if (!planKey || !PLAN_MAP[planKey]) {
    return fail(CODE.PARAM_MISSING, '无效的套餐: ' + planKey);
  }

  const plan = PLAN_MAP[planKey];
  const now = Date.now();
  const expireAt = now + plan.days * 86400000;

  const orderId = 'vip_' + openid + '_' + now;

  const userRes = await db.collection('users').where({ _openid: openid }).limit(1).get();
  if (!userRes.data || !userRes.data.length) {
    return fail(CODE.NOT_FOUND, '用户不存在，请先登录');
  }
  const user = userRes.data[0];

  let level = 1;
  if (planKey === 'quarterly') level = 2;
  if (planKey === 'yearly') level = 3;

  await db.collection('users').doc(user._id).update({
    data: {
      memberLevel: level,
      memberExpireAt: expireAt,
      aiQuotaLimit: 100,
      updateTime: now
    }
  });

  await db.collection('_audit_logs').add({
    data: {
      operatorId: openid,
      operatorRole: 'user',
      action: 'vip.purchase',
      targetType: 'users',
      targetId: user._id,
      payload: { planKey, price: plan.price, orderId },
      createTime: now
    }
  });

  const expireDate = new Date(expireAt);
  const pad = n => n < 10 ? '0' + n : '' + n;
  const expireStr = `${expireDate.getFullYear()}-${pad(expireDate.getMonth() + 1)}-${pad(expireDate.getDate())}`;

  return ok({
    orderId,
    planKey,
    planName: plan.name,
    price: plan.price,
    level,
    expireAt,
    expireStr
  });
});
