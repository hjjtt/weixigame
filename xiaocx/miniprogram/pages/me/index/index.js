// pages/me/index/index.js 个人中心
var auth = require('../../../utils/auth.js');
var storage = require('../../../utils/storage.js');

var app = getApp();

Page({
  data: {
    loading: true,
    userInfo: { nickname: '学习者', avatarUrl: '' },
    stats: { days: 0, streak: 0, wrongs: 0, cards: 0 },
    menuList: [
      { icon: 'me',       label: '个人信息', url: '/pages/me/profile/index' },
      { icon: 'chart',    label: '学习数据', url: '/pages/me/data/index' },
      { icon: 'crown',    label: '会员中心', url: '/pages/me/vip/index' },
      { icon: 'settings', label: '设置',     url: '/pages/me/settings/index' },
      { icon: 'question', label: '关于我们', url: '/pages/home/about/index' },
      { icon: 'message',  label: '反馈与帮助', url: '/pages/home/feedback/index' },
    ],
  },

  onLoad: function() {
    this._loadUserInfo();
  },

  onShow: function() {
    this._loadUserInfo();
    this._loadStats();
  },

  /** 加载用户信息 */
  _loadUserInfo: function() {
    var userInfo = app.globalData.userInfo || storage.getSync('zhiji_user_info');
    if (userInfo) {
      this.setData({
        userInfo: {
          nickname: userInfo.nickname || '学习者',
          avatarUrl: userInfo.avatarUrl || '',
          memberLevel: userInfo.memberLevel || 0
        },
        loading: false
      });
    } else {
      this.setData({ loading: false });
    }
  },

  /** 加载统计数据 */
  _loadStats: function() {
    var self = this;
    if (app.globalData.mockMode) {
      this.setData({ stats: { days: 28, streak: 7, wrongs: 86, cards: 132 } });
      return;
    }
    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'homeDashboard' },
      success: function(res) {
        if (res && res.result && res.result.code === 0) {
          var d = res.result.data;
          self.setData({
            stats: {
              days: d.streakDays || 0,
              streak: d.streakDays || 0,
              wrongs: d.noteCount || 0,
              cards: d.cardCount || 0
            }
          });
        }
      }
    });
  },

  /** 跳转页面 */
  goPage: function(e) {
    var url = e.currentTarget.dataset.url;
    wx.navigateTo({ url: url });
  },

  /** 跳转个人信息 */
  goProfile: function() {
    wx.navigateTo({ url: '/pages/me/profile/index' });
  },

  /** 退出登录 */
  logout: function() {
    wx.showModal({
      title: '确认退出',
      content: '退出后需要重新登录',
      success: function(res) {
        if (res.confirm) {
          auth.logout();
          wx.reLaunch({ url: '/pages/me/login/index' });
        }
      }
    });
  },

  onShareAppMessage: function() {
    return { title: '知记 Zhiji - AI 学习助手，记录你的成长', path: '/pages/me/index/index' };
  },
});
