/**
 * pages/common/subscribe — 订阅管理
 * 4 类开关：复习提醒/学习日报/AI完成通知/系统公告
 * 每类开关+说明、全开/全关
 */
const storage = require('../../utils/storage.js');

// 本地存储 key
const STORAGE_KEY = 'subscribe_settings';

// 4 类订阅配置
const DEFAULT_SUBSCRIBE = [
  {
    key: 'review_remind',
    icon: '🔔',
    title: '复习提醒',
    desc: '每天定时提醒你复习遗忘曲线中的知识点',
    enabled: true
  },
  {
    key: 'daily_report',
    icon: '📊',
    title: '学习日报',
    desc: '每晚推送当日学习时长、完成卡片数等数据总结',
    enabled: true
  },
  {
    key: 'ai_notify',
    icon: '🤖',
    title: 'AI 完成通知',
    desc: 'AI 总结或生成知识卡片完成后立即通知你',
    enabled: true
  },
  {
    key: 'system_notice',
    icon: '📢',
    title: '系统公告',
    desc: '产品更新、活动优惠等重要通知',
    enabled: false
  }
];

Page({
  data: {
    // 订阅列表
    subscribeList: [],
    // 是否全部开启
    allOn: false,
    // 是否全部关闭
    allOff: false
  },

  onLoad() {
    this.loadSettings();
  },

  // 加载订阅设置
  loadSettings() {
    const saved = storage.getSync(STORAGE_KEY);
    let list;
    if (saved && Array.isArray(saved)) {
      // 合并：保存的 enabled 覆盖默认
      list = DEFAULT_SUBSCRIBE.map(item => {
        const found = saved.find(s => s.key === item.key);
        return { ...item, enabled: found ? found.enabled : item.enabled };
      });
    } else {
      list = DEFAULT_SUBSCRIBE.map(item => ({ ...item }));
    }
    this.updateList(list);
  },

  // 更新列表并计算全开/全关状态
  updateList(list) {
    const allOn = list.every(item => item.enabled);
    const allOff = list.every(item => !item.enabled);
    this.setData({ subscribeList: list, allOn, allOff });
    // 持久化
    storage.setSync(STORAGE_KEY, list.map(item => ({ key: item.key, enabled: item.enabled })));
  },

  // 切换单个开关
  onToggleItem(e) {
    const { index } = e.currentTarget.dataset;
    const list = this.data.subscribeList.map((item, i) => {
      if (i === index) {
        return { ...item, enabled: !item.enabled };
      }
      return item;
    });
    this.updateList(list);
  },

  // 全部开启
  onAllOn() {
    if (this.data.allOn) return;
    const list = this.data.subscribeList.map(item => ({ ...item, enabled: true }));
    this.updateList(list);
    wx.showToast({ title: '已全部开启', icon: 'success' });
  },

  // 全部关闭
  onAllOff() {
    if (this.data.allOff) return;
    const list = this.data.subscribeList.map(item => ({ ...item, enabled: false }));
    this.updateList(list);
    wx.showToast({ title: '已全部关闭', icon: 'success' });
  }
});
