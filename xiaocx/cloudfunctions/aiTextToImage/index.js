/**
 * aiTextToImage — 文生图
 *
 * 入参：
 *   {
 *     prompt: string,
 *     negative?: string,
 *     size?: '512x512'|'1024x1024'|'1024x1792',
 *     scene?: 'cover' | 'card' | 'illustration'  // 业务场景
 *   }
 *
 * 返回：{ fileID, cloudPath, scene, costMs, model }
 */

const cloud = require('wx-server-sdk');
const https = require('https');
const { OpenAI } = require('openai');
const { ok, fail, safe, requireFields, truncate, CODE } = require('./common/wx-utils');
const { requireOpenid, checkAiQuota } = require('./common/auth');
const { checkRateLimit } = require('./common/rate-limit');
const { hasSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const IMAGE_MODEL = 'Qwen/Qwen-Image';
const DEFAULT_NEGATIVE = '低质量、模糊、水印、扭曲';

function downloadToBuffer(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      if (res.statusCode !== 200) {
        return reject(new Error('下载图片失败 status=' + res.statusCode));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  requireFields(event, ['prompt']);

  const apiKey = process.env.MODELSCOPE_API_KEY || process.env.API_KEY;
  if (!apiKey) return fail(CODE.INTERNAL, 'API_KEY 未配置');

  // 1) 限流 + 配额（图片消耗更大）
  await checkRateLimit(openid, 'aiTextToImage', 10, 60);
  await checkAiQuota(openid, 5);

  // 2) 敏感词
  if (hasSensitive(event.prompt)) {
    return fail(CODE.SENSITIVE, '提示词含敏感信息');
  }

  const {
    prompt,
    size = '1024x1024',
    negative = DEFAULT_NEGATIVE,
    scene = 'cover'
  } = event;

  const client = new OpenAI({
    apiKey,
    baseURL: 'https://api-inference.modelscope.cn/v1',
    timeout: 120000
  });

  const fullPrompt = negative ? `${truncate(prompt, 1500)}。避免: ${negative}` : prompt;

  const t = logger.timer('aiTextToImage');
  try {
    const resp = await client.images.generate({
      model: IMAGE_MODEL,
      prompt: fullPrompt,
      size,
      n: 1
    });
    t.end('image');

    const imageUrl = resp.data?.[0]?.url;
    if (!imageUrl) {
      return fail(CODE.UPSTREAM_ERROR, '模型未返回图片');
    }

    // 下载 + 转存云存储（避免 30 天临时链接失效）
    const buf = await downloadToBuffer(imageUrl);
    const ext = /\.png(\?|$)/i.test(imageUrl) ? 'png' : 'jpg';
    const cloudPath = `ai-images/${openid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const upload = await cloud.uploadFile({ cloudPath, fileContent: buf });

    // usage 落库
    await cloud.database().collection('ai_usage').add({
      data: {
        _openid: openid,
        type: 'text_to_image',
        scene,
        fileID: upload.fileID,
        costMs: Date.now() - t._start,
        createdAt: Date.now()
      }
    }).catch(e => logger.error('aiTextToImage', 'usage write fail: ' + e.message));

    return ok({
      fileID: upload.fileID,
      cloudPath,
      scene,
      model: IMAGE_MODEL,
      costMs: Date.now() - t._start
    });
  } catch (e) {
    logger.error('aiTextToImage', e.message);
    if (/Authentication|401/.test(e.message)) return fail(CODE.INTERNAL, 'API Key 无效');
    if (/timeout|504/.test(e.message)) return fail(CODE.UPSTREAM_TIMEOUT, '生成超时');
    if (/quota|429/.test(e.message)) return fail(CODE.RATE_LIMIT, '生成配额不足');
    return fail(CODE.UPSTREAM_ERROR, '生成失败: ' + e.message);
  }
});
