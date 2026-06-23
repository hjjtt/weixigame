// pages/me/vip/index.js
// 会员中心
// 当前免费版 / 套餐选择 / 权益对比 / 购买（经 purchaseVip 云函数）
const storage = require('../../../utils/storage.js');

const DEFAULT_PLANS = [
  { key: 'monthly', name: '月卡', price: 9.9, original: 19.9, desc: '适合短期体验', highlight: false },
  { key: 'quarterly', name: '季卡', price: 19.9, original: 49.9, desc: '推荐选择', highlight: true, tag: '热门' },
  { key: 'yearly', name: '年卡', price: 49.9, original: 199.9, desc: '最划算', highlight: false, tag: '超值' },
];

const DEFAULT_BENEFITS = [
  { name: 'AI 对话次数', free: '10 次/天', vip: '不限量' },
  { name: 'AI 拍题解析', free: '3 次/天', vip: '不限量' },
  { name: '笔记总结', free: '5 次/天', vip: '不限量' },
  { name: '知识卡片生成', free: '10 张/天', vip: '不限量' },
  { name: '自定义 Prompt', free: '不支持', vip: '支持' },
  { name: '高级 AI 模型', free: '不支持', vip: '支持' },
  { name: '云端同步', free: '不支持', vip: '支持' },
  { name: '专属客服', free: '不支持', vip: '支持' },
];

Page({
  data: {
    vipLevel: '免费版',
    vipExpire: '',
    plans: DEFAULT_PLANS,
    selectedIndex: 1,
    benefits: DEFAULT_BENEFITS,
    showBuyDialog: false,
    selectedPlan: null,
    showResultDialog: false,
    resultText: '',
  },

  onLoad() {
    this.loadVipStatus();
    this.loadConfig();
  },

  loadVipStatus() {
    const app = getApp();
    const user = (app && app.globalData && app.globalData.userInfo) || null;
    if (user && user.memberLevel && user.memberLevel > 0) {
      const levelNames = { 1: '月卡会员', 2: '季卡会员', 3: '年卡会员' };
      this.setData({
        vipLevel: levelNames[user.memberLevel] || '会员',
        vipExpire: user.memberExpireAt ? this._formatDate(user.memberExpireAt) : ''
      });
    }
  },

  loadConfig() {
    wx.cloud.callFunction({
      name: 'getConfig',
      data: { category: 'pricing' },
      success: (res) => {
        const r = res.result || {};
        if (r.code !== 0) return;
        const configs = (r.data && r.data.configs) || {};
        if (configs['pricing.plans']) {
          this.setData({ plans: configs['pricing.plans'] });
        }
        if (configs['pricing.benefits']) {
          this.setData({ benefits: configs['pricing.benefits'] });
        }
      },
      fail: () => {}
    });
  },

  onSelectPlan(e) {
    const idx = e.currentTarget.dataset.index;
    this.setData({ selectedIndex: idx });
  },

  onBuy() {
    const plan = this.data.plans[this.data.selectedIndex];
    this.setData({ showBuyDialog: true, selectedPlan: plan });
  },

  onCancelBuy() {
    this.setData({ showBuyDialog: false });
  },

  onConfirmBuy() {
    const plan = this.data.selectedPlan;
    this.setData({ showBuyDialog: false });
    wx.showLoading({ title: '处理中...' });

    wx.cloud.callFunction({
      name: 'purchaseVip',
      data: { planKey: plan.key },
      success: (res) => {
        wx.hideLoading();
        const r = res.result || {};
        if (r.code !== 0) {
          wx.showToast({ title: r.msg || '购买失败', icon: 'none' });
          return;
        }
        const d = r.data || {};
        const levelName = d.planName || plan.name;
        this.setData({
          vipLevel: levelName + '会员',
          vipExpire: d.expireStr || '',
          showResultDialog: true,
          resultText: `恭喜您成为${levelName}会员！有效期至 ${d.expireStr || ''}`
        });

        const app = getApp();
        if (app && app.globalData) {
          app.globalData.userInfo = Object.assign({}, app.globalData.userInfo || {}, {
            memberLevel: d.level,
            memberExpireAt: d.expireAt
          });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误，请重试', icon: 'none' });
      }
    });
  },

  onCloseResult() {
    this.setData({ showResultDialog: false });
  },

  _formatDate(ts) {
    const d = new Date(ts);
    const pad = n => n < 10 ? '0' + n : '' + n;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  },
});
