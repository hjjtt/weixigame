/**
 * adminStats — 运营后台聚合统计（任务书模块3-运营看板）
 *
 * 面向管理员的全平台聚合统计，与 getStats（单用户学习统计）不同：
 *   - 不按 openid 过滤，聚合全平台数据
 *   - 必须通过管理员权限校验
 *
 * 入参：
 *   {
 *     range?: '7d' | '30d' | '90d' | 'all'  // 默认 7d
 *   }
 *
 * 返回：
 *   {
 *     range,
 *     overview: { totalUsers, newUsers, todayActive, totalCards, totalNotes, totalAiCalls },
 *     aiUsage: { chat, image_understand, text_to_image, content_check, total },
 *     growth: [{ date, newUsers, aiCalls }],     // 按天增长曲线
 *     topSubjects: [{ code, name, count }]       // 热门学科
 *   }
 *
 * 数据源：users / ai_usage / cards / notes / subjects
 * 说明：当前云数据库无聚合管道权限时用多次 count + limit 查询拼装，
 *       数据量大时可后续升级为 db.collection().aggregate()
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid, isAdmin } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);

  // 权限校验：必须是管理员（任务书模块1-区分普通用户/管理员双角色）
  const admin = await isAdmin(openid);
  if (!admin) {
    return fail(CODE.FORBIDDEN, '无权限：仅管理员可访问运营看板');
  }

  const { range = '7d' } = event;
  const now = Date.now();
  let startTs = 0;
  let days = 7;
  if (range === '7d') { startTs = now - 7 * 86400000; days = 7; }
  else if (range === '30d') { startTs = now - 30 * 86400000; days = 30; }
  else if (range === '90d') { startTs = now - 90 * 86400000; days = 90; }
  // 'all' → startTs = 0，不按时间过滤

  const sinceDate = new Date(startTs);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // 1) 全平台总量（不受 range 影响）
  const [totalUsers, totalCards, totalNotes] = await Promise.all([
    safeCount('users'),
    safeCount('cards', { isDeleted: _.neq(true) }),
    safeCount('notes', { isDeleted: _.neq(true) }),
  ]);

  // 2) 区间内增量
  const [newUsers, todayActive, totalAiCalls] = await Promise.all([
    safeCount('users', { createTime: _.gte(sinceDate) }),
    safeCount('users', { updateTime: _.gte(todayStart) }),
    safeCount('ai_usage', { createdAt: _.gte(sinceDate) }),
  ]);

  // 3) AI 用量按类型拆分（区间内）
  const aiListRes = await db.collection('ai_usage')
    .where({ createdAt: _.gte(sinceDate) })
    .limit(1000)
    .get()
    .catch(() => ({ data: [] }));
  const aiList = aiListRes.data || [];
  const aiUsage = {
    chat: aiList.filter(x => x.type === 'chat').length,
    image_understand: aiList.filter(x => x.type === 'image_understand').length,
    text_to_image: aiList.filter(x => x.type === 'text_to_image').length,
    content_check: aiList.filter(x => x.type === 'content_check').length,
    total: aiList.length,
  };

  // 4) 增长曲线（按天聚合 newUsers + aiCalls）
  const daily = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const k = fmtDate(d);
    daily[k] = { date: k, newUsers: 0, aiCalls: 0 };
  }
  // 用 users.createTime 填 newUsers（粗略，云数据库无 date_histogram）
  const newUserListRes = await db.collection('users')
    .where({ createTime: _.gte(sinceDate) })
    .limit(1000)
    .get()
    .catch(() => ({ data: [] }));
  (newUserListRes.data || []).forEach(u => {
    if (!u.createTime) return;
    const k = fmtDate(new Date(u.createTime));
    if (daily[k]) daily[k].newUsers++;
  });
  aiList.forEach(a => {
    if (!a.createdAt) return;
    const k = fmtDate(new Date(a.createdAt));
    if (daily[k]) daily[k].aiCalls++;
  });
  const growth = Object.keys(daily).map(k => daily[k]);

  // 5) 热门学科（按 cards.subject 分组）
  const subjectsRes = await db.collection('subjects').where({ isEnabled: true }).limit(20).get().catch(() => ({ data: [] }));
  const topSubjects = [];
  for (const s of (subjectsRes.data || [])) {
    const c = await safeCount('cards', { subject: s.code, isDeleted: _.neq(true) });
    topSubjects.push({ code: s.code, name: s.name, count: c });
  }
  topSubjects.sort((a, b) => b.count - a.count);

  return ok({
    range,
    overview: {
      totalUsers,
      newUsers,
      todayActive,
      totalCards,
      totalNotes,
      totalAiCalls,
    },
    aiUsage,
    growth: growth.slice(-30), // 最多 30 天，避免前端渲染压力
    topSubjects: topSubjects.slice(0, 10),
    generatedAt: now,
  });
});

/** 安全 count：集合不存在或查询出错时返回 0，不阻断整体 */
async function safeCount(collName, where = {}) {
  try {
    const r = await db.collection(collName).where(where).count();
    return r.total || 0;
  } catch (e) {
    return 0;
  }
}

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
