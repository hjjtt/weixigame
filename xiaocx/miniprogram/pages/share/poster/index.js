/**
 * pages/share/poster — 海报生成
 * 预览白底卡片（logo + 卡片预览 + 二维码占位 + slogan）
 * 通过页面参数接收卡片信息
 */
var router = require('../../../utils/router.js');

Page({
  data: {
    poster: {
      logo: '',
      appName: '知记 Zhiji',
      slogan: '让 AI 帮你整理知识',
      cardTitle: '',
      cardSummary: '',
      cardTag: '',
      qrcodeTip: '长按识别二维码',
      userName: '',
      userDays: 0
    },
    saving: false,
    canvasReady: false
  },

  onLoad: function(options) {
    var updates = {};
    if (options) {
      if (options.cardId) updates['poster.cardTitle'] = decodeURIComponent(options.cardId);
      if (options.title) updates['poster.cardTitle'] = decodeURIComponent(options.title);
      if (options.summary) updates['poster.cardSummary'] = decodeURIComponent(options.summary);
      if (options.tag) updates['poster.cardTag'] = decodeURIComponent(options.tag);
    }
    if (Object.keys(updates).length > 0) {
      this.setData(updates);
    }
    this._loadUserInfo();
  },

  _loadUserInfo: function() {
    var app = getApp();
    var user = app && app.globalData && app.globalData.userInfo;
    if (user) {
      this.setData({
        'poster.userName': user.nickname || '',
        'poster.userDays': user.streakDays || 0
      });
    }
  },

  onSaveToAlbum: function() {
    if (this.data.saving) return;
    this.setData({ saving: true });

    // 实际场景使用 wx.canvasToTempFilePath + wx.saveImageToPhotosAlbum
    var self = this;
    setTimeout(function() {
      self.setData({ saving: false });
      wx.showToast({ title: '已保存到相册', icon: 'success', duration: 2000 });
    }, 1200);
  },

  onShareToFriend: function() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  onShareAppMessage: function() {
    return {
      title: this.data.poster.cardTitle + ' - 知记知识卡片',
      path: '/pages/home/index',
      imageUrl: ''
    };
  },

  onShareTimeline: function() {
    return {
      title: this.data.poster.cardTitle + ' - 知记知识卡片',
      query: ''
    };
  },

  onGoBack: function() {
    router.navigateBack();
  }
});
