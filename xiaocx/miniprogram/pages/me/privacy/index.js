// pages/me/privacy/index.js
// 隐私协议页
// 用户协议全文（3段示例）/ 隐私政策 / 撤回授权 / 版本号
// ⚠️ storage key 统一为 hasAgreedPrivacy（与 app.js / 首页弹窗保持一致）
const storage = require('../../../utils/storage.js');

const app = getApp();

Page({
  data: {
    // 当前 tab
    activeTab: 0, // 0=用户协议, 1=隐私政策

    // 用户协议内容（3 段示例）
    userAgreement: [
      {
        title: '第一条 总则',
        content: '欢迎使用"知记"应用程序（以下简称"本应用"）。本应用由知记团队开发并运营，旨在为用户提供 AI 辅助学习与知识管理服务。请您在使用本应用前，仔细阅读并充分理解本协议各条款。您点击"同意"或开始使用本应用，即视为您已阅读并同意接受本协议的全部条款和条件。如果您对本协议的任何条款有异议，请勿使用本应用。本协议构成您使用本应用的基本前提和基础，本协议的任何修改、更新将在应用内公告，公告后即生效。'
      },
      {
        title: '第二条 服务内容',
        content: '本应用提供的主要服务包括但不限于：（一）AI 对话与问答：基于大语言模型为用户提供学科解答、知识讲解、翻译、写作等服务；（二）笔记总结：利用 AI 技术帮助用户提取和整理笔记要点，生成结构化知识内容；（三）知识卡片：将学习内容转化为问答形式的复习卡片，辅助记忆和复习；（四）拍题解析：通过图像识别与 AI 分析，帮助用户理解和解答学科题目。本应用提供的 AI 回答仅作为学习参考，不构成专业建议。用户应自行判断 AI 输出内容的准确性，并在必要时向专业人士咨询。'
      },
      {
        title: '第三条 用户行为规范',
        content: '用户在使用本应用时，应遵守中华人民共和国相关法律法规及本协议的各项规定，不得利用本应用从事以下行为：（一）发布、传输含有违反国家法律法规、危害国家安全、泄露国家秘密、颠覆国家政权、破坏国家统一等内容的信息；（二）侵犯他人知识产权、商业秘密及其他合法权益；（三）利用本应用生成虚假信息、误导性内容或用于学术不端行为（如直接将 AI 生成内容作为自己的作业提交）；（四）对本应用进行反向工程、反向汇编、反向编译或以其他方式尝试获取本应用的源代码；（五）利用自动化程序批量调用本应用接口，影响本应用正常运行。违反上述规范的用户，本应用有权视情节轻重采取警告、限制功能、暂停或终止服务等措施。'
      }
    ],

    // 隐私政策
    privacyPolicy: [
      {
        title: '信息收集',
        content: '我们可能收集以下信息：（一）您主动提供的信息，如注册信息、学习记录；（二）您使用 AI 服务时输入的文字和图片内容；（三）设备信息、日志信息等技术数据。'
      },
      {
        title: '信息使用',
        content: '我们收集的信息将用于：（一）提供和改进本应用的各项服务；（二）优化 AI 模型的回答质量（已做匿名化处理）；（三）保障应用安全和预防欺诈。'
      },
      {
        title: '信息存储与保护',
        content: '您的数据将存储在安全的服务器中，我们采用加密传输、访问控制等技术手段保护您的信息安全。未经您的同意，我们不会向第三方披露您的个人信息，法律法规规定的除外。'
      }
    ],

    // 授权状态
    authGranted: true,
    showRevokeDialog: false,

    // 版本
    version: 'v1.0.0',
    buildDate: '2026-06-15',
  },

  onLoad() {
    // 统一读 hasAgreedPrivacy，默认未同意时显示「未授权」
    const auth = wx.getStorageSync('hasAgreedPrivacy');
    this.setData({ authGranted: auth === true });
  },

  /**
   * 切换 tab
   */
  onSwitchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: Number(tab) });
  },

  /**
   * 撤回授权
   */
  onShowRevokeDialog() {
    this.setData({ showRevokeDialog: true });
  },

  onCancelRevoke() {
    this.setData({ showRevokeDialog: false });
  },

  onConfirmRevoke() {
    // 统一 key + 同步 globalData（首页 onShow 会重新读 storage 弹窗）
    wx.setStorageSync('hasAgreedPrivacy', false);
    if (app && app.globalData) app.globalData.hasAgreedPrivacy = false;
    this.setData({ authGranted: false, showRevokeDialog: false });
    wx.showToast({ title: '已撤回授权，下次启动将重新弹窗', icon: 'none' });
  },

  /**
   * 重新授权
   */
  onGrantAuth() {
    wx.setStorageSync('hasAgreedPrivacy', true);
    if (app && app.globalData) app.globalData.hasAgreedPrivacy = true;
    this.setData({ authGranted: true });
    wx.showToast({ title: '已重新授权', icon: 'success' });
  },

  /**
   * 复制协议文本
   */
  onCopyAgreement() {
    const sections = this.data.activeTab === 0 ? this.data.userAgreement : this.data.privacyPolicy;
    const title = this.data.activeTab === 0 ? '知记用户协议' : '知记隐私政策';
    const text = title + '\n\n' + sections.map(s => s.title + '\n' + s.content).join('\n\n');
    wx.setClipboardData({
      data: text,
      success: () => wx.showToast({ title: '已复制到剪贴板', icon: 'success' }),
    });
  },
});
