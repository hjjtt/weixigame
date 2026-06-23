/**
 * sensitive.js — 敏感词过滤
 *
 * 两层防护：
 *  1. 输入侧：moderation API（云函数内调用，跨厂商一致）
 *  2. 输出侧：本地敏感词库（兜底，命中即替换为 ***）
 *
 * 本地词库按"精简高频"原则，避免首次加载过慢；
 * 完整词库（约 5 万条）建议后续从云存储按需加载。
 */

// 精简高频敏感词（演示用）
const SENSITIVE = [
  // 暴力
  '暴力', '杀人', '打架', '血腥', '恐怖袭击', '枪击',
  // 色情
  '色情', '黄图', '裸聊', '约炮', '一夜情',
  // 毒品
  '毒品', '冰毒', '海洛因', '大麻', 'K粉',
  // 赌博
  '赌博', '赌场', '百家乐', '澳门威尼斯', '博彩',
  // 诈骗
  '诈骗', '洗钱', '传销', '非法集资',
  // 政治敏感（示例）
  '法轮', '反动', '颠覆国家',
  // 辱骂
  '傻逼', '操你', '妈的', '滚蛋',
  // 不文明
  'tmd', 'nmd', 'sb', 'nc'
];

/**
 * 检测是否含敏感词
 * @param {string} text
 * @returns {boolean}
 */
function hasSensitive(text) {
  if (!text) return false;
  const s = String(text);
  return SENSITIVE.some(w => s.indexOf(w) !== -1);
}

/**
 * 命中敏感词列表
 */
function findSensitive(text) {
  if (!text) return [];
  const s = String(text);
  return SENSITIVE.filter(w => s.indexOf(w) !== -1);
}

/**
 * 文本脱敏（替换为 ***）
 * @param {string} text
 */
function maskOutput(text) {
  if (!text) return text;
  let s = String(text);
  for (const w of SENSITIVE) {
    s = s.split(w).join('***');
  }
  return s;
}

/**
 * 深度脱敏：递归处理 object/array
 * @param {any} obj
 */
function maskDeep(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return maskOutput(obj);
  if (Array.isArray(obj)) return obj.map(maskDeep);
  if (typeof obj === 'object') {
    const r = {};
    for (const k in obj) r[k] = maskDeep(obj[k]);
    return r;
  }
  return obj;
}

module.exports = {
  SENSITIVE,
  hasSensitive,
  findSensitive,
  maskOutput,
  maskDeep
};
