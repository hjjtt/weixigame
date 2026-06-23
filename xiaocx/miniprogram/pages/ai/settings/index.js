// pages/ai/settings/index.js
// AI 设置页
// 模型选择 / 温度滑块 / 系统 Prompt 预设 / 自定义 Prompt / 保存
const storage = require('../../../utils/storage.js');

const DEFAULT_MODELS = [
  { key: 'qwen-vl-plus', name: 'Qwen-VL-Plus', desc: '多模态：图片+文本，视觉理解强' },
  { key: 'qwen-turbo', name: 'Qwen-Turbo', desc: '纯文本，速度快，性价比高' },
  { key: 'qwen-max', name: 'Qwen-Max', desc: '最强推理能力，适合复杂任务' },
];

const PROMPTS = [
  { key: 'general', name: '通用助手', prompt: '你是知记学习助手，专注学科知识与学习方法。所有回答必须围绕学习场景，举例时使用课堂、考试、作业、知识点等学习相关内容，禁止使用商业、消费等无关场景。用简洁易懂的中文回答，必要时分步骤说明。' },
  { key: 'teacher', name: '学科老师', prompt: '你是一位耐心细致的学科老师，专注学科教学。讲解时循序渐进，善用课堂例题和考试真题作类比，鼓励学生思考。所有举例必须来自学习场景（如课堂练习、考试题目、课本内容等），禁止使用商业、消费等无关场景。' },
  { key: 'notes', name: '笔记助手', prompt: '你是一个专业的笔记整理助手，善于提炼要点、补充知识关联，输出结构化笔记。所有内容必须围绕学科知识，举例时使用课堂笔记、课本知识点、考试重点等学习相关内容。' },
  { key: 'cards', name: '卡片生成', prompt: '你是一个知识卡片生成器，将学习内容拆解为问答卡片，正面是问题，背面是答案要点。卡片内容必须来自学科知识（如数学公式、历史事件、英语语法等），禁止生成非学习类内容。' },
];

Page({
  data: {
    models: DEFAULT_MODELS,
    modelIndex: 0,
    showModelPicker: false,
    temperature: 0.7,
    tempDisplay: '0.70',
    prompts: PROMPTS,
    promptIndex: 0,
    showPromptPicker: false,
    customPrompt: '',
    maxPromptLen: 200,
    showCustomEditor: false,
    currentPromptDesc: '',
    isSaved: false,
  },

  onLoad() {
    const s = storage.getSync('ai_settings') || {};
    const modelIdx = s.modelIndex != null ? s.modelIndex : 0;
    const promptIdx = s.promptIndex != null ? s.promptIndex : 0;
    this.setData({
      modelIndex: modelIdx,
      temperature: s.temperature != null ? s.temperature : 0.7,
      tempDisplay: (s.temperature != null ? s.temperature : 0.7).toFixed(2),
      promptIndex: promptIdx,
      customPrompt: s.customPrompt || '',
      currentPromptDesc: PROMPTS[promptIdx].prompt,
    });
    this.loadModels();
  },

  loadModels() {
    wx.cloud.callFunction({
      name: 'getConfig',
      data: { category: 'ai' },
      success: (res) => {
        const r = res.result || {};
        if (r.code !== 0) return;
        const configs = (r.data && r.data.configs) || {};
        if (configs['ai.models'] && configs['ai.models'].length) {
          this.setData({ models: configs['ai.models'] });
        }
      },
      fail: () => {}
    });
  },

  /**
   * 模型选择弹层
   */
  onShowModelPicker() {
    this.setData({ showModelPicker: true });
  },
  onPickModel(e) {
    const idx = e.currentTarget.dataset.index;
    this.setData({ modelIndex: idx, showModelPicker: false, isSaved: false });
  },
  onCloseModelPicker() {
    this.setData({ showModelPicker: false });
  },

  /**
   * 温度滑块
   */
  onTempChange(e) {
    const v = Number((e.detail.value / 100).toFixed(2));
    this.setData({
      temperature: v,
      tempDisplay: v.toFixed(2),
      isSaved: false,
    });
  },

  /**
   * Prompt 预设选择
   */
  onShowPromptPicker() {
    this.setData({ showPromptPicker: true });
  },
  onPickPrompt(e) {
    const idx = e.currentTarget.dataset.index;
    this.setData({
      promptIndex: idx,
      currentPromptDesc: PROMPTS[idx].prompt,
      showPromptPicker: false,
      isSaved: false,
    });
  },
  onClosePromptPicker() {
    this.setData({ showPromptPicker: false });
  },

  /**
   * 自定义 Prompt 编辑
   */
  onToggleCustomEditor() {
    this.setData({ showCustomEditor: !this.data.showCustomEditor, isSaved: false });
  },
  onCustomPromptInput(e) {
    this.setData({ customPrompt: e.detail.value, isSaved: false });
  },

  /**
   * 保存设置
   */
  onSave() {
    const models = this.data.models;
    const settings = {
      modelIndex: this.data.modelIndex,
      modelKey: models[this.data.modelIndex].key,
      modelName: models[this.data.modelIndex].name,
      temperature: this.data.temperature,
      promptIndex: this.data.promptIndex,
      promptKey: PROMPTS[this.data.promptIndex].key,
      systemPrompt: this.data.customPrompt || PROMPTS[this.data.promptIndex].prompt,
      customPrompt: this.data.customPrompt,
      updateTime: Date.now(),
    };
    storage.setSync('ai_settings', settings);
    this.setData({ isSaved: true });
    wx.showToast({ title: '设置已保存', icon: 'success' });
  },

  /** 底部弹层遮罩点击，阻止冒泡 */
  onMaskTap() {},
});
