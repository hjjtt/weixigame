/**
 * addRecord — 新增笔记记录
 *
 * 入参：
 *   {
 *     title?: string,
 *     subject: string,           // 学科 code（必需）
 *     grade?: string,
 *     sourceType?: number,       // 1拍照/2手写板书/3截图/4导入
 *     images?: string[],         // 云存储 fileID 列表（1-9）
 *     ocrText?: string,
 *     tags?: string[],
 *     isPublic?: boolean
 *   }
 *
 * 返回：{ _id, ...record }
 *
 * 数据库：notes 集合
 * 权限：仅写自己 _openid 的记录
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, requireFields, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');
const { hasSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  requireFields(event, ['subject']);

  const {
    title = '未命名笔记',
    subject,
    grade = '',
    sourceType = 1,
    images = [],
    ocrText = '',
    tags = [],
    isPublic = false
  } = event;

  // 1) 基础校验
  if (!Array.isArray(images) || images.length > 9) {
    return fail(CODE.PARAM_MISSING, 'images 必须是数组且 ≤ 9 张');
  }
  if (typeof title !== 'string' || title.length > 50) {
    return fail(CODE.PARAM_MISSING, 'title ≤ 50 字');
  }
  if (hasSensitive(title) || hasSensitive(ocrText)) {
    return fail(CODE.SENSITIVE, '内容含敏感信息');
  }

  const now = Date.now();
  const record = {
    _openid: openid,
    title,
    subject,
    grade,
    sourceType,
    images,
    thumbnail: images[0] || '',
    ocrText,
    handwriting: null,
    rawMeta: {},
    tags: Array.isArray(tags) ? tags.slice(0, 10) : [],
    status: 1,             // 1处理中
    summaryId: null,
    isPublic: !!isPublic,
    viewCount: 0,
    createTime: now,
    updateTime: now
  };

  const r = await db.collection('notes').add({ data: record });
  logger.info('addRecord', `note added ${r._id}`, { subject });

  return ok({ _id: r._id, ...record });
});
