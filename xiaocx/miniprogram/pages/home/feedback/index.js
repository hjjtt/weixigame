// pages/home/feedback/index.js
// 反馈页：FAQ 折叠面板 + 反馈表单（类型/内容/联系方式/提交）
const validator = require('../../../utils/validator.js');
const { ai } = require('../../../utils/ai-client.js');

Page({
  data: {
    // ========== FAQ 折叠面板 ==========
    faqs: [
      { id: 'faq1', q: '如何使用拍照录入功能？', a: '在首页点击"拍照录入"按钮，对准笔记拍照，AI 会自动识别文字并生成知识卡片。建议拍照时保持光线充足、文字清晰。', open: false },
      { id: 'faq2', q: 'AI 复习提醒是怎么安排的？', a: '知记根据艾宾浩斯遗忘曲线，在你学习后 1 天、2 天、4 天、7 天、15 天、30 天自动安排复习提醒，帮助你科学记忆。', open: false },
      { id: 'faq3', q: '可以手动编辑 AI 生成的卡片吗？', a: '可以。每张知识卡片生成后你都可以修改标题、内容、标签和学科分类，确保内容准确符合你的需求。', open: false },
      { id: 'faq4', q: '支持哪些学科？', a: '目前支持数学、语文、英语、物理、化学、生物、历史、地理、政治共 9 个学科，后续会逐步扩展。', open: false },
      { id: 'faq5', q: '数据会不会丢失？', a: '你的笔记数据会自动保存在云端，即使更换设备登录同一账号也不会丢失。建议保持网络连接以确保数据同步。', open: false }
    ],

    // ========== 反馈表单 ==========
    feedbackTypes: ['功能建议', 'BUG 反馈', '体验问题', '其他'],
    typeIndex: 0,          // 当前选中的类型下标
    content: '',           // 反馈内容
    contact: '',           // 联系方式
    submitting: false,
    submitted: false       // 是否提交成功
  },

  onLoad() {},

  /** 切换 FAQ 折叠 */
  onToggleFaq(e) {
    const { index } = e.currentTarget.dataset;
    const key = `faqs[${index}].open`;
    this.setData({ [key]: !this.data.faqs[index].open });
  },

  /** 选择反馈类型 */
  onTypeChange(e) {
    this.setData({ typeIndex: Number(e.detail.value) });
  },

  /** 内容输入 */
  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  /** 联系方式输入 */
  onContactInput(e) {
    this.setData({ contact: e.detail.value });
  },

  /** 提交反馈 */
  async onSubmit() {
    const { content, contact, feedbackTypes, typeIndex, submitting } = this.data;
    if (submitting) return;

    // 验证内容
    const r1 = validator.validate(content, 'required');
    if (r1 !== true) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' });
      return;
    }
    if (content.length < 10) {
      wx.showToast({ title: '反馈内容至少 10 个字', icon: 'none' });
      return;
    }

    // 验证联系方式（非必填，但填了要合法）
    if (contact && !validator.isPhone(contact) && !validator.isEmail(contact)) {
      wx.showToast({ title: '联系方式格式不正确', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });

    try {
      // 内容安全前置校验（任务书模块3-内容风控红线）
      await ai.assertSafe(content);

      // 提交成功（日志已脱敏：不打印 contact 明文）
      this.setData({
        submitting: false,
        submitted: true,
        content: '',
        contact: ''
      });
      wx.showToast({ title: '提交成功', icon: 'success' });
    } catch (e) {
      this.setData({ submitting: false });
      if (e && e.code === 'SENSITIVE') {
        wx.showToast({ title: '反馈内容包含敏感信息', icon: 'none' });
      } else {
        console.error('[feedback] 提交失败：', e && e.message);
        wx.showToast({ title: '提交失败，请稍后重试', icon: 'none' });
      }
    }
  },

  /** 继续反馈 */
  onContinue() {
    this.setData({ submitted: false });
  }
});
