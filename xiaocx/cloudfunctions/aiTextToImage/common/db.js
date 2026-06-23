/**
 * db.js — 数据库封装
 *
 * 统一封装：
 *  - 集合快捷引用
 *  - 分页查询
 *  - 通用 CRUD
 *  - 复合索引提示
 */

const cloud = require('wx-server-sdk');

// 集合清单（与 04-数据库设计 一致）
// ⚠️ 微信云开发禁止以 _ 开头的集合名，使用：admins / configs / audit_logs / stats_daily
const COLLECTIONS = [
  'users', 'notes', 'summaries', 'cards', 'review_logs',
  'conversations', 'favorites', 'subjects', 'feedback', 'share_logs',
  'admins', 'configs', 'audit_logs', 'stats_daily', 'ai_usage'
];

let _db = null;
let _cols = {};

/**
 * 初始化 db（确保 cloud.init 已调用）
 */
function init() {
  if (_db) return _db;
  if (!cloud.init) throw new Error('wx-server-sdk not loaded');
  // 调用方需先 cloud.init，本模块不重复 init
  _db = cloud.database();
  const _ = _db.command;
  for (const name of COLLECTIONS) {
    _cols[name] = _db.collection(name);
  }
  return _db;
}

function db() {
  if (!_db) init();
  return _db;
}

function col(name) {
  if (!_db) init();
  if (!_cols[name]) _cols[name] = _db.collection(name);
  return _cols[name];
}

function cmd() {
  return db().command;
}

/**
 * 分页查询
 * @param {string} collName 集合名
 * @param {object} where where 条件
 * @param {object} options { orderBy, order, limit, offset, field }
 */
async function paginate(collName, where = {}, options = {}) {
  const { orderBy = 'createTime', order = 'desc', limit = 20, offset = 0, field } = options;
  let q = col(collName).where(where);
  if (field) q = q.field(field);
  q = q.orderBy(orderBy, order).skip(offset).limit(limit);
  const r = await q.get();
  return { list: r.data, total: -1 }; // total 需 count，可选
}

/**
 * 通用计数
 */
async function count(collName, where = {}) {
  const r = await col(collName).where(where).count();
  return r.total;
}

/**
 * 按 _id 查一条
 */
async function findById(collName, id) {
  const r = await col(collName).doc(id).get();
  return r.data;
}

/**
 * 软删（设置 isDeleted）
 */
async function softDelete(collName, openid, id) {
  const r = await col(collName).where({ _id: id, _openid: openid }).update({
    data: { isDeleted: true, deleteTime: Date.now() }
  });
  return r.stats && r.stats.updated > 0;
}

module.exports = {
  COLLECTIONS,
  init,
  db,
  col,
  cmd,
  paginate,
  count,
  findById,
  softDelete
};
