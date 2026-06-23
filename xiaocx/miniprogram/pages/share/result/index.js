/**
 * pages/share/result — 分享结果
 * 成功/失败状态、奖励提示（金币）、返回首页
 */
var router = require('../../../utils/router.js');

Page({
  data: {
    status: 'success',
    reward: {
      coinCount: 10,
      totalCoins: 0,
      message: '分享成功，奖励已到账'
    },
    failReason: '分享取消或网络异常，请重试'
  },

  onLoad: function(options) {
    var status = (options && options.status) || 'success';
    var coinCount = (options && parseInt(options.coins, 10)) || 10;
    this.setData({
      status: status,
      'reward.coinCount': coinCount,
      'reward.message': status === 'success' ? '分享成功，奖励已到账' : '分享未完成'
    });
    if (status === 'success') {
      this._loadCoinTotal();
    }
  },

  _loadCoinTotal: function() {
    var self = this;
    wx.cloud.callFunction({
      name: 'getUserProfile',
      data: {},
      success: function(res) {
        var r = res.result || {};
        if (r.code === 0 && r.data) {
          self.setData({ 'reward.totalCoins': r.data.coins || 0 });
        }
      },
      fail: function() {}
    });
  },

  onRetryShare: function() {
    router.navigateBack();
  },

  onGoHome: function() {
    wx.switchTab({ url: '/pages/home/index' });
  }
});
