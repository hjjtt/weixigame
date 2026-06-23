/**
 * updateRecord — 更新记录（仅本人/管理员）
 *
 * 入参：
 *   {
 *     type: 'note' | 'summary' | 'card' | 'wrong',
 *     _id: string,
 *     data: { ...可更新字段 }
 *   }
 *
 * 不可更新：_openid / _id / createTime / openid
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, requireFields, CODE } = require('./common/wx-utils');
const { requireOpenid, isAdmin } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const TYPE_TO_COLL = {
  note: 'notes',
  summary: 'summaries',
  card: 'cards',
  wrong: 'wrong_books'
};

const PROTECTED_FIELDS = ['_openid', '_id', 'openid', 'createTime', 'createdAt'];

// 每种类型允许的字段白名单
const ALLOWED_FIELDS = {
  note: ['title', 'subject', 'grade', 'tags', 'ocrText', 'images', 'thumbnail', 'status', 'isPublic', 'summaryId', 'isDeleted'],
  summary: ['coreIdea', 'keyPoints', 'mindMap', 'formulas', 'examples', 'cardType', 'rating', 'isRewritten'],
  card: ['front', 'back', 'hint', 'tags', 'difficulty', 'cardType', 'isStarred', 'isDeleted', 'nextReviewTime'],
  wrong: ['question', 'answer', 'analysis', 'subject', 'tags', 'mastery', 'difficulty']
};

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  requireFields(event, ['type', '_id', 'data']);

  const { type, _id, data } = event;

  if (!TYPE_TO_COLL[type]) {
    return fail(CODE.PARAM_MISSING, `不支持的 type: ${type}`);
  }
  if (typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length === 0) {
    return fail(CODE.PARAM_MISSING, 'data 必须是非空对象');
  }

  const coll = TYPE_TO_COLL[type];
  const allowed = ALLOWED_FIELDS[type] || [];

  // 1) 查记录 + 权限
  const rec = await db.collection(coll).doc(_id).get();
  if (!rec.data) return fail(CODE.NOT_FOUND, '记录不存在');
  if (rec.data._openid !== openid && !(await isAdmin(openid, 2))) {
    return fail(CODE.FORBIDDEN, '无权操作该记录');
  }

  // 2) 过滤字段
  const updateData = { updateTime: Date.now() };
  for (const k of allowed) {
    if (data[k] !== undefined) updateData[k] = data[k];
  }
  if (Object.keys(updateData).length === 1) {
    return fail(CODE.PARAM_MISSING, '没有可更新字段');
  }

  // 3) 写入
  const res = await db.collection(coll).doc(_id).update({ data: updateData });
  if (!res.stats || res.stats.updated === 0) {
    return fail(CODE.INTERNAL, '更新失败');
  }

  return ok({ _id, updated: res.stats.updated, ...updateData });
});
