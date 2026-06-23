/**
 * 学习记录页
 * @description 时间轴样式，按日分组，从云端加载笔记和复习记录
 */
var formatUtil = require('../../../utils/format.js');

Page({
  data: {
    timeline: [],
    loading: true
  },

  onLoad: function() {
    this.loadRecords();
  },

  loadRecords: function() {
    var self = this;
    self.setData({ loading: true });

    var subjectColors = {
      '数学': '#4A90E2', '英语': '#10B981', '物理': '#F59E0B',
      '化学': '#EC4899', '语文': '#F97316', '生物': '#84CC16',
      '历史': '#CD853F', '地理': '#14B8A6', '政治': '#8B5CF6'
    };

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'studyRecords' },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[record] getData 失败:', r.msg);
          self.setData({ loading: false });
          return;
        }
        var notes = r.data && r.data.notes || [];
        var reviews = r.data && r.data.reviews || [];

        // 合并为统一记录列表
        var allRecords = [];
        notes.forEach(function(n) {
          allRecords.push({
            content: n.title || (n.ocrText ? n.ocrText.substring(0, 60) : '笔记'),
            subject: n.subject || '其他',
            color: subjectColors[n.subject] || '#9CA3AF',
            time: n.createTime,
            type: 'note'
          });
        });
        reviews.forEach(function(l) {
          allRecords.push({
            content: '复习卡片 ' + (l.cardId || '').substring(0, 8),
            subject: l.subject || '复习',
            color: subjectColors[l.subject] || '#95A5A6',
            time: l.createTime,
            type: 'review'
          });
        });

        // 按时间倒序
        allRecords.sort(function(a, b) {
          return new Date(b.time).getTime() - new Date(a.time).getTime();
        });

        // 按日期分组
        var dayMap = {};
        var weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        allRecords.forEach(function(rec) {
          var dt = new Date(rec.time);
          var mm = formatUtil.formatDate(dt, 'MM');
          var dd = formatUtil.formatDate(dt, 'dd');
          var dateKey = mm + '/' + dd;

          if (!dayMap[dateKey]) {
            var today = new Date();
            var todayStr = formatUtil.formatDate(today, 'MM') + '/' + formatUtil.formatDate(today, 'dd');
            var yesterday = new Date(today.getTime() - 86400000);
            var yesterdayStr = formatUtil.formatDate(yesterday, 'MM') + '/' + formatUtil.formatDate(yesterday, 'dd');
            var dateDesc = dateKey;
            if (dateKey === todayStr) dateDesc = '今天';
            else if (dateKey === yesterdayStr) dateDesc = '昨天';

            dayMap[dateKey] = {
              dateLabel: dateKey,
              dateDesc: dateDesc,
              weekday: weekdayNames[dt.getDay()],
              records: [],
              totalDuration: 0
            };
          }
          var hours = dt.getHours();
          var mins = dt.getMinutes();
          rec.timeStr = (hours < 10 ? '0' + hours : '' + hours) + ':' + (mins < 10 ? '0' + mins : '' + mins);
          rec.duration = 15;
          dayMap[dateKey].records.push(rec);
          dayMap[dateKey].totalDuration += rec.duration;
        });

        // 转为数组，取最近7天
        var days = [];
        var keys = Object.keys(dayMap).sort().reverse();
        for (var i = 0; i < Math.min(7, keys.length); i++) {
          days.push(dayMap[keys[i]]);
        }

        self.setData({ timeline: days, loading: false });
      },
      fail: function(err) {
        console.error('[record] 加载失败:', err);
        self.setData({ loading: false });
      }
    });
  },

  onPullDownRefresh: function() {
    this.loadRecords();
    wx.stopPullDownRefresh();
  },

  onRecordTap: function(e) {
    var dateIdx = e.currentTarget.dataset.dateidx;
    var recIdx = e.currentTarget.dataset.recidx;
    var day = this.data.timeline[dateIdx];
    if (!day) return;
    var rec = day.records[recIdx];
    if (!rec) return;
    wx.showModal({ title: rec.subject, content: rec.content, showCancel: false });
  }
});
