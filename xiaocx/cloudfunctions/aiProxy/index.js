/**
 * aiProxy — 统一 AI 代理入口（保留向后兼容）
 *
 * 行为：
 *   - action=chat       -> 转发到 aiChat 业务（流式；此处用同步模式）
 *   - action=understandImage -> 转发到 aiImageUnderstand
 *   - action=textToImage     -> 转发到 aiTextToImage
 *   - action=checkContent    -> 本地敏感词 + 微信 security API
 *
 * 推荐直接调用专项函数（aiChat/aiImageUnderstand/aiTextToImage/contentCheck），
 * 本函数主要用于旧版本兼容。
 */

const cloud = require('wx-server-sdk');
const { OpenAI } = require('openai');
const { ok, fail, safe, requireFields, truncate, CODE } = require('./common/wx-utils');
const { requireOpenid, checkAiQuota } = require('./common/auth');
const { checkRateLimit } = require('./common/rate-limit');
const { maskOutput, hasSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const COLLECTION_LOG = 'ai_call_logs';
const COLLECTION_STATS = 'ai_usage_stats';

const MODELSCOPE_ENDPOINT = 'https://api-inference.modelscope.cn/v1';
const VISION_MODEL = 'Qwen/Qwen3-VL-8B-Instruct';
const TEXT_MODEL = 'Qwen/Qwen3-VL-8B-Instruct';
const IMAGE_MODEL = 'Qwen/Qwen-Image';

const SENSITIVE_WORDS = ['赌博', '色情', '毒品', '暴力', '恐怖', '诈骗', '传销'];

function getClient() {
  const apiKey = process.env.API_KEY || process.env.MODELSCOPE_API_KEY;
  if (!apiKey) {
    const e = new Error('API_KEY 环境变量未配置');
    e.code = CODE.INTERNAL;
    throw e;
  }
  return new OpenAI({
    apiKey,
    baseURL: MODELSCOPE_ENDPOINT,
    timeout: 60000
  });
}

async function writeLog(log) {
  try {
    await cloud.database().collection(COLLECTION_LOG).add({
      data: { ...log, createdAt: Date.now() }
    });
  } catch (e) {
    logger.warn('aiProxy', 'write log fail: ' + e.message);
  }
}

async function updateStats(openid, tokens) {
  try {
    const db = cloud.database();
    const _ = db.command;
    await db.collection(COLLECTION_STATS).where({ _openid: openid }).update({
      data: { totalCalls: _.inc(1), totalTokens: _.inc(tokens || 0), updatedAt: Date.now() }
    });
  } catch (e) {
    try {
      await cloud.database().collection(COLLECTION_STATS).add({
        data: { _openid: openid, totalCalls: 1, totalTokens: tokens || 0, createdAt: Date.now(), updatedAt: Date.now() }
      });
    } catch (e2) { /* swallow */ }
  }
}

async function chat(params, openid) {
  const { messages, temperature = 0.7, maxTokens = 2048, model = TEXT_MODEL } = params;
  if (!Array.isArray(messages) || messages.length === 0) {
    return fail(CODE.PARAM_MISSING, 'messages 必填');
  }
  await checkRateLimit(openid, 'aiProxy.chat', 30, 60);
  await checkAiQuota(openid, 1);
  const client = getClient();
  const start = Date.now();
  try {
    // 推理模型必须用 stream，否则非流式返回 choices:null
    const stream = await client.chat.completions.create({
      model, messages, temperature, max_tokens: maxTokens, stream: true
    });
    let rawContent = '';
    let reasoning = '';
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta || {};
      if (delta.content) rawContent += delta.content;
      if (delta.reasoning_content) reasoning += delta.reasoning_content;
    }
    if (!rawContent && reasoning) rawContent = reasoning;
    const content = maskOutput(rawContent);
    const usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
    await updateStats(openid, usage.total_tokens);
    await writeLog({
      _openid: openid, action: 'chat', model,
      promptTokens: usage.prompt_tokens, completionTokens: usage.completion_tokens,
      totalTokens: usage.total_tokens, costMs: Date.now() - start
    });
    return ok({ content, usage, model });
  } catch (err) {
    logger.error('aiProxy.chat', err.message);
    await writeLog({ _openid: openid, action: 'chat', model, error: err.message, costMs: Date.now() - start });
    return fail(CODE.UPSTREAM_ERROR, err.message);
  }
}

