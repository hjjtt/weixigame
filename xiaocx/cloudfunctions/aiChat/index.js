/**
 * aiChat — AI 对话 + 会话持久化（OpenAI 兼容协议）
 *
 * 入参：
 *   {
 *     conversationId?: string,   // 续接会话；空则新建
 *     message: string,           // 用户本轮消息
 *     systemPrompt?: string,     // 系统提示
 *     model?: string             // 默认 Qwen/Qwen3-VL-8B-Instruct
 *   }
 *
 * 返回：{ conversationId, content, costMs }
 *
 * 说明：使用 OpenAI SDK 同步调用 ModelScope（小程序端无法消费 SSE 流）。
 *       客户端拿到完整 content 后自行逐字渲染（见 utils/ai-client.js streamChat）。
 */

const cloud = require('wx-server-sdk');
const { OpenAI } = require('openai');
const { ok, fail, safe, requireFields, truncate, CODE } = require('./common/wx-utils');
const { requireOpenid, checkAiQuota } = require('./common/auth');
const { checkRateLimit } = require('./common/rate-limit');
const { maskOutput, hasSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const DB_CONVERSATIONS = 'conversations';
const DB_MESSAGES = 'messages';
const MODEL_DEFAULT = 'Qwen/Qwen3-VL-8B-Instruct';

function getClient(apiKey) {
  return new OpenAI({
    apiKey,
    baseURL: 'https://api-inference.modelscope.cn/v1',
    timeout: 60000
  });
}

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  requireFields(event, ['message']);

  const apiKey = process.env.MODELSCOPE_API_KEY || process.env.API_KEY;
  if (!apiKey) return fail(CODE.INTERNAL, 'API_KEY 未配置');

  // 1) 限流 + 配额
  await checkRateLimit(openid, 'aiChat', 30, 60);
  await checkAiQuota(openid, 1);

  // 2) 输入敏感词
  if (hasSensitive(event.message)) {
    return fail(CODE.SENSITIVE, '内容包含敏感信息');
  }

  const { conversationId, systemPrompt, model = MODEL_DEFAULT } = event;
  const db = cloud.database();
  const _ = db.command;
  const now = Date.now();
  let convId = conversationId;

  // 3) 创建/获取会话
  if (!convId) {
    const title = String(event.message).slice(0, 30);
    const r = await db.collection(DB_CONVERSATIONS).add({
      data: {
        _openid: openid,
        title,
        createdAt: now,
        updatedAt: now,
        messageCount: 0
      }
    });
    convId = r._id;
  }

  // 4) 写入用户消息
  await db.collection(DB_MESSAGES).add({
    data: {
      _openid: openid,
      conversationId: convId,
      role: 'user',
      content: event.message,
      createdAt: now
    }
  });

  // 5) 拉历史消息
  const historyRes = await db.collection(DB_MESSAGES)
    .where({ conversationId: convId, _openid: openid })
    .orderBy('createdAt', 'asc')
    .limit(20)
    .get();

  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  for (const m of historyRes.data) {
    messages.push({ role: m.role, content: m.content });
  }

  // 6) 流式调用 ModelScope（推理模型必须用 stream，否则 choices 返回空）
  //    同时累积 content 和 reasoning_content（Qwen3/MiniMax-M3 等推理模型回答可能在任一字段）
  const t = logger.timer('aiChat');
  let aiContent = '';
  let reasoningContent = '';
  try {
    const client = getClient(apiKey);
    const stream = await client.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 2048,
      stream: true   // ⚠️ 推理模型必须 stream:true，否则非流式返回 choices:null
    });
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta || {};
      if (delta.content) aiContent += delta.content;
      if (delta.reasoning_content) reasoningContent += delta.reasoning_content;
    }
    // 推理模型兜底：若 content 为空但 reasoning_content 有值，用 reasoning_content 作为回答
    if (!aiContent && reasoningContent) {
      aiContent = reasoningContent;
    }
    if (!aiContent) {
      logger.error('aiChat', '流式调用后仍为空, reasoning=' + reasoningContent.slice(0, 200));
    }
  } catch (err) {
    logger.error('aiChat', 'chat fail: ' + err.message);
    if (/Authentication|401/.test(err.message)) return fail(CODE.INTERNAL, 'API Key 无效', { conversationId: convId });
    if (/timeout|504/.test(err.message)) return fail(CODE.UPSTREAM_TIMEOUT, 'AI 响应超时', { conversationId: convId });
    return fail(CODE.UPSTREAM_ERROR, 'AI 服务异常: ' + err.message, { conversationId: convId });
  }
  t.end('chat');

  // 7) 输出脱敏
  const safeContent = maskOutput(aiContent);

  // 8) 持久化 AI 回复
  await db.collection(DB_MESSAGES).add({
    data: {
      _openid: openid,
      conversationId: convId,
      role: 'assistant',
      content: safeContent,
      createdAt: Date.now(),
      costMs: Date.now() - now
    }
  });

  await db.collection(DB_CONVERSATIONS).doc(convId).update({
    data: { updatedAt: Date.now(), messageCount: _.inc(1) }
  });

  // 9) usage 落库
  await db.collection('ai_usage').add({
    data: {
      _openid: openid,
      type: 'chat',
      conversationId: convId,
      createdAt: Date.now()
    }
  }).catch(e => logger.error('aiChat', 'usage write fail: ' + e.message));

  return ok({
    conversationId: convId,
    content: safeContent,
    costMs: Date.now() - now
  });
});
