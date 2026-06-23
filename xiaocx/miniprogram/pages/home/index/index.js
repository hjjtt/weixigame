// pages/home/index/index.js
// 首页：问候语、统计、快捷入口、今日推荐、学习日历热力图、学科入口
const format = require('../../../utils/format.js');

const app = getApp();

Page({
  data: {
    loading: true,
    // 用户信息
    nickName: '小明同学',
    avatarUrl: '',
    greeting: '早上好',
    continuousDays: 7, // 连续学习天数

    // 统计
    stats: [
      { key: 'review', label: '待复习', value: 0, color: '#2563EB' },
      { key: 'notes',  label: '笔记',   value: 0, color: '#F43F5E' },
      { key: 'cards',  label: '知识卡片', value: 0, color: '#10B981' }
    ],

    // 4 个快捷入口
    quickEntries: [
      { key: 'camera',  name: '拍照录入', icon: 'camera', bg: '#FEE2E2', color: '#EF4444', url: '/pages/ai/photo-solve/index' },
      { key: 'ai',      name: 'AI 对话',  icon: 'robot',  bg: '#DBEAFE', color: '#2563EB', url: '/pages/ai/index/index' },
      { key: 'note',    name: '记笔记',   icon: 'note',   bg: '#D1FAE5', color: '#10B981', url: '/pages/study/wrong-add/index' },
      { key: 'review',  name: '今日复习', icon: 'review', bg: '#FEF3C7', color: '#F59E0B', url: '/pages/study/review/index' }
    ],

    // 今日推荐（横向滚动 3 张）
    recommends: [
      { id: 'r1', subject: '数学', title: '高考函数易错点汇总', summary: '汇总了 12 个常考易错点，附带例题解析。', color: '#3D7BFF' },
      { id: 'r2', subject: '语文', title: '古诗词意象速记法',     summary: '用画面记忆法串联 50 个高频意象。',   color: '#E85D75' },
      { id: 'r3', subject: '英语', title: '完形填空高频词组',     summary: '精选 80 个高频词组，按场景分类。',   color: '#54A0FF' }
    ],

    // 学习日历热力图：7 列 × 5 行
    heatmap: [],          // { date:'MM-DD', count, level:0~4 }
    heatmapWeekdays: ['一','二','三','四','五','六','日'],

    // 学科快速入口（从数据库加载）
    subjects: [
      { key: 'math',     name: '数学', color: '#3D7BFF' },
      { key: 'chinese',  name: '语文', color: '#E85D75' },
      { key: 'english',  name: '英语', color: '#54A0FF' },
      { key: 'physics',  name: '物理', color: '#A55EEA' },
      { key: 'chemistry',name: '化学', color: '#26AD66' },
      { key: 'biology',  name: '生物', color: '#2BCBBA' },
      { key: 'history',  name: '历史', color: '#CD853F' },
      { key: 'geography',name: '地理', color: '#5F9EA0' },
      { key: 'politics', name: '政治', color: '#DC143C' }
    ],

    // 未读通知数（用于角标）
    unreadNotice: 2,
    // 数据库初始化状态
    initing: false,
    initResult: null,
  },

  onLoad() {
    this.computeGreeting();
    this.buildHeatmap();
    this.checkPrivacyThenLoad();
  },

  /**
   * 隐私合规闭环（任务书模块3-隐私合规红线）
   * 必须先确认授权，再采集数据；未同意则弹窗，拒绝则限制功能
   */
  checkPrivacyThenLoad() {
    // 同步从 storage + globalData 读取最新状态（详情页撤回会改 storage）
    const agreed = wx.getStorageSync('hasAgreedPrivacy') === true;
    app.globalData.hasAgreedPrivacy = agreed;

    if (agreed) {
      // 已授权，正常加载
      this.loadRealData();
      return;
    }
    // 未授权：先弹窗，等用户决策；此期间不拉任何业务数据（避免「采集先于授权」）
    // 延迟是为了等组件挂载完成
    setTimeout(() => {
      const modal = this.selectComponent('#privacyModal');
      if (modal) modal.show();
    }, 300);
  },

  /** 隐私协议同意回调 */
  onPrivacyAgree() {
    app.globalData.hasAgreedPrivacy = true;
    wx.setStorageSync('hasAgreedPrivacy', true);
    // 同意后才加载业务数据
    this.loadRealData();
  },

  /** 隐私协议拒绝回调 —— 不同意则限制功能并引导用户 */
  onPrivacyDisagree() {
    wx.showModal({
      title: '需要您的同意',
      content: '为了正常使用学习功能，我们需要收集微信昵称、头像和学习数据。您可以在《隐私政策》中查看详情。如不同意，将退出小程序。',
      confirmText: '重新考虑',
      cancelText: '退出小程序',
      success: (res) => {
        if (res.confirm) {
          // 用户重新考虑：再次弹隐私窗
          const modal = this.selectComponent('#privacyModal');
          if (modal) modal.show();
        } else {
          // 退出小程序（微信限制无直接退出 API，用 reLaunch 到空白页兜底）
          wx.showModal({
            title: '已退出',
            content: '感谢您的关注，期待您再次使用。',
            showCancel: false,
            success: () => {
              wx.switchTab({ url: '/pages/home/index/index', fail: () => {} });
            }
          });
        }
      }
    });
  },

  /** 加载真实数据（仅在已同意隐私协议后调用） */
  loadRealData: function() {
    var self = this;
    var isFirstLoad = self.data.loading;

    var user = (app && app.globalData && app.globalData.userInfo) || null;
    if (user && user.nickname) {
      self.setData({ nickName: user.nickname, avatarUrl: user.avatarUrl || '' });
    }

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'homeDashboard' },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[Home] getData 失败:', r.msg);
          if (isFirstLoad) self.setData({ loading: false });
          return;
        }
        var d = r.data || {};
        var stats = [
          { key: 'review', label: '待复习', value: d.dueCards || 0, color: '#2563EB' },
          { key: 'notes',  label: '笔记',   value: d.noteCount || 0, color: '#F43F5E' },
          { key: 'cards',  label: '知识卡片', value: d.cardCount || 0, color: '#10B981' }
        ];

        var subjects = self.data.subjects;
        if (d.subjects && d.subjects.length > 0) {
          subjects = d.subjects.map(function(s) {
            return { key: s.key, name: s.name, color: s.color || '#6B7280' };
          });
        }

        self.setData({ stats: stats, subjects: subjects, loading: false });
      },
      fail: function(err) {
        console.log('[Home] 数据加载失败:', err);
        if (isFirstLoad) self.setData({ loading: false });
      }
    });
  },

  /** 初始化数据库（直接在首页执行） */
  onInitDB() {
    console.log('[Home] onInitDB 被点击, initing=', this.data.initing);
    if (this.data.initing) return;
    // 直接执行（initDatabase 是幂等的，重复执行不会重复插入数据）
    this._doInitDB();
  },

  /** 实际执行初始化 */
  _doInitDB() {
    this.setData({ initing: true, initResult: null });
    wx.showLoading({ title: '初始化中...', mask: true });
    wx.cloud.callFunction({
      name: 'initDatabase',
      config: { timeout: 120000 },
      success: (res) => {
        wx.hideLoading();
        const r = res.result || {};
        if (r.code === 0) {
          const d = r.data || {};
          const dataStat = d.data || {};
          const summary = '集合 ' + (d.collections || []).length + ' 个 | 学科 ' + (dataStat.subjects || 0) +
            ' | 配置 ' + (dataStat.configs || 0) + ' | 笔记 ' + (dataStat.notes || 0) +
            ' | 卡片 ' + (dataStat.cards || 0);
          this.setData({
            initing: false,
            initResult: { type: 'success', text: '✅ 初始化成功：' + summary },
          });
          wx.showToast({ title: '初始化成功', icon: 'success' });
          // 重新加载首页数据（让新数据立即显示）
          this.loadRealData();
        } else {
          this.setData({
            initing: false,
            initResult: { type: 'error', text: '❌ ' + (r.msg || '初始化失败') },
          });
          wx.showToast({ title: r.msg || '初始化失败', icon: 'none' });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        const msg = (err && err.errMsg) || '调用失败';
        this.setData({
          initing: false,
          initResult: { type: 'error', text: '❌ ' + msg },
        });
        wx.showToast({ title: msg, icon: 'none' });
      },
    });
  },

  /** 跳到数据库初始化页（保留旧方法，备用） */
  goInitPage() {
    wx.navigateTo({ url: '/pages/init/init' });
  },

  onShow: function() {
    // 登录守卫：未登录跳转登录页
    var auth = require('../../../utils/auth.js');
    if (!auth.isLoggedIn()) {
      wx.redirectTo({ url: '/pages/me/login/index' });
      return;
    }
    // 每次显示时检查授权状态
    var agreed = wx.getStorageSync('hasAgreedPrivacy') === true;
    app.globalData.hasAgreedPrivacy = agreed;
    if (!agreed) {
      var self = this;
      setTimeout(function() {
        var modal = self.selectComponent('#privacyModal');
        if (modal) modal.show();
      }, 200);
    }
    // 每次回到首页刷新数据（复习完成后更新待复习数等）
    this.loadRealData();
    this.updateUnreadNotice();
  },

  /** 更新未读通知数 */
  updateUnreadNotice: function() {
    var readIds = wx.getStorageSync('notice_read_ids') || [];
    // 通知总数为3条（与通知页 mockList 一致）
    var totalNotices = 3;
    var unread = Math.max(0, totalNotices - readIds.length);
    this.setData({ unreadNotice: unread });
  },

  /** 根据当前小时计算问候语 */
  computeGreeting() {
    const h = new Date().getHours();
    let g = '你好';
    if (h < 6) g = '凌晨好';
    else if (h < 9) g = '早上好';
    else if (h < 12) g = '上午好';
    else if (h < 14) g = '中午好';
    else if (h < 18) g = '下午好';
    else if (h < 22) g = '晚上好';
    else g = '夜深了';
    this.setData({ greeting: g });
  },

  /** 构建 7×5 学习热力图（mock 随机数据） */
  buildHeatmap() {
    const today = new Date();
    const cells = [];
    // 从 34 天前开始排版：5 周 × 7 天
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const offset = (4 - row) * 7 + (6 - col); // 越靠右下越接近今天
        const d = new Date(today.getTime() - offset * 86400000);
        // mock：按周末/工作日给一个粗略分布
        const isWeekend = (d.getDay() === 0 || d.getDay() === 6);
        const base = isWeekend ? 0 : 2;
        const rnd = Math.floor(Math.random() * 5);
        const count = Math.max(0, base + rnd - 1);
        // 等级 0~4
        let level = 0;
        if (count > 0) level = 1;
        if (count > 2) level = 2;
        if (count > 4) level = 3;
        if (count > 6) level = 4;
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        cells.push({ date: `${mm}-${dd}`, count, level });
      }
    }
    this.setData({ heatmap: cells });
  },

  /** 跳到搜索页 */
  goSearch: function() {
    wx.navigateTo({ url: '/pages/home/search/index' });
  },

  /** 跳到通知页 */
  goNotice: function() {
    // 清除未读红点
    this.setData({ unreadNotice: 0 });
    wx.navigateTo({ url: '/pages/home/notice/index' });
  },

  /** 快捷入口点击 */
  onQuickTap(e) {
    var url = e.currentTarget.dataset.url;
    var name = e.currentTarget.dataset.name;
    if (!url) {
      wx.showToast({ title: name + '功能开发中', icon: 'none' });
      return;
    }
    // Tab 页用 switchTab，其它 navigateTo
    var tabPages = ['/pages/home/index/index', '/pages/study/index/index', '/pages/ai/index/index', '/pages/me/index/index'];
    var isTab = false;
    for (var i = 0; i < tabPages.length; i++) {
      if (url === tabPages[i]) { isTab = true; break; }
    }
    if (isTab) {
      wx.switchTab({ url: url });
    } else {
      wx.navigateTo({ url: url });
    }
  },

  /** 推荐卡片点击 */
  onRecommendTap(e) {
    const { id } = e.currentTarget.dataset;
    wx.showToast({ title: `查看推荐 ${id}`, icon: 'none' });
  },

  /** 学科点击 */
  onSubjectTap: function(e) {
    var key = e.currentTarget.dataset.key;
    var name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/study/card-list/index?subject=' + key });
  },

  /** 统计卡片点击 */
  onStatTap(e) {
    var key = e.currentTarget.dataset.key;
    if (key === 'review') {
      wx.navigateTo({ url: '/pages/study/review/index' });
    } else if (key === 'notes') {
      wx.navigateTo({ url: '/pages/study/wrong-list/index' });
    } else {
      wx.navigateTo({ url: '/pages/study/card-list/index' });
    }
  },

  // 分享功能
  onShareAppMessage() {
    return {
      title: '知记 Zhiji - AI 帮你高效学习，拍照解题、笔记总结、知识卡片',
      path: '/pages/home/index/index',
    };
  },

  onShareTimeline() {
    return {
      title: '知记 Zhiji - AI 学习助手',
    };
  }
});
