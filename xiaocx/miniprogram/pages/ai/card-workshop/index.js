// pages/ai/card-workshop/index.js
// 卡片工坊 — 四步流程
// 步骤1：选模板（闪卡 / 问答 / 思维导图）
// 步骤2：输入主题
// 步骤3：调用云函数 aiChat（MiniMax-M3）生成 3 张卡片
// 步骤4：编辑 & 保存
// 底部进度条
const { ai } = require('../../../utils/ai-client.js');

// 按模板类型拼 system prompt（统一要求纯 JSON 数组输出）
function buildPrompt(templateKey, topic) {
  const topicText = topic || '指定主题';
  if (templateKey === 'flashcard') {
    return {
      system: '你是知识卡片生成助手。请严格输出 JSON 数组，不要 markdown 代码块、不要解释。',
      user: `围绕主题「${topicText}」生成 3 张闪卡。每张：{"front":"问题/正面","back":"答案/背面"}。只输出 JSON 数组。`,
    };
  }
  if (templateKey === 'qa') {
    return {
      system: '你是知识卡片生成助手。请严格输出 JSON 数组，不要 markdown 代码块、不要解释。',
      user: `围绕主题「${topicText}」生成 3 张问答卡。每张：{"question":"问题","answer":"详细答案"}。只输出 JSON 数组。`,
    };
  }
  // mindmap
  return {
    system: '你是知识卡片生成助手。请严格输出 JSON 数组，不要 markdown 代码块、不要解释。',
    user: `围绕主题「${topicText}」生成 3 张思维导图卡片。每张：{"root":"分支主题","children":[{"name":"子主题","children":["叶节点1","叶节点2"]}]}。只输出 JSON 数组。`,
  };
}

// 容错解析 JSON 数组
function parseCardsArray(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch (e) {}
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try { return JSON.parse(fenced[1]); } catch (e) {}
  }
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start >= 0 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch (e) {}
  }
  return null;
}

