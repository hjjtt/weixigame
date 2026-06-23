// pages/study/wrong-detail/index.js
// 错题详情：题目图片、答案、AI解析、相似题、收藏/分享/掌握度
var config = require('../../../utils/config.js');
var SUBJECTS = config.SUBJECTS;
var MASTERY = config.MASTERY;
var router = require('../../../utils/router.js');

Page({
  data: {
    id: '',
    detail: null,
    subjectName: '',
    subjectColor: '',
    masteryOptions: [],
    masteryIndex: 0,
    collected: false,
    loading: true,
    showShareCard: false,
    shareData: {}
  },

  onLoad: function(options) {
    var masteryOptions = MASTERY.map(function(m) { return m.label; });
    this.setData({ masteryOptions: masteryOptions });
    if (options && options.id) {
      this.setData({ id: options.id });
      this.loadDetail(options.id);
    }
  },

  loadDetail: function(id) {
    var self = this;
    self.setData({ loading: true });

    var subjectColors = {
      '数学': '#3D7BFF', '语文': '#E85D75', '英语': '#54A0FF',
      '物理': '#A55EEA', '化学': '#26AD66', '生物': '#2BCBBA',
      '历史': '#CD853F', '地理': '#5F9EA0', '政治': '#DC143C'
    };

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'wrongDetail', id: id },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[wrong-detail] getData 失败:', r.msg);
          self.setData({ loading: false });
          wx.showToast({ title: '加载失败', icon: 'none' });
          return;
        }
        var d = r.data || {};
        var subj = d.subject || '其他';
        self.setData({
          detail: d,
          subjectName: subj,
          subjectColor: subjectColors[subj] || '#3D7BFF',
          masteryIndex: (d.mastery || 1) - 1,
          collected: false,
          loading: false
        });
      },
      fail: function(err) {
        console.error('[wrong-detail] 加载失败:', err);
        self.setData({ loading: false });
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
  },

  onMasteryChange: function(e) {
    var idx = e.detail.value;
    this.setData({ masteryIndex: idx });
    wx.showToast({ title: '已更新为' + MASTERY[idx].label, icon: 'none' });
  },

  onToggleCollect: function() {
    var collected = !this.data.collected;
    this.setData({ collected: collected });
    wx.showToast({ title: collected ? '已收藏' : '已取消收藏', icon: 'none' });
  },

  onShare: function() {
    var detail = this.data.detail;
    if (!detail) return;
    this.setData({
      showShareCard: true,
      shareData: {
        title: (detail.question || '').slice(0, 20) + '...',
        content: '正确答案：' + (detail.correctAnswer || '').slice(0, 40),
        tag: this.data.subjectName,
        cover: ''
      }
    });
  },

  onCloseShare: function() { this.setData({ showShareCard: false }); },
  onShareApp: function() {
    this.setData({ showShareCard: false });
    wx.showToast({ title: '分享成功', icon: 'success' });
  },
  onSaveShare: function() { this.setData({ showShareCard: false }); },

  onMarkMastered: function() {
    this.setData({ masteryIndex: 4 });
    wx.showToast({ title: '已标记为精通', icon: 'success' });
  },

  onSimilarTap: function(e) {
    wx.showToast({ title: '查看相似题', icon: 'none' });
  },

  onShowSteps: function() {}
});
