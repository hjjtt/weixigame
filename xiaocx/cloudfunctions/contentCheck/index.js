/**
 * contentCheck — 内容安全检测
 *
 * 入参：
 *   {
 *     text?: string,
 *     imageUrl?: string,         // 云存储 fileID 或 https URL
 *     useLocal?: boolean,        // 是否使用本地敏感词（默认 true）
 *     useWxApi?: boolean,        // 是否使用微信 security API（默认 true）
 *     mediaType?: 1|2            // 微信图片检测类型：1音频 2图片
 *   }
 *
 * 返回：{ level, levelName, shouldBlock, shouldReview, localHits, wxResult }
 *
 * 等级：0=safe  1=review  2=warn  3=block
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, requireFields, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');
const { checkRateLimit } = require('./common/rate-limit');
const { findSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const DB_CONFIG = 'sensitive_words_config';

// 默认敏感词（与 common/sensitive.js 互补，本函数使用本地词库独立维护）
const DEFAULT_LEVEL1 = ['赌博', '色情', '毒品', '暴力恐怖', '枪支弹药', '管制刀具'];
const DEFAULT_LEVEL2 = ['诈骗', '传销', '邪教', '谣言', '辱骂', '歧视', '违规药物'];
const DEFAULT_LEVEL3 = ['广告法绝对化', '未授权商标', '违规医疗', '违规金融'];

async function loadWords() {
  const dict = { level1: DEFAULT_LEVEL1, level2: DEFAULT_LEVEL2, level3: DEFAULT_LEVEL3 };
  try {
    const r = await cloud.database().collection(DB_CONFIG).limit(1).get();
    if (r.data && r.data[0]) {
      return { ...dict, ...r.data[0] };
    }
  } catch (e) {
    logger.warn('contentCheck', 'load words fail: ' + e.message);
  }
  return dict;
}

function scanLocal(text, dict) {
  const hits = [];
  for (const lvl of ['level1', 'level2', 'level3']) {
    const list = dict[lvl] || [];
    for (const w of list) {
      if (text.includes(w)) hits.push({ word: w, level: lvl });
    }
  }
  return hits;
}

function calcLevel(localHits, wxResult) {
  let level = 0;
  for (const h of localHits) {
    if (h.level === 'level1') level = Math.max(level, 3);
    else if (h.level === 'level2') level = Math.max(level, 2);
    else if (h.level === 'level3') level = Math.max(level, 1);
  }
  if (wxResult?.errcode === 87014) level = Math.max(level, 3);
  else if (wxResult?.result?.suggest === 'risky') level = Math.max(level, 2);
  else if (wxResult?.result?.suggest === 'review') level = Math.max(level, 1);
  return level;
}

function levelText(level) {
  return ['safe', 'review', 'warn', 'block'][level] || 'safe';
}

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  const { text, imageUrl, useLocal = true, useWxApi = true, mediaType = 2 } = event || {};

  if (text == null && !imageUrl) {
    return fail(CODE.PARAM_MISSING, 'text 或 imageUrl 必填');
  }

  // 限流（高频调用）
  await checkRateLimit(openid, 'contentCheck', 100, 60);

  // 1) 本地词库
  const dict = await loadWords();
  const localHits = useLocal && text ? scanLocal(String(text), dict) : [];
  // 额外使用 common 词库做二次扫描（合并去重）
  if (useLocal && text) {
    const extra = findSensitive(String(text));
    for (const w of extra) {
      if (!localHits.find(h => h.word === w)) localHits.push({ word: w, level: 'level2' });
    }
  }

  // 2) 微信 security API
  let wxResult = null;
  if (useWxApi) {
    try {
      if (text != null) {
        wxResult = await cloud.openapi.security.msgSecCheck({ content: String(text) });
      } else if (imageUrl) {
        wxResult = await cloud.openapi.security.imgSecCheck({ mediaUrl: imageUrl, mediaType });
      }
    } catch (e) {
      logger.warn('contentCheck', 'wx api fail: ' + e.message);
      wxResult = { errcode: -1, errmsg: e.message };
    }
  }

  const level = calcLevel(localHits, wxResult);

  return ok({
    level,
    levelName: levelText(level),
    shouldBlock: level >= 3,
    shouldReview: level === 2,
    localHits,
    wxResult
  });
});
