// pages/home/notice/index.js
// 通知列表：系统通知 / 学习提醒 / 复习提醒，未读红点
const format = require('../../../utils/format.js');

const READ_KEY = 'notice_read_ids';

Page({
  data: {
    tabs: [
      { key: 'all',     name: '全部' },
      { key: 'system',  name: '系统通知' },
      { key: 'study',   name: '学习提醒' },
      { key: 'review',  name: '复习提醒' }
    ],
    currentTab: 'all',
    notices: [],
    // mock 通知数据
    mockList: [
      {
        id: 'n1', type: 'system', icon: 'megaphone-white', color: '#2563EB',
        title: '知记 V1.0 正式上线',
        summary: 'AI 笔记总结、知识卡片、艾宾浩斯复习全功能上线，欢迎体验。',
        ts: Date.now() - 1000 * 60 * 30  // 30 分钟前
      },
      {
        id: 'n2', type: 'study',  icon: 'clock-white', color: '#F59E0B',
        title: '今日学习目标未完成',
        summary: '你今天只学了 26 分钟，距离目标 60 分钟还差 34 分钟。',
        ts: Date.now() - 1000 * 60 * 60 * 2  // 2 小时前
      },
      {
        id: 'n3', type: 'review', icon: 'review-white', color: '#10B981',
        title: '3 张复习卡片到期',
        summary: '距离上次学习已 24 小时，建议在睡前完成今日复习。',
        ts: Date.now() - 1000 * 60 * 60 * 5  // 5 小时前
      }
    ]
  },

  onLoad() {
    this.applyNotices();
  },

  onShow() {
    this.applyNotices();
  },

  /** 根据 tab + 已读列表，组装显示数据 */
  applyNotices() {
    const readIds = wx.getStorageSync(READ_KEY) || [];
    let list = this.data.mockList.map(n => ({
      ...n,
      read: readIds.indexOf(n.id) >= 0,
      time: format.relativeTime(n.ts)
    }));
    if (this.data.currentTab !== 'all') {
      list = list.filter(n => n.type === this.data.currentTab);
    }
    this.setData({ notices: list });
  },

  /** 切换 tab */
  onSwitchTab(e) {
    const { key } = e.currentTarget.dataset;
    this.setData({ currentTab: key }, () => this.applyNotices());
  },

  /** 点击通知 → 标记已读 */
  onTapNotice(e) {
    const { id } = e.currentTarget.dataset;
    const readIds = wx.getStorageSync(READ_KEY) || [];
    if (readIds.indexOf(id) < 0) {
      readIds.push(id);
      wx.setStorageSync(READ_KEY, readIds);
    }
    this.applyNotices();
  },

  /** 全部标记已读 */
  onMarkAllRead() {
    const readIds = wx.getStorageSync(READ_KEY) || [];
    this.data.mockList.forEach(n => {
      if (readIds.indexOf(n.id) < 0) readIds.push(n.id);
    });
    wx.setStorageSync(READ_KEY, readIds);
    this.applyNotices();
    wx.showToast({ title: '已全部标记为已读', icon: 'success' });
  }
});