async function understandImage(params, openid) {
  const { imageUrl, imageBase64, prompt = '请详细描述这张图片的内容', model = VISION_MODEL } = params;
  if (!imageUrl && !imageBase64) {
    return fail(CODE.PARAM_MISSING, 'imageUrl 或 imageBase64 必填');
  }
  await checkRateLimit(openid, 'aiProxy.understand', 20, 60);
  await checkAiQuota(openid, 1);

  let imageContent;
  if (imageBase64) {
    const b64 = imageBase64.startsWith('data:') ? imageBase64.split(',')[1] : imageBase64;
    imageContent = { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } };
  } else {
    imageContent = { type: 'image_url', image_url: { url: imageUrl } };
  }

  const client = getClient();
  const start = Date.now();
  try {
    const resp = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: [{ type: 'text', text: truncate(prompt, 2000) }, imageContent] }],
      max_tokens: 2048
    });
    const content = maskOutput(resp.choices?.[0]?.message?.content || '');
    const usage = resp.usage || { total_tokens: 0 };
    await updateStats(openid, usage.total_tokens);
    await writeLog({
      _openid: openid, action: 'understandImage', model,
      totalTokens: usage.total_tokens, costMs: Date.now() - start
    });
    return ok({ content, usage, model });
  } catch (err) {
    logger.error('aiProxy.understand', err.message);
    await writeLog({ _openid: openid, action: 'understandImage', model, error: err.message, costMs: Date.now() - start });
    return fail(CODE.UPSTREAM_ERROR, err.message);
  }
}

async function textToImage(params, openid) {
  const { prompt, size = '1024x1024', n = 1 } = params;
  if (!prompt) return fail(CODE.PARAM_MISSING, 'prompt 必填');
  if (hasSensitive(prompt)) return fail(CODE.SENSITIVE, 'prompt 含敏感信息');
  await checkRateLimit(openid, 'aiProxy.text2img', 10, 60);
  await checkAiQuota(openid, 5);

  const client = getClient();
  const start = Date.now();
  try {
    const resp = await client.images.generate({ model: IMAGE_MODEL, prompt, size, n });
    const imageUrl = resp.data?.[0]?.url || '';
    await writeLog({ _openid: openid, action: 'textToImage', model: IMAGE_MODEL, prompt, costMs: Date.now() - start });
    return ok({ imageUrl, model: IMAGE_MODEL });
  } catch (err) {
    logger.error('aiProxy.text2img', err.message);
    await writeLog({ _openid: openid, action: 'textToImage', model: IMAGE_MODEL, error: err.message, costMs: Date.now() - start });
    return fail(CODE.UPSTREAM_ERROR, err.message);
  }
}

async function checkContent(params, openid) {
  const { text, useWxSecCheck = true } = params;
  if (typeof text !== 'string' || !text) {
    return fail(CODE.PARAM_MISSING, 'text 必填');
  }
  await checkRateLimit(openid, 'aiProxy.check', 100, 60);
  const hitWords = SENSITIVE_WORDS.filter(w => text.includes(w));
  let wxResult = { suggest: 'pass', label: 100 };
  if (useWxSecCheck) {
    try {
      wxResult = await cloud.openapi.security.msgSecCheck({ content: text });
    } catch (e) {
      logger.warn('aiProxy.check', 'wx sec fail: ' + e.message);
    }
  }
  let level = 'safe';
  if (hitWords.length > 0) level = 'warn';
  if (wxResult?.errcode === 87014 || (wxResult?.result && wxResult.result.suggest === 'risky')) {
    level = 'block';
  }
  await writeLog({ _openid: openid, action: 'checkContent', level, hitWords, costMs: 0 });
  return ok({ level, hitWords, wxResult, shouldBlock: level === 'block' });
}

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  const { action, ...rest } = event || {};
  if (!action) return fail(CODE.PARAM_MISSING, 'action 必填');

  switch (action) {
    case 'chat':           return await chat(rest, openid);
    case 'understandImage':return await understandImage(rest, openid);
    case 'textToImage':    return await textToImage(rest, openid);
    case 'checkContent':   return await checkContent(rest, openid);
    default: return fail(CODE.PARAM_MISSING, `未知 action: ${action}`);
  }
});
