/**
 * 学习统计页
 * @description 周期切换、数据卡片、纯 CSS 饼图、柱状图、条形图
 */
var formatUtil = require('../../../utils/format.js');

Page({
  data: {
    periodTabs: [
      { key: 'week', name: '本周' },
      { key: 'month', name: '本月' },
      { key: 'all', name: '全部' }
    ],
    activePeriod: 'week',
    statCards: [],
    pieData: [],
    pieStyle: '',
    barChart: [],
    masteryData: [],
    loading: true
  },

  onLoad: function() {
    this.loadStats();
  },

  onPeriodChange: function(e) {
    var key = e.currentTarget.dataset.key;
    if (key === this.data.activePeriod) return;
    this.setData({ activePeriod: key });
    this._renderStats(this._rawData, key);
  },

  loadStats: function() {
    var self = this;
    self.setData({ loading: true });

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'studyStats' },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[stats] getData 失败:', r.msg);
          self._loadFallback();
          return;
        }
        self._rawData = r.data || {};
        self._renderStats(self._rawData, self.data.activePeriod);
      },
      fail: function(err) {
        console.error('[stats] 加载失败:', err);
        self._loadFallback();
      }
    });
  },

  _renderStats: function(data, period) {
    if (!data) { this.setData({ loading: false }); return; }

    var periodData = data[period] || {};
    var reviewCount = periodData.reviewCount || 0;
    var streak = data.streak || 0;
    var totalCards = data.totalCards || 0;
    var totalNotes = data.totalNotes || 0;

    var statCards = [
      { label: '复习次数', value: reviewCount + ' 次', icon: '↻', color: '#10B981' },
      { label: '卡片总数', value: totalCards + '', icon: '🃏', color: '#4A90E2' },
      { label: '笔记总数', value: totalNotes + '', icon: '📝', color: '#F59E0B' },
      { label: '活跃天数', value: streak + ' 天', icon: '🔥', color: '#EF4444' }
    ];

    // 学科分布饼图
    var subjectColors = {
      '数学': '#4A90E2', '英语': '#10B981', '物理': '#6366F1',
      '化学': '#EC4899', '语文': '#F59E0B', '生物': '#84CC16',
      '历史': '#CD853F', '地理': '#14B8A6', '政治': '#8B5CF6', '其他': '#9CA3AF'
    };
    var dist = data.subjectDistribution || {};
    var total = 0;
    var k;
    for (k in dist) { total += dist[k]; }
    if (total === 0) total = 1;
    var pieData = [];
    for (k in dist) {
      pieData.push({ name: k, percent: Math.round((dist[k] / total) * 100), color: subjectColors[k] || '#9CA3AF' });
    }
    pieData.sort(function(a, b) { return b.percent - a.percent; });
    if (pieData.length > 5) {
      var top4 = pieData.slice(0, 4);
      var otherPct = 0;
      for (var i = 4; i < pieData.length; i++) { otherPct += pieData[i].percent; }
      top4.push({ name: '其他', percent: otherPct, color: '#9CA3AF' });
      pieData = top4;
    }
    var acc = 0;
    var conicParts = pieData.map(function(d) {
      var start = acc; acc += d.percent;
      return d.color + ' ' + start + '% ' + acc + '%';
    });
    var pieStyle = 'background: conic-gradient(' + conicParts.join(', ') + ');';

    // 掌握度分布
    var m = data.masteryDistribution || {};
    var mTotal = (m.excellent || 0) + (m.good || 0) + (m.fair || 0) + (m.weak || 0);
    if (mTotal === 0) mTotal = 1;
    var masteryData = [
      { level: 'excellent', label: '优秀（EF≥2.5）', count: m.excellent || 0, percent: Math.round(((m.excellent || 0) / mTotal) * 100), color: '#10B981' },
      { level: 'good', label: '良好（2.0-2.5）', count: m.good || 0, percent: Math.round(((m.good || 0) / mTotal) * 100), color: '#4A90E2' },
      { level: 'fair', label: '一般（1.5-2.0）', count: m.fair || 0, percent: Math.round(((m.fair || 0) / mTotal) * 100), color: '#F59E0B' },
      { level: 'weak', label: '薄弱（<1.5）', count: m.weak || 0, percent: Math.round(((m.weak || 0) / mTotal) * 100), color: '#EF4444' }
    ];

    this.setData({
      statCards: statCards,
      pieData: pieData,
      pieStyle: pieStyle,
      barChart: [],
      masteryData: masteryData,
      loading: false
    });
  },

  _loadFallback: function() {
    var statCards = [
      { label: '复习次数', value: '0 次', icon: '↻', color: '#10B981' },
      { label: '卡片总数', value: '0', icon: '🃏', color: '#4A90E2' },
      { label: '笔记总数', value: '0', icon: '📝', color: '#F59E0B' },
      { label: '活跃天数', value: '0 天', icon: '🔥', color: '#EF4444' }
    ];
    this.setData({
      statCards: statCards,
      pieData: [{ name: '暂无数据', percent: 100, color: '#E5E7EB' }],
      pieStyle: 'background: conic-gradient(#E5E7EB 0% 100%);',
      barChart: [],
      masteryData: [],
      loading: false
    });
  }
});
