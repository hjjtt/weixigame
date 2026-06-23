/**
 * 知识卡片列表页
 * @description 标签筛选 + 瀑布流双列 + 下拉刷新（从云数据库加载）
 */
const storage = require('../../../utils/storage.js');

Page({
  data: {
    tabs: [
      { key: 'all', name: '全部' }
    ],
    activeTab: 'all',
    leftList: [],
    rightList: [],
    loading: true,
    refreshing: false,
    favorites: {}
  },

  onLoad: function(options) {
    var favs = storage.getSync('fav_cards', {}) || {};
    this.setData({ favorites: favs });
    // 如果传入了学科参数，设置为初始 tab
    if (options && options.subject) {
      this.setData({ activeTab: options.subject });
    }
    this.loadAll();
  },

  loadAll() {
    if (!wx.cloud) {
      this.setData({ loading: false });
      return;
    }
    var self = this;
    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'subjects' },
      success: function (res) {
        var r = res.result || {};
        if (r.code === 0 && r.data && r.data.subjects && r.data.subjects.length > 0) {
          var tabs = [{ key: 'all', name: '全部' }];
          r.data.subjects.forEach(function (s) {
            tabs.push({ key: s.key, name: s.name });
          });
          self.setData({ tabs: tabs });
        }
      },
      fail: function () {}
    });
    this.loadCards();
  },

  /** 从云函数加载卡片 */
  loadCards() {
    this.setData({ loading: true });
    if (!wx.cloud) {
      this.setData({ loading: false, refreshing: false });
      return;
    }

    var self = this;
    var subject = this.data.activeTab;
    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'cardList', subject: subject },
      success: function (res) {
        var r = res.result || {};
        if (r.code !== 0) {
          self.setData({ loading: false, refreshing: false });
          wx.stopPullDownRefresh();
          return;
        }
        var d = r.data || {};
        var all = (d.cards || []).map(function (card) {
          return {
            id: card.id,
            subject: card.subject || '其他',
            subjectName: card.subject || '其他',
            front: card.front || '',
            back: card.back || '',
            hint: card.hint || '',
            terms: card.tags || [],
            color: '#4A90E2',
            fav: false,
            ts: card.createTime || Date.now()
          };
        });

        var favs = self.data.favorites;
        all.forEach(function (it) { it.fav = !!favs[it.id]; });

        self.allCards = all;
        self.applyFilter();
        self.setData({ loading: false, refreshing: false });
        wx.stopPullDownRefresh();
      },
      fail: function (err) {
        console.log('[card-list] 加载失败:', err);
        self.setData({ loading: false, refreshing: false });
        wx.stopPullDownRefresh();
      }
    });
  },

  applyFilter() {
    // 云函数已按学科筛选，直接使用全部数据
    var list = this.allCards || [];

    var left = [], right = [];
    var lh = 0, rh = 0;
    list.forEach(function (card) {
      var h = 80 + (card.front.length + (card.terms ? card.terms.join('').length : 0)) * 2;
      if (lh <= rh) { left.push(card); lh += h; }
      else { right.push(card); rh += h; }
    });

    this.setData({ leftList: left, rightList: right });
  },

  onTabChange(e) {
    var key = e.currentTarget.dataset.key;
    if (key === this.data.activeTab) return;
    this.setData({ activeTab: key, loading: true });
    this.loadCards();
  },

  onCardTap(e) {
    var id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/study/card-detail/index?id=' + id });
  },

  onFavTap(e) {
    var id = e.currentTarget.dataset.id;
    e.stopPropagation && e.stopPropagation();
    var favs = {};
    for (var k in this.data.favorites) { favs[k] = this.data.favorites[k]; }
    favs[id] = !favs[id];
    storage.setSync('fav_cards', favs);
    var isFav = !!favs[id];
    var update = function (arr) {
      return arr.map(function (c) {
        if (c.id === id) return Object.assign({}, c, { fav: isFav });
        return c;
      });
    };
    this.setData({
      favorites: favs,
      leftList: update(this.data.leftList),
      rightList: update(this.data.rightList)
    });
    wx.showToast({ title: isFav ? '已收藏' : '已取消', icon: 'none' });
  },

  onNoop() {},

  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.loadCards();
  },

  onReachBottom() {}
});
