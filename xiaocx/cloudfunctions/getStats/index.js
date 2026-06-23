/**
 * getStats — 学习统计
 *
 * 入参：
 *   {
 *     range?: '7d' | '30d' | '90d',   // 默认 7d
 *     type?: 'note' | 'card' | 'all'  // 默认 all
 *   }
 *
 * 返回：
 *   {
 *     range, days,
 *     totals: { notes, summaries, cards, cards_due, cards_new, ... },
 *     study: { totalMinutes, totalSessions, avgMinutesPerDay },
 *     review: { totalReviews, correctRate, dueToday },
 *     aiUsage: { chat, image_understand, text_to_image, total },
 *     streak,
 *     trend: [{ date, minutes }]
 *   }
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);

  const { range = '7d' } = event;

  // 时间区间
  const now = new Date();
  let days = 7;
  let startTs = now.getTime() - 7 * 86400000;
  if (range === '30d') { days = 30; startTs = now.getTime() - 30 * 86400000; }
  else if (range === '90d') { days = 90; startTs = now.getTime() - 90 * 86400000; }

  // 1) 笔记 / 总结 / 卡片总数
  const [noteTotal, summaryTotal, cardTotal, cardDue] = await Promise.all([
    db.collection('notes').where({ _openid: openid, isDeleted: _.neq(true) }).count(),
    db.collection('summaries').where({ _openid: openid }).count(),
    db.collection('cards').where({ _openid: openid, isDeleted: _.neq(true) }).count(),
    db.collection('cards').where({ _openid: openid, isDeleted: _.neq(true), nextReviewTime: _.lte(now) }).count()
  ]);

  // 2) 复习统计（区间内）
  const reviewRes = await db.collection('review_logs')
    .where({ _openid: openid, reviewTime: _.gte(startTs) })
    .limit(1000)
    .get();
  const reviews = reviewRes.data || [];
  const totalReviews = reviews.length;
  const correctCount = reviews.filter(r => (r.rating || 0) >= 2).length;
  const correctRate = totalReviews ? Math.round((correctCount / totalReviews) * 100) : 0;

  // 3) AI 用量（区间内）
  const aiRes = await db.collection('ai_usage')
    .where({ _openid: openid, createdAt: _.gte(startTs) })
    .limit(1000)
    .get();
  const aiList = aiRes.data || [];
  const aiUsage = {
    chat: aiList.filter(x => x.type === 'chat').length,
    image_understand: aiList.filter(x => x.type === 'image_understand').length,
    text_to_image: aiList.filter(x => x.type === 'text_to_image').length,
    total: aiList.length
  };

  // 4) 学习时长（区间内）—— 暂用 conversations 或 ai_usage 作近似
  // 注：项目暂未设 study_records 集合，这里返回 0，前端可按 review_logs 渲染
  const totalMinutes = 0; // 占位
  const totalSessions = reviews.length;

  // 5) 趋势（按天聚合）
  const daily = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    daily[k] = { minutes: 0, reviews: 0 };
  }
  reviews.forEach(r => {
    const d = new Date(r.reviewTime);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (daily[k]) daily[k].reviews++;
  });
  const trend = Object.keys(daily).map(k => ({ date: k, ...daily[k] }));

  // 6) 连续打卡（按复习日）
  const streak = computeStreak(reviews);

  return ok({
    range,
    days,
    totals: {
      notes: noteTotal.total,
      summaries: summaryTotal.total,
      cards: cardTotal.total,
      cards_due: cardDue.total
    },
    study: {
      totalMinutes,
      totalSessions,
      avgMinutesPerDay: Math.round(totalMinutes / days)
    },
    review: {
      totalReviews,
      correctRate,
      dueToday: cardDue.total
    },
    aiUsage,
    streak,
    trend
  });
});

function computeStreak(records) {
  if (!records.length) return 0;
  const daySet = new Set(records.map(r => {
    const d = new Date(r.reviewTime);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }));
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today.getTime() - i * 86400000);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (daySet.has(k)) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}