Page({
  data: {
    // 当前步骤 1~4
    currentStep: 1,
    // 模板列表
    templates: [
      {
        key: 'flashcard',
        name: '闪卡',
        icon: '⚡',
        desc: '正反两面，适合记忆单词、公式',
        color: '#4A90E2',
      },
      {
        key: 'qa',
        name: '问答卡',
        icon: '❓',
        desc: '一问一答，适合理解概念',
        color: '#26AD66',
      },
      {
        key: 'mindmap',
        name: '思维导图',
        icon: '🧠',
        desc: '层级结构，适合梳理知识框架',
        color: '#A55EEA',
      },
    ],
    // 选中的模板 key
    selectedTemplate: '',
    // 主题
    topic: '',
    // AI 预览卡片（mock）
    previewCards: [],
    // 当前正在编辑的卡片索引
    editingIndex: -1,
    // 编辑中的卡片内容
    editFront: '',
    editBack: '',
    // 是否正在生成
    generating: false,
    // 是否已保存
    saved: false,
  },

  // ====== 步骤1：选模板 ======
  onSelectTemplate(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ selectedTemplate: key });
  },
  onConfirmTemplate() {
    if (!this.data.selectedTemplate) {
      wx.showToast({ title: '请选择模板', icon: 'none' });
      return;
    }
    this.setData({ currentStep: 2 });
  },

  // ====== 步骤2：输入主题 ======
  onTopicInput(e) {
    this.setData({ topic: e.detail.value });
  },
  onConfirmTopic() {
    const topic = this.data.topic.trim();
    if (topic.length < 2) {
      wx.showToast({ title: '请输入主题', icon: 'none' });
      return;
    }
    this.setData({ currentStep: 3, generating: true });
    this._generateCards(topic);
  },

  // ====== 步骤3：AI 生成卡片（真实调用）======
  async _generateCards(topic) {
    const tpl = this.data.selectedTemplate;
    const { system, user } = buildPrompt(tpl, topic);
    try {
      // 内容安全前置校验（任务书模块3-内容风控红线）
      await ai.assertSafe(user);
      const content = await ai.chat({
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.7,
      });
      const arr = parseCardsArray(content) || [];
      let cards = arr.map((c, i) => ({ id: 'card_' + i, type: tpl, ...c }));
      if (cards.length === 0) throw new Error('AI 返回内容无法解析');
      this.setData({ previewCards: cards, generating: false });
    } catch (e) {
      console.error('[ai/card-workshop] AI 调用失败：', e);
      // 敏感词拦截：不降级 mock，回退到步骤2让用户改主题
      if (e && e.code === 'SENSITIVE') {
        this.setData({ generating: false, currentStep: 2 });
        wx.showToast({ title: e.message, icon: 'none' });
        return;
      }
      // 其它失败降级到本地 mock，保证页面可用
      const cards = tpl === 'flashcard'
        ? this._mockFlashCards(topic)
        : tpl === 'qa'
        ? this._mockQACards(topic)
        : this._mockMindMapCards(topic);
      this.setData({ previewCards: cards, generating: false });
      wx.showToast({ title: 'AI 暂不可用，已显示示例', icon: 'none' });
    }
  },

  /**
   * 闪卡 mock
   */
  _mockFlashCards(topic) {
    const sets = {
      default: [
        { front: '光合作用的场所是什么？', back: '叶绿体（主要在叶片的叶肉细胞中）' },
        { front: '光合作用的总反应式？', back: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂（光照/叶绿体）' },
        { front: '光反应与暗反应的区别？', back: '光反应：类囊体薄膜，需光，产 ATP 和 [H]\n暗反应：基质，不需光，固定 CO₂ 合成 C₃→G3P' },
      ],
    };
    return (sets.default).map((c, i) => ({
      id: 'card_' + i,
      type: 'flashcard',
      front: `${topic}：${c.front}`,
      back: c.back,
    }));
  },

  /**
   * 问答卡 mock
   */
  _mockQACards(topic) {
    return [
      { id: 'card_0', type: 'qa', question: `${topic}的定义是什么？`, answer: '指绿色植物通过叶绿体，利用光能，把 CO₂ 和 H₂O 转化为储存能量的有机物，并释放 O₂ 的过程。' },
      { id: 'card_1', type: 'qa', question: `${topic}有什么意义？`, answer: '1. 制造有机物，为生物提供食物\n2. 维持大气中 O₂ 和 CO₂ 的平衡\n3. 为生物提供能量来源' },
      { id: 'card_2', type: 'qa', question: `影响${topic}的因素有哪些？`, answer: '光照强度、CO₂ 浓度、温度、水分等。夏季中午气孔关闭，光合速率下降（午休现象）。' },
    ];
  },

  /**
   * 思维导图卡 mock
   */
  _mockMindMapCards(topic) {
    return [
      {
        id: 'card_0',
        type: 'mindmap',
        root: topic,
        children: [
          { name: '光反应阶段', children: ['水的光解', 'ATP 合成', 'O₂ 释放'] },
          { name: '暗反应阶段', children: ['CO₂ 固定', 'C₃ 还原', 'C₅ 再生'] },
          { name: '影响因素', children: ['光照', '温度', 'CO₂ 浓度'] },
        ],
      },
      {
        id: 'card_1',
        type: 'mindmap',
        root: topic + ' 的应用',
        children: [
          { name: '农业生产', children: ['合理密植', '延长光照', '增施 CO₂'] },
          { name: '环境保护', children: ['减少碳排放', '增加绿化'] },
        ],
      },
      {
        id: 'card_2',
        type: 'mindmap',
        root: topic + ' 的对比',
        children: [
          { name: '与呼吸作用对比', children: ['场所不同', '条件不同', '物质变化不同'] },
          { name: '与化能合成对比', children: ['能量来源不同', '生物类型不同'] },
        ],
      },
    ];
  },

  // ====== 步骤3 → 步骤4 ======
  onConfirmCards() {
    this.setData({ currentStep: 4 });
  },

  // ====== 步骤4：编辑卡片 ======
  onEditCard(e) {
    const idx = e.currentTarget.dataset.index;
    const card = this.data.previewCards[idx];
    this.setData({
      editingIndex: idx,
      editFront: card.front || card.question || card.root || '',
      editBack: card.back || card.answer || '',
    });
  },
  onEditFrontInput(e) { this.setData({ editFront: e.detail.value }); },
  onEditBackInput(e) { this.setData({ editBack: e.detail.value }); },

  onSaveEdit() {
    const { editingIndex, editFront, editBack, previewCards } = this.data;
    if (editingIndex < 0) return;
    const updated = previewCards.slice();
    if (updated[editingIndex].type === 'flashcard') {
      updated[editingIndex].front = editFront;
      updated[editingIndex].back = editBack;
    } else if (updated[editingIndex].type === 'qa') {
      updated[editingIndex].question = editFront;
      updated[editingIndex].answer = editBack;
    } else {
      updated[editingIndex].root = editFront;
    }
    this.setData({ previewCards: updated, editingIndex: -1 });
    wx.showToast({ title: '已更新', icon: 'success' });
  },

  onCancelEdit() {
    this.setData({ editingIndex: -1 });
  },

  // ====== 保存全部卡片 ======
  onSaveAll() {
    wx.showLoading({ title: '保存中…' });
    setTimeout(() => {
      wx.hideLoading();
      this.setData({ saved: true });
      wx.showToast({ title: '保存成功！', icon: 'success' });
    }, 1000);
  },

  // ====== 返回上一步 ======
  onPrevStep() {
    if (this.data.currentStep > 1) {
      this.setData({ currentStep: this.data.currentStep - 1 });
    }
  },

  onShareAppMessage() {
    return { title: '知记 AI · 卡片工坊', path: '/pages/ai/index/index' };
  },
});
