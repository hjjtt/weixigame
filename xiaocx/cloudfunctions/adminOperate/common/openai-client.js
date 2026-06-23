/**
 * openai-client.js — 共享 OpenAI 兼容客户端
 *
 * 适配 ModelScope（Qwen-VL-Plus / Stable Diffusion / Moderation）
 * 所有 AI 云函数均引用此模块，避免重复实例化与硬编码 BASE_URL
 */

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

let _client = null;

/**
 * 创建 OpenAI 兼容客户端（单例）
 */
function createClient() {
  if (_client) return _client;
  const OpenAI = require('openai').OpenAI;
  const apiKey = process.env.MODELSCOPE_API_KEY;
  if (!apiKey) {
    const e = new Error('环境变量 MODELSCOPE_API_KEY 未配置');
    e.code = 5000;
    throw e;
  }
  _client = new OpenAI({
    apiKey,
    baseURL: process.env.MODELSCOPE_BASE_URL || 'https://api-inference.modelscope.cn/v1',
    timeout: 30000
  });
  return _client;
}

/**
 * 模型清单
 */
const MODELS = {
  CHAT: 'qwen-vl-plus',
  IMAGE_GEN: 'stable-diffusion-3.5-large',
  MODERATION: 'moderation-plus'
};

module.exports = { createClient, cloud, MODELS };
