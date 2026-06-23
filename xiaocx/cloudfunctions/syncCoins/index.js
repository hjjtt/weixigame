/**
 * syncCoins — 学习金币系统
 *
 * 入参：
 *   {
 *     action: 'get' | 'earn' | 'spend',
 *     methodId?: string   // earn/spend 时的操作 ID
 *   }
 *
 * 返回：{ balance, records, todayEarned }
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const REWARDS = {
  signin:  { amount: 5,  title: '每日签到' },
  review:  { amount: 10, title: '完成复习' },
  invite:  { amount: 50, title: '邀请好友' },
  cards:   { amount: 3,  title: '制作卡片' },
  perfect: { amount: 20, title: '完美复习' }
};

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  const { action = 'get', methodId } = event;

  const userRes = await db.collection('users').where({ _openid: openid }).limit(1).get();
  if (!userRes.data || !userRes.data.length) {
    return fail(CODE.NOT_FOUND, '用户不存在');
  }
  const user = userRes.data[0];
  const balance = user.coinsBalance || 0;

  if (action === 'get') {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayRes = await db.collection('coin_logs')
      .where({
        _openid: openid,
        type: 'earn',
        date: todayStr
      })
      .limit(100)
      .get();

    const todayEarned = (todayRes.data || []).map(l => l.methodId);

    const recordsRes = await db.collection('coin_logs')
      .where({ _openid: openid })
      .orderBy('createTime', 'desc')
      .limit(20)
      .get();

    return ok({
      balance,
      todayEarned,
      records: (recordsRes.data || []).map(r => ({
        id: r._id,
        title: r.title,
        cost: r.type === 'earn' ? r.amount : -r.amount,
        time: r.createTime
      }))
    });
  }

  if (action === 'earn') {
    if (!methodId || !REWARDS[methodId]) {
      return fail(CODE.PARAM_MISSING, '无效的领取方式');
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const existRes = await db.collection('coin_logs')
      .where({ _openid: openid, methodId, date: todayStr, type: 'earn' })
      .limit(1)
      .get();

    if (existRes.data && existRes.data.length) {
      return fail(CODE.CONFLICT, '今日已领取过该奖励');
    }

    const reward = REWARDS[methodId];
    const newBalance = balance + reward.amount;

    await db.collection('users').doc(user._id).update({
      data: { coinsBalance: newBalance, updateTime: Date.now() }
    });

    await db.collection('coin_logs').add({
      data: {
        _openid: openid,
        type: 'earn',
        methodId,
        amount: reward.amount,
        title: reward.title,
        date: todayStr,
        createTime: Date.now()
      }
    });

    return ok({ balance: newBalance, earned: reward.amount });
  }

  if (action === 'spend') {
    const amount = Math.abs(event.amount || 0);
    if (!amount || amount > balance) {
      return fail(CODE.PARAM_MISSING, '余额不足');
    }

    const newBalance = balance - amount;
    await db.collection('users').doc(user._id).update({
      data: { coinsBalance: newBalance, updateTime: Date.now() }
    });

    await db.collection('coin_logs').add({
      data: {
        _openid: openid,
        type: 'spend',
        amount,
        title: event.title || '兑换',
        date: new Date().toISOString().slice(0, 10),
        createTime: Date.now()
      }
    });

    return ok({ balance: newBalance });
  }

  return fail(CODE.PARAM_MISSING, '不支持的 action: ' + action);
});
