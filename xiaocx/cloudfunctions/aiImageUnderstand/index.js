/**
 * aiImageUnderstand — 图像理解（结构化笔记提取）
 *
 * 入参：
 *   {
 *     fileID?: string,           // 云存储 fileID
 *     base64?: string,           // 备选：data URL 或纯 base64
 *     mode: 'note' | 'ocr' | 'summary' | 'flashcard'  // 业务预设 prompt
 *     prompt?: string            // 自定义 prompt（追加）
 *   }
 *
 * 返回：{ content, mode, costMs, usage }
 */

const cloud = require('wx-server-sdk');
const { OpenAI } = require('openai');
const { ok, fail, safe, requireFields, truncate, CODE } = require('./common/wx-utils');
const { requireOpenid, checkAiQuota } = require('./common/auth');
const { checkRateLimit } = require('./common/rate-limit');
const { maskOutput, hasSensitive } = require('./common/sensitive');
const logger = require('./common/logger');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const VISION_MODEL = 'Qwen/Qwen3-VL-8B-Instruct';

const PROMPT_MAP = {
  note: '你是一个笔记助手。请识别图片中的文字、公式、图表，并整理为结构化笔记，包括：标题、要点、关键术语、复习问题。',
  ocr: '请精确识别图中的所有文字内容，保持原始排版。',
  summary: '请总结这张图片的核心内容，3 句话以内。',
  flashcard: '请根据图片内容生成 5 张知识卡片，每张包含：问题、答案、关键概念。'
};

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

  if (!event.fileID && !event.base64) {
    return fail(CODE.PARAM_MISSING, 'fileID 或 base64 必填');
  }

  const apiKey = process.env.MODELSCOPE_API_KEY || process.env.API_KEY;
  if (!apiKey) return fail(CODE.INTERNAL, 'API_KEY 未配置');

  // 1) 限流 + 配额
  await checkRateLimit(openid, 'aiImageUnderstand', 20, 60);
  await checkAiQuota(openid, 1);

  // 2) 准备图片
  let imageUrl = event.base64 || '';
  if (!imageUrl && event.fileID) {
    try {
      const dl = await cloud.downloadFile({ fileID: event.fileID });
      const b64 = dl.fileContent.toString('base64');
      imageUrl = `data:image/jpeg;base64,${b64}`;
    } catch (e) {
      return fail(CODE.STORAGE_ERROR, '下载图片失败: ' + e.message);
    }
  }
  // 兼容纯 base64
  if (imageUrl && !imageUrl.startsWith('data:')) {
    imageUrl = `data:image/jpeg;base64,${imageUrl}`;
  }

  // 3) 拼 prompt
  const mode = event.mode || 'note';
  const basePrompt = PROMPT_MAP[mode] || PROMPT_MAP.note;
  const userPrompt = event.prompt || '';
  const finalPrompt = userPrompt ? `${basePrompt}\n\n额外要求：${userPrompt}` : basePrompt;

  // 4) 输入敏感词检查
  if (hasSensitive(finalPrompt)) {
    return fail(CODE.SENSITIVE, '请求内容含敏感信息');
  }

  // 5) 调用
  const client = getClient(apiKey);
  const t = logger.timer('aiImageUnderstand');
  try {
    // 推理模型必须 stream，否则非流式返回 choices:null
    const stream = await client.chat.completions.create({
      model: VISION_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: truncate(finalPrompt, 2000) },
            { type: 'image_url', image_url: { url: imageUrl } }
          ]
        }
      ],
      max_tokens: 2048,
      stream: true
    });
    let rawContent = '';
    let reasoning = '';
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta || {};
      if (delta.content) rawContent += delta.content;
      if (delta.reasoning_content) reasoning += delta.reasoning_content;
    }
    if (!rawContent && reasoning) rawContent = reasoning;
    t.end('image');

    const content = maskOutput(rawContent);

    // 6) usage 落库
    await cloud.database().collection('ai_usage').add({
      data: {
        _openid: openid,
        type: 'image_understand',
        mode,
        fileID: event.fileID || '',
        usage: resp.usage,
        createdAt: Date.now()
      }
    }).catch(e => logger.error('aiImageUnderstand', 'usage write fail: ' + e.message));

    return ok({
      content,
      model: VISION_MODEL,
      mode,
      fileID: event.fileID || '',
      usage: resp.usage,
      costMs: Date.now() - t._start
    });
  } catch (e) {
    logger.error('aiImageUnderstand', e.message);
    if (/Authentication|401/.test(e.message)) {
      return fail(CODE.INTERNAL, 'API Key 无效');
    }
    if (/timeout|504/.test(e.message)) {
      return fail(CODE.UPSTREAM_TIMEOUT, '识别超时');
    }
    return fail(CODE.UPSTREAM_ERROR, '识别失败: ' + e.message);
  }
});
