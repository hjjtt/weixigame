/**
 * pages/me/login — 微信一键登录
 * Logo + 微信一键登录大按钮 + 隐私协议勾选
 */
const storage = require('../../../utils/storage.js');
const auth = require('../../../utils/auth.js');

Page({
  data: {
    agreed: false,
    showPrivacy: false,
    loading: false
  },

  onToggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  onViewUserAgreement() {
    wx.showModal({
      title: '用户协议',
      content: '知记 Zhiji 用户协议\n\n1. 协议双方\n2. 服务内容\n3. 用户行为规范\n4. 隐私保护\n5. 协议变更',
      showCancel: false,
      confirmText: '我知道了'
    });
  },

  onViewPrivacy() {
    wx.showModal({
      title: '隐私政策',
      content: '知记 Zhiji 隐私政策\n\n1. 信息收集\n2. 信息使用\n3. 信息存储\n4. 信息共享\n5. 您的权利',
      showCancel: false,
      confirmText: '我知道了'
    });
  },

  onWechatLogin: function() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并同意协议', icon: 'none' });
      return;
    }
    if (this.data.loading) return;
    this.setData({ loading: true });
    var self = this;

    auth.login().then(function(result) {
      self.setData({ loading: false });
      wx.showToast({ title: '登录成功', icon: 'success' });
      setTimeout(function() {
        wx.reLaunch({ url: '/pages/home/index/index' });
      }, 600);
    }).catch(function(e) {
      self.setData({ loading: false });
      console.error('[login] 登录失败:', e);
      wx.showToast({ title: (e && e.message) || '登录失败，请重试', icon: 'none' });
    });
  },

  onCancel() {
    wx.navigateBack({ delta: 1 });
  }
});
