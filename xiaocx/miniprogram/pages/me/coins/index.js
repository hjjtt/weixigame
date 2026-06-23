// pages/me/coins/index.js — 学习金币：余额、获取方式、兑换记录
// 数据通过 syncCoins 云函数读写，不再纯本地操作
const format = require('../../../utils/format.js');

Page({
  data: {
    balance: 0,
    earnMethods: [
      { id: 'signin', icon: '✅', title: '每日签到', reward: '+5', desc: '每天签到获得5金币', done: false },
      { id: 'review', icon: '📖', title: '完成复习', reward: '+10', desc: '完成一轮复习获得10金币', done: false },
      { id: 'invite', icon: '👥', title: '邀请好友', reward: '+50', desc: '每成功邀请一位好友获得50金币', done: false },
      { id: 'cards', icon: '🃏', title: '制作卡片', reward: '+3', desc: '每制作一张知识卡片获得3金币', done: false },
      { id: 'perfect', icon: '⭐', title: '完美复习', reward: '+20', desc: '复习全部掌握获得20金币', done: false }
    ],
    exchangeRecords: []
  },

  onLoad() {
    this._loadData();
  },

  _loadData() {
    wx.cloud.callFunction({
      name: 'syncCoins',
      data: { action: 'get' },
      success: (res) => {
        const r = res.result || {};
        if (r.code !== 0) {
          console.warn('[coins] 加载失败:', r.msg);
          return;
        }
        const d = r.data || {};
        const todayEarned = d.todayEarned || [];
        const methods = this.data.earnMethods.map(m => ({
          ...m,
          done: todayEarned.indexOf(m.id) >= 0
        }));

        const records = (d.records || []).map(rec => ({
          id: rec.id,
          title: rec.title,
          cost: rec.cost,
          time: rec.time,
          timeStr: format.relativeTime(rec.time),
          costStr: rec.cost > 0 ? '+' + rec.cost : '' + rec.cost
        }));

        this.setData({
          balance: d.balance || 0,
          earnMethods: methods,
          exchangeRecords: records
        });
      },
      fail: (err) => {
        console.warn('[coins] syncCoins 调用失败:', err);
      }
    });
  },

  onEarn(e) {
    const id = e.currentTarget.dataset.id;
    const method = this.data.earnMethods.find(m => m.id === id);
    if (!method || method.done) return;

    wx.cloud.callFunction({
      name: 'syncCoins',
      data: { action: 'earn', methodId: id },
      success: (res) => {
        const r = res.result || {};
        if (r.code !== 0) {
          wx.showToast({ title: r.msg || '领取失败', icon: 'none' });
          return;
        }
        const d = r.data || {};
        const reward = d.earned || parseInt(method.reward.replace('+', ''));

        const newRecord = {
          id: Date.now(),
          title: method.title,
          cost: reward,
          time: Date.now(),
          timeStr: '刚刚',
          costStr: '+' + reward
        };

        this.setData({
          balance: d.balance || (this.data.balance + reward),
          [`earnMethods[${this.data.earnMethods.findIndex(m => m.id === id)}].done`]: true,
          exchangeRecords: [newRecord, ...this.data.exchangeRecords]
        });

        wx.showToast({ title: '获得 ' + reward + ' 金币', icon: 'none' });
      },
      fail: () => {
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
  },

  onShareAppMessage() {
    return { title: '我在知记已赚取 ' + this.data.balance + ' 学习金币', path: '/pages/home/index/index' };
  }
});
