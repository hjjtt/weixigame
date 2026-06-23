/**
 * 知识卡片详情页
 * @description 正面问题 / 点击翻转 / 背面答案+关键术语 / 上一张下一张 / 收藏 分享 标记
 */
var storage = require('../../../utils/storage.js');

Page({
  data: {
    cards: [],
    currentIndex: 0,
    current: {},
    flipped: false,
    fav: false,
    marked: false,
    loading: true,
    showShare: false,
    showMarkDialog: false,
    markType: 'unknown'
  },

  onLoad: function(options) {
    var self = this;
    self._options = options || {};
    self._loadCards();
  },

  _loadCards: function() {
    var self = this;
    var subjectColors = {
      '数学': '#4A90E2', '英语': '#10B981', '物理': '#F59E0B',
      '化学': '#EC4899', '语文': '#F97316', '生物': '#84CC16',
      '历史': '#CD853F', '地理': '#14B8A6', '政治': '#8B5CF6'
    };
    var _ = wx.cloud.database().command;
    wx.cloud.database().collection('cards')
      .where({ isDeleted: _.neq(true) })
      .orderBy('createTime', 'desc')
      .limit(100)
      .get({
        success: function(res) {
          var list = (res.data || []).map(function(c) {
            var tag = (c.tags && c.tags[0]) || c.subject || '其他';
            return {
              id: c._id,
              subject: tag,
              color: subjectColors[tag] || '#9CA3AF',
              front: c.front || c.title || '',
              back: c.back || c.summary || '',
              terms: c.terms || c.tags || []
            };
          });
          if (list.length === 0) {
            list = [{ id: 'empty', subject: '提示', color: '#9CA3AF',
              front: '暂无卡片', back: '请先在学习中心创建知识卡片', terms: [] }];
          }
          var idx = 0;
          var opts = self._options;
          if (opts.id) {
            for (var i = 0; i < list.length; i++) {
              if (list[i].id === opts.id) { idx = i; break; }
            }
          } else if (opts.index) {
            idx = parseInt(opts.index, 10) || 0;
          }
          if (idx >= list.length) idx = 0;
          self.setData({ cards: list, currentIndex: idx, loading: false });
          self._loadCurrent();
        },
        fail: function(err) {
          console.error('[card-detail] 加载失败:', err);
          self.setData({ loading: false });
          wx.showToast({ title: '加载卡片失败', icon: 'none' });
        }
      });
  },

  _loadCurrent: function() {
    var c = this.data.cards[this.data.currentIndex];
    if (!c) return;
    var favs = storage.getSync('fav_cards', {}) || {};
    var marks = storage.getSync('mark_cards', {}) || {};
    this.setData({
      current: c,
      fav: !!favs[c.id],
      marked: !!marks[c.id],
      flipped: false
    });
  },

  onFlip: function() {
    this.setData({ flipped: !this.data.flipped });
  },

  onFav: function() {
    var id = this.data.current.id;
    var favs = storage.getSync('fav_cards', {}) || {};
    favs[id] = !favs[id];
    storage.setSync('fav_cards', favs);
    this.setData({ fav: !!favs[id] });
    wx.showToast({ title: favs[id] ? '已收藏' : '已取消收藏', icon: 'none' });
  },

  onShare: function() { this.setData({ showShare: true }); },
  onCloseShare: function() { this.setData({ showShare: false }); },
  onShareApp: function() {
    this.setData({ showShare: false });
    wx.showToast({ title: '已分享给好友', icon: 'success' });
  },
  onShareTimeline: function() {
    this.setData({ showShare: false });
    wx.showToast({ title: '已分享到朋友圈', icon: 'success' });
  },
  onSavePoster: function() {
    this.setData({ showShare: false });
    wx.showToast({ title: '海报已保存', icon: 'success' });
  },

  onMarkTap: function(e) {
    this.setData({ showMarkDialog: true, markType: e.currentTarget.dataset.type });
  },
  onMarkCancel: function() { this.setData({ showMarkDialog: false }); },
  onMarkConfirm: function() {
    var id = this.data.current.id;
    var marks = storage.getSync('mark_cards', {}) || {};
    var type = this.data.markType;
    marks[id] = type;
    storage.setSync('mark_cards', marks);
    this.setData({ marked: true, showMarkDialog: false });
    wx.showToast({ title: type === 'unknown' ? '已标记为不会' : '已加入复习', icon: 'none' });
  },

  onPrev: function() {
    var len = this.data.cards.length;
    var idx = (this.data.currentIndex - 1 + len) % len;
    this.setData({ currentIndex: idx });
    this._loadCurrent();
  },
  onNext: function() {
    var len = this.data.cards.length;
    var idx = (this.data.currentIndex + 1) % len;
    this.setData({ currentIndex: idx });
    this._loadCurrent();
  },

  onShareAppMessage: function() {
    var c = this.data.current;
    return { title: c.front, path: '/pages/study/card-detail/index?id=' + c.id };
  }
});
