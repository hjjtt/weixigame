/**
 * getConfig — 动态配置查询
 *
 * 入参：
 *   {
 *     category?: string   // 'ai' | 'pricing' | 'notice' | 'limit' | 'feature' | 不传返回全部
 *   }
 *
 * 返回：{ configs: { key: value, ... } }
 *
 * 说明：从 _configs 集合读取，若集合为空则返回内置默认值
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe } = require('./common/wx-utils');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

const DEFAULTS = {
  'ai.models': [
    { key: 'qwen-vl-plus', name: 'Qwen-VL-Plus', desc: '多模态：图片+文本，视觉理解强' },
    { key: 'qwen-turbo', name: 'Qwen-Turbo', desc: '纯文本，速度快，性价比高' },
    { key: 'qwen-max', name: 'Qwen-Max', desc: '最强推理能力，适合复杂任务' }
  ],
  'ai.defaultModel': 'qwen-vl-plus',
  'ai.textModel': 'qwen-turbo',
  'pricing.plans': [
    { key: 'monthly', name: '月卡', price: 9.9, original: 19.9, desc: '适合短期体验' },
    { key: 'quarterly', name: '季卡', price: 19.9, original: 49.9, desc: '推荐选择', tag: '热门' },
    { key: 'yearly', name: '年卡', price: 49.9, original: 199.9, desc: '最划算', tag: '超值' }
  ],
  'pricing.benefits': [
    { name: 'AI 对话次数', free: '10 次/天', vip: '不限量' },
    { name: 'AI 拍题解析', free: '3 次/天', vip: '不限量' },
    { name: '笔记总结', free: '5 次/天', vip: '不限量' },
    { name: '知识卡片生成', free: '10 张/天', vip: '不限量' },
    { name: '自定义 Prompt', free: '不支持', vip: '支持' },
    { name: '高级 AI 模型', free: '不支持', vip: '支持' },
    { name: '云端同步', free: '不支持', vip: '支持' },
    { name: '专属客服', free: '不支持', vip: '支持' }
  ],
  'limit.dailyFree': 10,
  'limit.vipDaily': 100,
  'limit.textToImageFree': 3,
  'limit.textToImageVip': 50
};

exports.main = safe(async (event) => {
  const { category } = event;

  const query = { isEnabled: true };
  if (category) query.category = category;

  let configs = {};
  try {
    const res = await db.collection('_configs').where(query).limit(100).get();
    if (res.data && res.data.length) {
      res.data.forEach(item => {
        configs[item.key] = item.value;
      });
    }
  } catch (e) {
    console.warn('[getConfig] _configs 查询失败，使用默认值:', e.message);
  }

  const merged = {};
  for (const key of Object.keys(DEFAULTS)) {
    merged[key] = configs[key] !== undefined ? configs[key] : DEFAULTS[key];
  }
  for (const key of Object.keys(configs)) {
    if (!(key in merged)) merged[key] = configs[key];
  }

  return ok({ configs: merged });
});
