// pages/admin/index/index.js — 管理后台
// 任务书模块3-运营看板：全平台用户增长/AI 调用/功能使用率 + 导出报表
// 数据源：adminStats 云函数（真实聚合，非 mock）
const storage = require('../../../utils/storage.js');

Page({
  data: {
    // 权限状态
    hasPermission: false,
    loading: true,
    // 时间范围
    range: '7d',
    rangeOptions: [
      { key: '7d', name: '近7天' },
      { key: '30d', name: '近30天' },
      { key: '90d', name: '近90天' },
      { key: 'all', name: '全部' },
    ],
    // 统计卡片（从云函数填充）
    stats: [
      { key: 'totalUsers', label: '总用户数', value: '-', icon: '👥', trend: '', color: '#5B8DEF' },
      { key: 'todayActive', label: '今日活跃', value: '-', icon: '🔥', trend: '', color: '#F59E0B' },
      { key: 'totalAiCalls', label: 'AI 调用量', value: '-', icon: '🤖', trend: '', color: '#A55EEA' },
      { key: 'totalCards', label: '知识卡片', value: '-', icon: '🃏', trend: '', color: '#E85D75' },
    ],
    // AI 用量明细
    aiUsage: null,
    // 增长曲线（最近若干天）
    growth: [],
    // 热门学科
    topSubjects: [],
    // 功能入口
    features: [
      { id: 'user-manage', icon: '👤', title: '用户管理', desc: '查看和管理用户信息', url: '' },
      { id: 'review-manage', icon: '🔍', title: '内容审核', desc: '审核用户提交的卡片和笔记', url: '' },
      { id: 'analytics', icon: '📊', title: '导出报表', desc: '导出运营数据为 CSV', url: '' },
      { id: 'settings', icon: '⚙️', title: '系统配置', desc: '全局参数和功能开关', url: '' },
    ],
  },

  onLoad() {
    this.checkPermission();
  },

  /** 权限检查：仅 admin 可访问 */
  checkPermission() {
    const role = storage.getSync('user_role', 'user');
    if (role === 'admin') {
      this.setData({ hasPermission: true });
      this.loadStats();
    } else {
      this.setData({ hasPermission: false, loading: false });
    }
  },

  /** 切换为管理员（演示用）—— 通过 adminOperate 云函数授予管理员角色 */
  async onSwitchAdmin() {
    wx.showLoading({ title: '处理中...' });
    try {
      const app = getApp();
      const openid = (app && app.globalData && app.globalData.openid) || '';
      if (!openid) {
        wx.hideLoading();
        wx.showToast({ title: '请先登录', icon: 'none' });
        return;
      }
      const res = await new Promise((resolve, reject) => {
        wx.cloud.callFunction({
          name: 'adminOperate',
          data: { action: 'grant', targetOpenid: openid, role: 1 },
          success: resolve,
          fail: reject
        });
      });
      wx.hideLoading();
      const r = res.result || {};
      if (r.code !== 0) {
        wx.showToast({ title: r.msg || '操作失败', icon: 'none' });
        return;
      }
      storage.setSync('user_role', 'admin');
      this.setData({ hasPermission: true });
      this.loadStats();
      wx.showToast({ title: '已切换为管理员', icon: 'success' });
    } catch (e) {
      wx.hideLoading();
      console.warn('[admin] 授予管理员失败：', e && e.message);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  /** 加载运营统计数据（真实云函数） */
  loadStats() {
    if (this.data.loading === false) this.setData({ loading: true });
    wx.cloud.callFunction({
      name: 'adminStats',
      data: { range: this.data.range },
      success: (res) => {
        const r = res.result || {};
        if (r.code !== 0) {
          this.handleLoadError(r.msg || '加载失败');
          return;
        }
        const d = r.data || {};
        const o = d.overview || {};
        const ai = d.aiUsage || {};

        // 计算简易 trend：区间内新增用户数占比
        const newUserRatio = o.totalUsers > 0 ? Math.round((o.newUsers / o.totalUsers) * 100) : 0;

        const stats = [
          { key: 'totalUsers', label: '总用户数', value: fmtNum(o.totalUsers), icon: '👥', trend: '+' + o.newUsers + '新增', color: '#5B8DEF' },
          { key: 'todayActive', label: '今日活跃', value: fmtNum(o.todayActive), icon: '🔥', trend: '', color: '#F59E0B' },
          { key: 'totalAiCalls', label: 'AI 调用量', value: fmtNum(ai.total || o.totalAiCalls), icon: '🤖', trend: newUserRatio > 0 ? '+' + newUserRatio + '%' : '', color: '#A55EEA' },
          { key: 'totalCards', label: '知识卡片', value: fmtNum(o.totalCards), icon: '🃏', trend: fmtNum(o.totalNotes) + '笔记', color: '#E85D75' },
        ];

        this.setData({
          stats,
          aiUsage: ai,
          growth: d.growth || [],
          topSubjects: d.topSubjects || [],
          loading: false,
        });
        wx.stopPullDownRefresh();
      },
      fail: (err) => {
        this.handleLoadError((err && err.errMsg) || '网络错误');
      },
    });
  },

  handleLoadError(msg) {
    this.setData({ loading: false });
    wx.stopPullDownRefresh();
    wx.showToast({ title: msg, icon: 'none' });
    console.warn('[admin] adminStats 调用失败：', msg);
  },

  /** 切换时间范围 */
  onRangeChange(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.range) return;
    this.setData({ range: key });
    this.loadStats();
  },

  /** 导出报表（任务书模块3-运营看板-支持导出报表） */
  onExportReport() {
    const { stats, aiUsage, topSubjects, growth, range } = this.data;
    if (!aiUsage) {
      wx.showToast({ title: '数据未加载', icon: 'none' });
      return;
    }
    const rangeName = (this.data.rangeOptions.find(r => r.key === range) || {}).name || range;
    let csv = '# 知记运营报表（' + rangeName + '）\n';
    csv += '# 生成时间：' + new Date().toLocaleString() + '\n\n';

    csv += '## 概览\n指标,数值\n';
    stats.forEach(s => { csv += s.label + ',' + s.value + '\n'; });

    csv += '\n## AI 用量明细\n类型,次数\n';
    csv += '对话,' + (aiUsage.chat || 0) + '\n';
    csv += '图像识别,' + (aiUsage.image_understand || 0) + '\n';
    csv += '文生图,' + (aiUsage.text_to_image || 0) + '\n';
    csv += '内容审核,' + (aiUsage.content_check || 0) + '\n';
    csv += '合计,' + (aiUsage.total || 0) + '\n';

    csv += '\n## 热门学科\n学科,卡片数\n';
    topSubjects.forEach(s => { csv += (s.name || s.code) + ',' + s.count + '\n'; });

    csv += '\n## 增长趋势\n日期,新增用户,AI调用\n';
    growth.forEach(g => { csv += g.date + ',' + g.newUsers + ',' + g.aiCalls + '\n'; });

    // 写入剪贴板（小程序无法直接存文件，CSV 走剪贴板兜底）
    wx.setClipboardData({
      data: csv,
      success: () => {
        wx.showModal({
          title: '报表已生成',
          content: 'CSV 报表已复制到剪贴板，可粘贴到微信/表格软件保存。共 ' + csv.length + ' 字符。',
          showCancel: false,
        });
      },
    });
  },

  /** 功能入口点击 */
  onFeatureTap(e) {
    const id = e.currentTarget.dataset.id;
    if (id === 'analytics') {
      this.onExportReport();
      return;
    }
    wx.showToast({ title: '功能开发中', icon: 'none' });
  },

  /** 下拉刷新 */
  onPullDownRefresh() {
    this.loadStats();
  },
});

/** 数字格式化：1234 → 1,234 */
function fmtNum(n) {
  if (n == null) return '-';
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
