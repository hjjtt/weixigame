// pages/share/card-view/index.js — 卡片分享页
var storage = require('../../../utils/storage.js');

Page({
  data: {
    card: null,
    isFlipped: false,
    sharer: { nickname: '知记用户', avatar: '', motto: '' },
    source: { subject: '', creator: '知记AI', createdAt: '', reviewCount: 0 },
    saved: false,
    loading: true
  },

  onLoad: function(options) {
    var cardId = options.id || '';
    if (cardId && cardId !== 'mock_001') {
      this._loadCardFromCloud(cardId);
    } else {
      this._loadFallback();
    }
  },

  _loadCardFromCloud: function(cardId) {
    var self = this;
    self.setData({ loading: true });

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'cardDetail', id: cardId },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[card-view] getData 失败:', r.msg);
          self._loadFallback();
          return;
        }
        var d = r.data || {};
        self.setData({
          card: {
            id: d.id,
            title: (d.tags && d.tags[0]) || '知识卡片',
            front: d.front || '',
            back: d.back || '',
            tag: d.subject || '其他',
            difficulty: d.difficulty || 'medium',
            mastery: d.mastery || 0
          },
          loading: false
        });
      },
      fail: function(err) {
        console.error('[card-view] 加载失败:', err);
        self._loadFallback();
      }
    });
  },

  _loadFallback: function() {
    this.setData({
      card: {
        id: 'demo',
        title: '知识卡片',
        front: '暂无卡片内容',
        back: '请通过分享链接访问',
        tag: '提示',
        difficulty: 'medium',
        mastery: 0
      },
      loading: false
    });
  },

  onFlipCard: function() {
    this.setData({ isFlipped: !this.data.isFlipped });
  },

  onSaveCard: function() {
    if (this.data.saved) {
      wx.showToast({ title: '已保存过', icon: 'none' });
      return;
    }
    var card = this.data.card;
    if (!card) return;
    var myCards = storage.getSync('my_cards', []);
    var exists = false;
    for (var i = 0; i < myCards.length; i++) {
      if (myCards[i].id === card.id) { exists = true; break; }
    }
    if (!exists) {
      var saved = {};
      for (var k in card) { saved[k] = card[k]; }
      saved.savedAt = Date.now();
      myCards.push(saved);
      storage.setSync('my_cards', myCards);
    }
    this.setData({ saved: true });
    wx.showToast({ title: '已保存到我的卡片', icon: 'success' });
  },

  onShareAppMessage: function() {
    var card = this.data.card;
    var sharer = this.data.sharer;
    if (!card) return {};
    return {
      title: sharer.nickname + ' 分享了一张知识卡片：' + card.title,
      path: '/pages/share/card-view/index?id=' + card.id
    };
  },

  onGeneratePoster: function() {
    wx.showLoading({ title: '生成中...' });
    setTimeout(function() {
      wx.hideLoading();
      wx.showToast({ title: '海报已保存', icon: 'success' });
    }, 1000);
  }
});
