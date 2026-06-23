// pages/me/feedback/index.js
// 帮助中心
// 分类（使用指南 / 常见问题 / 联系客服），每类多条，联系客服 mock
Page({
  data: {
    // 当前 tab: 0=使用指南 1=常见问题 2=联系客服
    activeTab: 0,

    // 使用指南
    guides: [
      { id: 'g1', icon: '📝', title: '如何新建 AI 对话', content: '进入 AI 页面，点击底部"新建对话"按钮即可开始新的对话。也可以从首页的"最近对话"继续之前的对话。对话支持发送文字、选择快捷能力（讲解/举例/翻译/总结等）。' },
      { id: 'g2', icon: '📷', title: '如何使用拍题解析', content: '在 AI 页面点击"拍题解析"功能，拍照或从相册选取题目图片，AI 会自动识别题目内容并给出详细解析。支持数学、物理、化学等多学科。' },
      { id: 'g3', icon: '📋', title: '如何生成知识卡片', content: '在 AI 页面选择"卡片工坊"功能，输入或粘贴学习内容，AI 会自动将其拆解为问答形式的复习卡片。生成的卡片可以收藏并加入复习计划。' },
      { id: 'g4', icon: '📚', title: '如何制定复习计划', content: '在学习页面，将知识卡片添加到复习列表，系统会根据艾宾浩斯遗忘曲线自动安排复习时间。您也可以手动调整复习间隔。' },
      { id: 'g5', icon: '⚙️', title: '如何自定义 AI 设置', content: '进入"我的 > AI 设置"页面，可以切换 AI 模型（Qwen-VL/Turbo/Max）、调节创造力温度、选择或自定义系统 Prompt，以获得更符合您需求的回答。' },
    ],

    // 常见问题
    faqs: [
      { id: 'f1', q: 'AI 对话有次数限制吗？', a: '免费版用户每天可进行 10 次 AI 对话，升级会员后不限次数。每天凌晨 0 点重置。', expanded: false },
      { id: 'f2', q: '为什么 AI 的回答不太准确？', a: 'AI 的回答基于大语言模型生成，可能存在不准确的情况。建议您：（1）尽量具体描述问题；（2）使用学科老师预设 Prompt；（3）尝试切换到更高级的模型（如 Qwen-Max）。如有明显错误可长按消息进行反馈。', expanded: false },
      { id: 'f3', q: '我的学习数据安全吗？', a: '是的。您的学习数据存储在本地设备中，AI 对话内容不会被用于训练模型。如需更多了解，请查看隐私政策页面。', expanded: false },
      { id: 'f4', q: '如何更换 AI 模型？', a: '进入"我的 > AI 设置"，在模型选择区域可切换 Qwen-VL、Turbo 或 Max 模型。不同模型在能力、速度、价格上有差异，推荐根据任务类型选择。', expanded: false },
      { id: 'f5', q: '会员可以退款吗？', a: '会员开通后 7 天内可申请退款（使用次数不超过 5 次）。超过 7 天或使用次数超过 5 次后不支持退款。请联系客服处理退款事宜。', expanded: false },
    ],

    // 联系客服
    contactMethods: [
      { icon: '💬', name: '在线客服', desc: '工作日 9:00 - 18:00', action: 'online' },
      { icon: '📧', name: '邮箱反馈', desc: 'feedback@zhiji.app', action: 'email' },
      { icon: '👥', name: '用户社区', desc: '加入微信群交流', action: 'community' },
    ],

    // 客服弹窗
    showCustomerService: false,
    csMessages: [],
    csInput: '',
  },

  /**
   * 切换 tab
   */
  onSwitchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: Number(tab) });
  },

  /**
   * FAQ 展开/收起
   */
  onToggleFaq(e) {
    const id = e.currentTarget.dataset.id;
    const faqs = this.data.faqs.map(f => {
      if (f.id === id) return { ...f, expanded: !f.expanded };
      return f;
    });
    this.setData({ faqs });
  },

  /**
   * 联系客服方式
   */
  onTapContact(e) {
    const action = e.currentTarget.dataset.action;
    if (action === 'online') {
      // 打开模拟客服对话
      this._openCustomerService();
    } else if (action === 'email') {
      wx.setClipboardData({
        data: 'feedback@zhiji.app',
        success: () => wx.showToast({ title: '邮箱已复制', icon: 'success' }),
      });
    } else if (action === 'community') {
      wx.showModal({
        title: '加入用户群',
        content: '请添加微信 Zhiji_Helper，备注"加入用户群"即可。',
        showCancel: false,
        confirmText: '知道了',
      });
    }
  },

  /**
   * mock 在线客服
   */
  _openCustomerService() {
    this.setData({
      showCustomerService: true,
      csMessages: [
        { role: 'ai', content: '你好，我是知记客服小助手，有什么可以帮您？', time: '刚刚' },
      ],
    });
  },

  onCsInput(e) {
    this.setData({ csInput: e.detail.value });
  },

  onCsSend() {
    const text = (this.data.csInput || '').trim();
    if (!text) return;

    const messages = this.data.csMessages.concat([
      { role: 'user', content: text, time: '刚刚' },
      { role: 'ai', content: '', time: '', loading: true },
    ]);
    this.setData({ csMessages: messages, csInput: '' });

    // mock 客服回复
    setTimeout(() => {
      const replies = [
        '感谢您的反馈！我们会尽快处理并在 1-3 个工作日内回复您。',
        '您遇到的问题我们已记录，技术团队会优先排查。',
        '建议您先尝试清除缓存后重新进入，如果问题仍然存在请再次联系我们。',
        '感谢您的建议！我们会将您的意见转达给产品团队。',
        '会员相关问题可以查看"帮助中心 > 常见问题"，大部分问题都能找到答案。',
      ];
      const reply = replies[Math.floor(Math.random() * replies.length)];
      const updated = this.data.csMessages.map(m => {
        if (m.loading) return { role: 'ai', content: reply, time: '刚刚' };
        return m;
      });
      this.setData({ csMessages: updated });
    }, 1500);
  },

  onCloseCs() {
    this.setData({ showCustomerService: false, csMessages: [], csInput: '' });
  },
});
