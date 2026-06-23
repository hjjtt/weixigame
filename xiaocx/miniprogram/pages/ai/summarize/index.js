// pages/ai/summarize/index.js
// 笔记总结页
// - 大型文本域粘贴笔记
// - 开始总结按钮
// - 结果展示：核心要点 + 关键术语 + 复习问题
// - 保存为卡片按钮
// - 调用云函数 aiChat（MiniMax-M3）让模型按 JSON 结构输出
const { ai } = require('../../../utils/ai-client.js');

const SUMMARY_SYSTEM_PROMPT =
  '你是一个专业的笔记总结助手。用户会给你一段笔记原文，请你严格按以下 JSON 结构输出，不要输出任何额外文字、不要 markdown 代码块：' +
  '{"keyPoints":[{"icon":"emoji","title":"","content":""}],"terms":[{"term":"","definition":""}],' +
  '"reviewQuestions":[{"question":"","hint":""}]}。' +
  '要求：keyPoints 3-5 条；terms 4-6 个；reviewQuestions 2-3 个。emoji 用单个字符。';

// 容错解析：从模型输出里抠出 JSON
function parseSummaryJson(text) {
  if (!text) return null;
  // 直接 parse
  try { return JSON.parse(text); } catch (e) {}
  // 去掉 ```json ``` 包裹
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try { return JSON.parse(fenced[1]); } catch (e) {}
  }
  // 抠第一个 { ... } 段
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch (e) {}
  }
  return null;
}

Page({
  data: {
    // 输入笔记文本
    noteText: '',
    // 状态: idle | summarizing | done | error
    status: 'idle',
    // 总结结果
    result: null,
    // 字数统计
    charCount: 0,
    // 最小字数限制
    minChars: 20,
  },

  /**
   * 监听文本输入
   */
  onNoteInput(e) {
    const value = e.detail.value || '';
    this.setData({
      noteText: value,
      charCount: value.length,
    });
  },

  /**
   * 清空文本
   */
  onClearText() {
    this.setData({
      noteText: '',
      charCount: 0,
      status: 'idle',
      result: null,
    });
  },

  /**
   * 从剪贴板粘贴
   */
  onPaste() {
    wx.getClipboardData({
      success: (res) => {
        if (res.data) {
          const appended = this.data.noteText + res.data;
          this.setData({
            noteText: appended,
            charCount: appended.length,
          });
          wx.showToast({ title: '已粘贴', icon: 'success' });
        }
      },
    });
  },

  /**
   * 开始总结（真实 AI）
   */
  async onStartSummarize() {
    const text = this.data.noteText.trim();
    if (text.length < this.data.minChars) {
      wx.showToast({ title: `请至少输入 ${this.data.minChars} 字`, icon: 'none' });
      return;
    }
    this.setData({ status: 'summarizing' });

    try {
      // 内容安全前置校验（任务书模块3-内容风控红线）
      await ai.assertSafe(text);
      const content = await ai.chat({
        messages: [
          { role: 'system', content: SUMMARY_SYSTEM_PROMPT },
          { role: 'user', content: '请总结以下笔记：\n\n' + text },
        ],
        temperature: 0.3,
      });
      const parsed = parseSummaryJson(content) || {};
      const result = {
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        terms: Array.isArray(parsed.terms) ? parsed.terms : [],
        reviewQuestions: Array.isArray(parsed.reviewQuestions) ? parsed.reviewQuestions : [],
        stats: {
          wordCount: this.data.charCount,
          readTime: Math.ceil(this.data.charCount / 300) || 1,
          pointsCount: (parsed.keyPoints || []).length,
        },
      };
      this.setData({ status: 'done', result });
    } catch (e) {
      console.error('[ai/summarize] AI 调用失败：', e);
      // 敏感词拦截：不降级 mock，直接提示用户
      if (e && e.code === 'SENSITIVE') {
        this.setData({ status: 'idle' });
        wx.showToast({ title: e.message, icon: 'none' });
        return;
      }
      // 其它失败降级到本地 mock，保证页面可用
      const mock = this._getMockSummary();
      mock.stats = {
        wordCount: this.data.charCount,
        readTime: Math.ceil(this.data.charCount / 300) || 1,
        pointsCount: mock.keyPoints.length,
      };
      this.setData({ status: 'done', result: mock });
      wx.showToast({ title: 'AI 暂不可用，已显示示例', icon: 'none' });
    }
  },

  /**
   * Mock 总结结果：数学笔记总结
   */
  _getMockSummary() {
    return {
      // 核心要点 3-5 个
      keyPoints: [
        {
          icon: '📐',
          title: '函数的基本概念',
          content: '函数是一种特殊的映射关系，对于定义域内每一个自变量 x，都有唯一确定的因变量 y 与之对应。',
        },
        {
          icon: '📈',
          title: '二次函数的图象',
          content: '二次函数 y = ax² + bx + c 的图象是抛物线。当 a > 0 时开口向上，有最小值；当 a < 0 时开口向下，有最大值。',
        },
        {
          icon: '🔑',
          title: '配方法',
          content: '将二次函数化为 y = a(x - h)² + k 的形式，可直接读出顶点坐标 (h, k) 和对称轴 x = h。',
        },
        {
          icon: '📊',
          title: '韦达定理的应用',
          content: '设 x₁、x₂ 是 ax² + bx + c = 0 的两根，则 x₁ + x₂ = -b/a，x₁ · x₂ = c/a。可用于求根的对称式。',
        },
      ],
      // 关键术语
      terms: [
        { term: '定义域', definition: '使函数有意义的自变量 x 的取值范围' },
        { term: '值域', definition: '函数值 y 的所有取值构成的集合' },
        { term: '顶点式', definition: 'y = a(x - h)² + k 的标准形式' },
        { term: '判别式', definition: 'Δ = b² - 4ac，判断方程根的情况' },
        { term: '韦达定理', definition: '一元二次方程根与系数的关系' },
      ],
      // 复习问题 2-3 个
      reviewQuestions: [
        {
          question: '二次函数 y = -2(x + 3)² + 5 的顶点坐标是什么？最大值是多少？',
          hint: '注意 a = -2 < 0，开口向下，顶点即最高点。',
        },
        {
          question: '已知 x₁ + x₂ = 6，x₁ · x₂ = 8，求以 x₁、x₂ 为根的一元二次方程。',
          hint: '利用韦达定理反推：-b/a = 6，c/a = 8。',
        },
        {
          question: '配方法的核心步骤是什么？请用 y = x² + 4x + 1 演示。',
          hint: '先提取二次项系数，再凑完全平方。',
        },
      ],
      // 统计
      stats: {
        wordCount: this.data.charCount,
        readTime: Math.ceil(this.data.charCount / 300) || 1,
        pointsCount: 4,
      },
    };
  },

  /**
   * 复制要点
   */
  onCopyKeyPoints() {
    if (!this.data.result) return;
    const text = this.data.result.keyPoints.map((p, i) => `${i + 1}. ${p.title}：${p.content}`).join('\n\n');
    wx.setClipboardData({
      data: text,
      success: () => wx.showToast({ title: '已复制', icon: 'success' }),
    });
  },

  /**
   * 保存为知识卡片
   */
  onSaveCard() {
    if (!this.data.result) return;
    // mock：显示成功提示，实际会保存到卡片列表
    wx.showToast({ title: '已保存为知识卡片', icon: 'success' });
  },

  /**
   * 重新总结
   */
  onReSummarize() {
    this.setData({ status: 'idle', result: null });
  },

  onShareAppMessage() {
    return { title: '知记 AI · 笔记总结', path: '/pages/ai/index/index' };
  },
});
