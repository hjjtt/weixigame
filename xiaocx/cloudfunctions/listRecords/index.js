/**
 * listRecords — 笔记列表查询（游标分页）
 *
 * 入参：
 *   {
 *     type?: 'note' | 'summary' | 'card' | 'wrong',  // 业务类型
 *     page?: number,           // 默认 1
 *     pageSize?: number,       // 默认 20，max 100
 *     subject?: string,
 *     status?: number,         // 笔记状态
 *     keyword?: string,
 *     ownerOpenid?: string,    // 管理员可指定用户
 *     lastId?: string          // 游标分页
 *   }
 *
 * 返回：{ list, total, page, pageSize, hasMore, lastId }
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

const SORTABLE = ['createTime', 'updateTime', 'nextReviewTime'];

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);

  const {
    type = 'note',
    page = 1,
    pageSize = 20,
    subject = '',
    status,
    keyword = '',
    ownerOpenid = '',
    lastId = '',
    sortBy = 'createTime',
    sortOrder = 'desc',
    includeDeleted = false
  } = event;

  if (!TYPE_TO_COLL[type]) {
    return fail(CODE.PARAM_MISSING, `不支持的 type: ${type}`);
  }
  const coll = TYPE_TO_COLL[type];
  const safePageSize = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const finalSort = SORTABLE.includes(sortBy) ? sortBy : 'createTime';
  const finalOrder = sortOrder === 'asc' ? 'asc' : 'desc';

  // 权限：默认仅查自己，管理员可指定
  let targetOpenid = openid;
  if (ownerOpenid && ownerOpenid !== openid) {
    if (!(await isAdmin(openid, 2))) {
      return fail(CODE.FORBIDDEN, '需要运营以上权限');
    }
    targetOpenid = ownerOpenid;
  }

  // 构造 where
  const where = { _openid: targetOpenid };
  if (subject) where.subject = subject;
  if (status !== undefined && status !== null) where.status = status;
  if (!includeDeleted && type === 'note') where.isDeleted = _.neq(true);

  // 关键字模糊（仅对文本字段）
  if (keyword && (type === 'note' || type === 'summary' || type === 'card')) {
    const reg = db.RegExp({ regexp: keyword, options: 'i' });
    const fields = type === 'note' ? ['title', 'ocrText', 'tags'] :
                   type === 'summary' ? ['coreIdea', 'keyPoints'] :
                   ['front', 'back', 'tags'];
    where['$or'] = fields.map(f => ({ [f]: reg }));
  }

  // 游标分页（性能优于 skip）
  if (lastId) {
    where._id = finalOrder === 'desc' ? _.lt(lastId) : _.gt(lastId);
  }

  // count
  const countRes = await db.collection(coll).where(where).count();

  // list
  let q = db.collection(coll).where(where);
  if (type === 'card') q = q.field({ front: true, back: true, hint: true, cardType: true, summaryId: true, nextReviewTime: true, interval: true, easeFactor: true, tags: true, isStarred: true, isDeleted: true, createTime: true });

  const listRes = await q
    .orderBy(finalSort, finalOrder)
    .skip(lastId ? 0 : (safePage - 1) * safePageSize)
    .limit(safePageSize)
    .get();

  const list = listRes.data || [];
  const newLastId = list.length ? list[list.length - 1]._id : '';
  const total = countRes.total || 0;

  return ok({
    list,
    total,
    page: safePage,
    pageSize: safePageSize,
    hasMore: lastId ? list.length === safePageSize : safePage * safePageSize < total,
    lastId: newLastId
  });
});
