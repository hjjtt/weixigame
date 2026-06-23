/**
 * uploadFile — 封装文件上传到云存储
 *
 * 入参（二选一）：
 *   - { filePath, cloudPath }  // 前端用 wx.cloud.uploadFile
 *   - { base64, cloudPath, mimeType }  // 服务端接收 base64
 *
 * 返回：{ fileID, cloudPath, size }
 *
 * 用途：解决"前端直传拿不到临时链接 / 跨页面上传"等场景
 *      以及把 AI 生成的图片统一存到 ai-images/ 目录
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, requireFields, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');
const { hasSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const ALLOWED_DIRS = ['notes', 'avatars', 'ai-images', 'summaries', 'cards', 'temp'];
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  requireFields(event, ['cloudPath']);

  const { base64, mimeType = 'image/jpeg' } = event;
  let cloudPath = String(event.cloudPath);

  // 1) 路径白名单（防止越权写到任意目录）
  const top = cloudPath.split('/')[0];
  if (!ALLOWED_DIRS.includes(top)) {
    return fail(CODE.FORBIDDEN, `不允许的目录: ${top}，允许：${ALLOWED_DIRS.join(', ')}`);
  }

  // 2) 强制加 openid 前缀（避免串扰）
  if (!cloudPath.includes(`/${openid}/`) && !cloudPath.startsWith(`${top}/${openid}`)) {
    cloudPath = `${top}/${openid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${getExt(cloudPath, mimeType)}`;
  }

  // 3) mime 白名单
  if (!ALLOWED_MIMES.includes(mimeType)) {
    return fail(CODE.PARAM_MISSING, `不支持的 mime: ${mimeType}`);
  }

  // 4) 准备 buffer
  let buffer;
  if (base64) {
    const b64 = String(base64).replace(/^data:[^;]+;base64,/, '');
    buffer = Buffer.from(b64, 'base64');
  } else if (event.fileContent) {
    // wx.cloud 上传会直接传 buffer（如果用 HTTP API）
    buffer = Buffer.from(event.fileContent);
  } else {
    return fail(CODE.PARAM_MISSING, 'base64 或 fileContent 必填');
  }

  // 5) 大小限制（云函数 body 限制 10MB）
  if (buffer.length > 10 * 1024 * 1024) {
    return fail(CODE.PARAM_MISSING, '文件大小超过 10MB');
  }

  // 6) 上传
  const t = logger.timer('uploadFile');
  const r = await cloud.uploadFile({ cloudPath, fileContent: buffer });
  t.end('upload');

  logger.info('uploadFile', `${cloudPath} ${buffer.length}B`, { openid });

  return ok({
    fileID: r.fileID,
    cloudPath,
    size: buffer.length,
    mimeType
  });
});

function getExt(path, mime) {
  if (path && path.includes('.')) return path.slice(path.lastIndexOf('.'));
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/gif') return '.gif';
  if (mime === 'application/pdf') return '.pdf';
  return '.jpg';
}
