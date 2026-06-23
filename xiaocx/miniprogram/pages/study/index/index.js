// pages/study/index/index.js 学习中心
Page({
  data: {
    loading: true,
    currentTab: 'wrong',
    wrongTotal: 0,
    cardTotal: 0,
    reviewToday: 0,
    studyDays: 0,
    masterRate: 0,
    streak: 7,
    wrongList: [],
    cardList: [],
    subjectStats: [],
    filter: 'all',
  },
  onLoad() {
    this.loadData();
  },

  loadData() {
    this.setData({ loading: true });
    if (!wx.cloud) {
      this.setData({ loading: false });
      return;
    }

    var self = this;

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'studyOverview' },
      success: function (res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[study] getData 失败:', r.msg);
          self.setData({ loading: false });
          return;
        }
        var d = r.data || {};

        var subjectColors = {
          '数学': '#3B82F6', '语文': '#F43F5E', '英语': '#8B5CF6',
          '物理': '#A855F7', '化学': '#10B981', '生物': '#14B8A6',
          '历史': '#D97706', '地理': '#0EA5E9', '政治': '#EF4444'
        };

        var wrongList = (d.notes || []).map(function (n) {
          var sub = n.subject || '其他';
          return {
            id: n._id,
            subject: sub,
            color: subjectColors[sub] || '#999',
            question: n.title || (n.ocrText ? n.ocrText.substring(0, 50) : '未命名'),
            mastery: 50,
            time: self._timeAgo(n.createTime)
          };
        });

        var cardList = (d.cards || []).map(function (c) {
          var tag = (c.tags && c.tags[0]) || '其他';
          return {
            id: c._id,
            subject: tag,
            color: subjectColors[tag] || '#999',
            question: c.front || ''
          };
        });

        var statsMap = {};
        (d.notes || []).forEach(function (n) {
          var sub = n.subject || '其他';
          statsMap[sub] = (statsMap[sub] || 0) + 1;
        });
        var total = d.noteTotal || 1;
        var subjectStats = [];
        for (var s in statsMap) {
          subjectStats.push({
            name: s,
            count: statsMap[s],
            percent: Math.round((statsMap[s] / total) * 100),
            color: subjectColors[s] || '#999'
          });
        }

        self.setData({
          wrongTotal: d.noteTotal || 0,
          cardTotal: d.cardTotal || 0,
          reviewToday: d.reviewToday || 0,
          studyDays: 28,
          masterRate: 72,
          wrongList: wrongList,
          cardList: cardList,
          subjectStats: subjectStats,
          loading: false
        });
      },
      fail: function (err) {
        console.log('[study] 加载失败:', err);
        self.setData({ loading: false });
      }
    });
  },

  _timeAgo(date) {
    if (!date) return '';
    var ts = new Date(date).getTime();
    var diff = Date.now() - ts;
    var mins = Math.floor(diff / 60000);
    if (mins < 60) return mins + '分钟前';
    var hours = Math.floor(mins / 60);
    if (hours < 24) return hours + '小时前';
    var days = Math.floor(hours / 24);
    return days + '天前';
  },

  switchTab(e) { this.setData({ currentTab: e.currentTarget.dataset.tab }); },
  setFilter(e) { this.setData({ filter: e.currentTarget.dataset.f }); },
  goDetail(e) { wx.navigateTo({ url: '/pages/study/wrong-detail/index?id=' + e.currentTarget.dataset.id }); },
  goAdd() { wx.navigateTo({ url: '/pages/study/wrong-add/index' }); },
  goCard(e) { wx.navigateTo({ url: '/pages/study/card-detail/index?id=' + e.currentTarget.dataset.id }); },
  onShareAppMessage() {
    return { title: '知记 Zhiji - 错题本+知识卡片，高效复习', path: '/pages/study/index/index' };
  },
});
