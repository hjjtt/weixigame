// pages/ai/history/index.js
// AI 对话历史页：从本地 storage 加载（chat 页保存的），无 mock 数据
var storage = require('../../../utils/storage.js');
var format = require('../../../utils/format.js');

Page({
  data: {
    keyword: '',
    history: [],
    groups: [],
    showDeleteDialog: false,
    deleteId: '',
    deleteTitle: ''
  },

  onLoad: function() {
    this._loadHistory();
  },

  onShow: function() {
    this._loadHistory();
  },

  _loadHistory: function() {
    var realList = storage.getSync('ai_recent_chats') || [];
    var sorted = realList.slice().sort(function(a, b) {
      return (b.updateTime || 0) - (a.updateTime || 0);
    });
    this.setData({ history: sorted });
    this._buildGroups(sorted, this.data.keyword);
  },

  _buildGroups: function(list, keyword) {
    var kw = (keyword || '').trim().toLowerCase();
    var filtered = kw
      ? list.filter(function(i) {
          return (i.title || '').toLowerCase().indexOf(kw) >= 0
              || (i.lastMessage || '').toLowerCase().indexOf(kw) >= 0;
        })
      : list;

    var groups = {};
    var self = this;
    filtered.forEach(function(item) {
      var dateLabel = self._dateLabel(item.updateTime);
      if (!groups[dateLabel]) groups[dateLabel] = [];
      var d = new Date(item.updateTime);
      var timeText = '';
      if (Date.now() - (item.updateTime || 0) < 86400000) {
        var h = d.getHours();
        var m = d.getMinutes();
        timeText = (h < 10 ? '0' + h : '' + h) + ':' + (m < 10 ? '0' + m : '' + m);
      } else {
        timeText = format.formatTime(item.updateTime).split(' ')[0];
      }
      var enriched = {};
      for (var k in item) { enriched[k] = item[k]; }
      enriched.timeText = timeText;
      groups[dateLabel].push(enriched);
    });

    var order = ['今天', '昨天', '本周', '本月', '更早'];
    var keys = Object.keys(groups);
    keys.sort(function(a, b) { return order.indexOf(a) - order.indexOf(b); });
    var result = keys.map(function(k) { return { date: k, items: groups[k] }; });
    this.setData({ groups: result });
  },

  _dateLabel: function(ts) {
    if (!ts) return '更早';
    var today = new Date();
    var d = new Date(ts);
    var diffDay = Math.floor((today.setHours(0,0,0,0) - d.setHours(0,0,0,0)) / 86400000);
    if (diffDay <= 0) return '今天';
    if (diffDay === 1) return '昨天';
    if (diffDay < 7) return '本周';
    if (diffDay < 30) return '本月';
    return '更早';
  },

  onSearchInput: function(e) {
    var keyword = e.detail.value;
    this.setData({ keyword: keyword });
    this._buildGroups(this.data.history, keyword);
  },

  onClearSearch: function() {
    this.setData({ keyword: '' });
    this._buildGroups(this.data.history, '');
  },

  onTapItem: function(e) {
    var id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/ai/chat/index?id=' + id });
  },

  onLongPressItem: function(e) {
    this.setData({
      showDeleteDialog: true,
      deleteId: e.currentTarget.dataset.id,
      deleteTitle: e.currentTarget.dataset.title || ''
    });
  },

  onCancelDelete: function() {
    this.setData({ showDeleteDialog: false, deleteId: '', deleteTitle: '' });
  },

  onConfirmDelete: function() {
    var id = this.data.deleteId;
    var sessions = storage.getSync('ai_sessions') || {};
    if (sessions[id]) {
      delete sessions[id];
      storage.setSync('ai_sessions', sessions);
    }
    var list = (storage.getSync('ai_recent_chats') || []).filter(function(i) { return i.id !== id; });
    storage.setSync('ai_recent_chats', list);

    this.setData({ showDeleteDialog: false, deleteId: '', deleteTitle: '' });
    wx.showToast({ title: '已删除', icon: 'success' });
    this._loadHistory();
  },

  onNewChat: function() {
    wx.navigateTo({ url: '/pages/ai/chat/index' });
  },

  onBack: function() {
    wx.navigateBack();
  }
});
