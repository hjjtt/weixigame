/**
 * deleteRecord — 删除记录（软删为主，硬删需管理员）
 *
 * 入参：
 *   {
 *     type: 'note' | 'summary' | 'card' | 'wrong',
 *     _id: string,
 *     hard?: boolean   // 物理删除，仅管理员可用
 *   }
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

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  requireFields(event, ['type', '_id']);

  const { type, _id, hard = false } = event;

  if (!TYPE_TO_COLL[type]) {
    return fail(CODE.PARAM_MISSING, `不支持的 type: ${type}`);
  }

  const coll = TYPE_TO_COLL[type];

  // 1) 查归属
  const rec = await db.collection(coll).doc(_id).get();
  if (!rec.data) return fail(CODE.NOT_FOUND, '记录不存在');
  if (rec.data._openid !== openid && !(await isAdmin(openid, 2))) {
    return fail(CODE.FORBIDDEN, '无权操作该记录');
  }

  // 2) 硬删需超管
  if (hard && !(await isAdmin(openid, 1))) {
    return fail(CODE.FORBIDDEN, '物理删除需超管权限');
  }

  if (hard) {
    // 同时级联删除（笔记 -> 总结 -> 卡片）
    if (type === 'note') {
      // 找 summary
      const sumRes = await db.collection('summaries').where({ noteId: _id }).get();
      const sumIds = (sumRes.data || []).map(s => s._id);
      if (sumIds.length) {
        await db.collection('cards').where({ summaryId: db.command.in(sumIds) }).remove().catch(() => {});
        await db.collection('summaries').where({ _id: db.command.in(sumIds) }).remove().catch(() => {});
      }
    } else if (type === 'summary') {
      await db.collection('cards').where({ summaryId: _id }).remove().catch(() => {});
    }
    await db.collection(coll).doc(_id).remove();
    return ok({ _id, mode: 'hard' });
  }

  // 3) 软删
  const now = Date.now();
  await db.collection(coll).doc(_id).update({
    data: { isDeleted: true, deletedAt: now, updateTime: now }
  });

  return ok({ _id, mode: 'soft' });
});
