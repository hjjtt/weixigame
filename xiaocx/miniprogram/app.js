/**
 * 知记 Zhiji - 小程序入口
 * DEV_MODE = true  → 纯 mock，不调云函数（省额度）
 * DEV_MODE = false → 尝试云开发登录
 */
const storage = require('./utils/storage.js');

// ⬇️ 开发阶段设 true，需要测试云函数时改 false
const DEV_MODE = false;

const MOCK_USER = {
  _id: 'mock_001', nickname: '小明同学', avatarUrl: '',
  role: 'user', isProfileCompleted: true, totalCards: 28, streakDays: 7
};

App({
  globalData: {
    userInfo: null, token: '', openid: '',
    isLogged: false, isAdmin: false, mockMode: true,
    cloudEnv: 'cloud1-d0gqse69u309b1cfc',
    hasAgreedPrivacy: false
  },
  _observers: [],

  onLaunch() {
    console.log('[App] 启动');
    try {
      const agreed = wx.getStorageSync('hasAgreedPrivacy');
      if (agreed) this.globalData.hasAgreedPrivacy = true;
    } catch (e) {}
    this._setupPrivacyHandler();
    if (DEV_MODE) {
      this._mockLogin();
      console.log('[App] DEV_MODE 跳过云函数调用');
    } else {
      this._tryCloud(15000);
    }
  },

  /**
   * 微信官方隐私授权接口对接
   * 文档：https://developers.weixin.qq.com/miniprogram/dev/framework/user-privacy/
   */
  _setupPrivacyHandler() {
    if (typeof wx.onNeedPrivacyAuthorization !== 'function') return;
    wx.onNeedPrivacyAuthorization((resolve, eventInfo) => {
      console.log('[App] 触发隐私授权', eventInfo);
      // 用全局事件通知当前页面弹出自定义隐私弹窗
      const pages = getCurrentPages();
      const top = pages[pages.length - 1];
      const modal = top && top.selectComponent && top.selectComponent('#privacyModal');
      if (modal && typeof modal.show === 'function') {
        modal.show();
        // 把 resolve 挂到 modal 上，用户点同意/拒绝时调用
        modal._privacyResolve = resolve;
      } else if (typeof wx.requirePrivacyAuthorize === 'function') {
        // 当前页没有 privacy-modal：用官方弹窗兜底
        wx.requirePrivacyAuthorize({
          success: function() {
            wx.setStorageSync('hasAgreedPrivacy', true);
            resolve({ event: 'agree', buttonId: '' });
          },
          fail: function() {
            resolve({ event: 'disagree', buttonId: '' });
          }
        });
      } else {
        // 极低版本兜底
        resolve({ event: 'agree', buttonId: '' });
      }
    });
  },

  _mockLogin() {
    this.globalData.mockMode = true;
    this.globalData.openid = 'mock_openid';
    this.globalData.token = 'mock_token';
    // 不自动存储登录态，让用户先进入登录页
    // this._applyUser(MOCK_USER);
    console.log('[App] MOCK 模式（未登录）');
  },

  async _tryCloud() {
    if (!wx.cloud) return;
    try {
      wx.cloud.init({ env: this.globalData.cloudEnv, traceUser: true });
    } catch (e) {
      this._mockLogin();
      return;
    }
    return new Promise((resolve) => {
      wx.cloud.callFunction({
        name: 'login',
        success: (res) => {
          if (res && res.result && res.result.data) {
            const { token, openid, userInfo } = res.result.data;
            this.globalData.mockMode = false;
            this.globalData.token = token;
            this.globalData.openid = openid;
            this._applyUser(userInfo);
            storage.setEncrypt('zhiji_token', token);
            console.log('[App] 云开发登录成功');
          } else {
            this._mockLogin();
          }
          resolve();
        },
        fail: (err) => {
          this._mockLogin();
          console.log('[App] 云开发不可用，保持 MOCK:', err.errMsg || err.message || '');
          resolve();
        }
      });
    });
  },

  _applyUser(u) {
    this.globalData.userInfo = u;
    this.globalData.isLogged = !!(u && u.isProfileCompleted);
    this.globalData.isAdmin = !!(u && u.role === 'admin');
    this._observers.forEach(o => { try { o(u) } catch (e) {} });
  },

  addUserInfoObserver(cb) {
    if (typeof cb === 'function') cb(this.globalData.userInfo);
    return () => {};
  },

  notifyUserInfoChange(u) {
    this._applyUser(u);
  }
});
