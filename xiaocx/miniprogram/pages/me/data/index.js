/**
 * pages/me/data — 数据总览
 * 学习天数日历 / 学科错题柱状图 / 掌握度分布 / AI使用次数 / 趋势折线图
 */
const config = require('../../../utils/config.js');
const format = require('../../../utils/format.js');

Page({
  data: {
    // 概览
    summary: {
      totalDays: 28,      // 累计学习天数
      streakDays: 7,      // 连续打卡
      totalMinutes: 1450, // 累计时长（分钟）
      aiUsed: 86          // AI 使用次数
    },
    // 日历：当前月
    calendar: [],         // 网格：{ day, hasStudy, minutes }
    monthLabel: '',
    // 学科错题柱状图
    subjectErrors: [],    // [{ name, value, color, percent }]
    maxError: 0,
    // 掌握度分布
    masteryDist: [],      // [{ label, count, percent, color }]
    // AI 使用
    aiStats: {
      total: 86,
      chat: 42,
      ocr: 28,
      card: 16
    },
    // 7 日趋势（折线图）
    trend: {
      labels: [],
      values: [],
      maxValue: 0
    }
  },

  onLoad() {
    this.initData();
  },

  // 初始化所有 mock 数据
  initData() {
    this.initCalendar();
    this.initSubjectErrors();
    this.initMastery();
    this.initTrend();
  },

  // 学习日历：取当前月，每天随机是否学习
  initCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-11
    const today = now.getDate();
    const firstDay = new Date(year, month, 1).getDay(); // 周几 0-6
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    // 补空格
    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: '', hasStudy: false, minutes: 0 });
    }
    // 当月每天
    for (let d = 1; d <= daysInMonth; d++) {
      const passed = d <= today;
      // mock：随机 70% 概率学习过
      const hasStudy = passed && Math.random() > 0.3;
      cells.push({
        day: d,
        hasStudy,
        minutes: hasStudy ? 20 + Math.floor(Math.random() * 80) : 0,
        isToday: d === today
      });
    }

    this.setData({
      calendar: cells,
      monthLabel: `${year}年${month + 1}月`
    });
  },

  // 学科错题
  initSubjectErrors() {
    const data = [
      { key: 'math',     value: 32 },
      { key: 'physics',  value: 22 },
      { key: 'chemistry',value: 14 },
      { key: 'english',  value: 10 },
      { key: 'chinese',  value: 8 }
    ];
    const max = Math.max(...data.map(d => d.value));
    const result = data.map(d => {
      const subj = config.SUBJECTS.find(s => s.key === d.key) || config.SUBJECTS[config.SUBJECTS.length - 1];
      return {
        name: subj.name,
        value: d.value,
        color: subj.color,
        percent: Math.round(d.value / max * 100)
      };
    });
    this.setData({ subjectErrors: result, maxError: max });
  },

  // 掌握度分布
  initMastery() {
    const dist = [
      { label: '精通', count: 28, color: '#52C41A' },
      { label: '掌握', count: 46, color: '#4A90E2' },
      { label: '熟悉', count: 32, color: '#FAAD14' },
      { label: '了解', count: 18, color: '#FF7A45' },
      { label: '陌生', count: 8,  color: '#FF4D4F' }
    ];
    const total = dist.reduce((s, d) => s + d.count, 0);
    dist.forEach(d => d.percent = Math.round(d.count / total * 100));
    this.setData({ masteryDist: dist });
  },

  // 7 日趋势
  initTrend() {
    const labels = [];
    const values = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      labels.push(`${d.getMonth() + 1}/${d.getDate()}`);
      // mock：20-80 区间
      values.push(20 + Math.floor(Math.random() * 60));
    }
    const maxValue = Math.max(...values);
    // 计算折点位置
    const points = values.map((v, i) => {
      const x = 40 + (640 - 80) * (i / (values.length - 1));
      const y = 200 - (v / maxValue) * 160;
      return { x, y };
    });
    this.setData({
      'trend.labels': labels,
      'trend.values': values,
      'trend.maxValue': maxValue,
      'trend.points': points
    });
  },

  // 切换月份
  onPrevMonth() {
    wx.showToast({ title: '仅展示当月数据', icon: 'none' });
  },
  onNextMonth() {
    wx.showToast({ title: '仅展示当月数据', icon: 'none' });
  },

  // 点击日历格
  onTapDay(e) {
    const { day, hasstudy, minutes } = e.currentTarget.dataset;
    if (!day) return;
    if (hasstudy) {
      wx.showToast({ title: `${day}日 学习 ${minutes} 分钟`, icon: 'none' });
    } else {
      wx.showToast({ title: `${day}日 未学习`, icon: 'none' });
    }
  }
});
