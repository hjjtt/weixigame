// pages/study/wrong-list/index.js
// 错题列表：状态/学科筛选 + 下拉刷新 + 右上录入入口
const { relativeTime } = require('../../../utils/format.js');
const { SUBJECTS } = require('../../../utils/config.js');
const router = require('../../../utils/router.js');

Page({
  data: {
    statusTabs: [
      { key: 'all',       name: '全部' },
      { key: 'pending',   name: '待复习' },
      { key: 'mastered',  name: '已掌握' }
    ],
    activeStatus: 'all',
    subjectIndex: 0,   // picker 索引
    subjectPickerRange: ['全部学科'].concat(SUBJECTS.map(s => s.name)),
    subjectMap: {},
    wrongList: [],
    loading: false
  },

  onLoad() {
    const subjectMap = {};
    SUBJECTS.forEach(s => { subjectMap[s.key] = s; });
    this.setData({ subjectMap });
    this.loadList();
  },

  onPullDownRefresh() {
    this.loadList();
  },

  // 加载 mock 错题 8 条
  loadList() {
    this.setData({ loading: true });
    setTimeout(() => {
      const now = Date.now();
      const all = [
        { id: 'w1', subject: 'math',     summary: '二次函数顶点坐标求法',     mastery: 40, status: 'pending',  createdAt: now - 1000 * 60 * 30 },
        { id: 'w2', subject: 'physics',  summary: '牛顿第二定律应用题',       mastery: 65, status: 'pending',  createdAt: now - 1000 * 60 * 60 * 2 },
        { id: 'w3', subject: 'chinese',  summary: '文言文虚词"之"用法辨析',   mastery: 90, status: 'mastered', createdAt: now - 1000 * 60 * 60 * 24 },
        { id: 'w4', subject: 'english',  summary: '定语从句关系代词选择',     mastery: 80, status: 'mastered', createdAt: now - 1000 * 60 * 60 * 48 },
        { id: 'w5', subject: 'chemistry',summary: '氧化还原反应配平',         mastery: 50, status: 'pending',  createdAt: now - 1000 * 60 * 60 * 72 },
        { id: 'w6', subject: 'math',     summary: '一元二次方程判别式',       mastery: 30, status: 'pending',  createdAt: now - 1000 * 60 * 60 * 96 },
        { id: 'w7', subject: 'biology',  summary: '细胞有丝分裂各时期特征',   mastery: 70, status: 'mastered', createdAt: now - 1000 * 60 * 60 * 120 },
        { id: 'w8', subject: 'history',  summary: '洋务运动主要内容归纳',     mastery: 55, status: 'pending',  createdAt: now - 1000 * 60 * 60 * 144 }
      ];

      // 状态筛选
      let filtered = all;
      if (this.data.activeStatus !== 'all') {
        filtered = filtered.filter(w => w.status === this.data.activeStatus);
      }
      // 学科筛选（picker index 0 = 全部）
      if (this.data.subjectIndex > 0) {
        const subj = SUBJECTS[this.data.subjectIndex - 1];
        filtered = filtered.filter(w => w.subject === subj.key);
      }

      // 合并展示字段
      const list = filtered.map(item => {
        const s = this.data.subjectMap[item.subject] || { name: '其他', color: '#95A5A6' };
        return {
          ...item,
          subjectName: s.name,
          subjectColor: s.color,
          statusText: item.status === 'mastered' ? '已掌握' : '待复习',
          statusClass: item.status === 'mastered' ? 's-mastered' : 's-pending',
          timeText: relativeTime(item.createdAt)
        };
      });

      this.setData({ wrongList: list, loading: false });
      wx.stopPullDownRefresh();
    }, 250);
  },

  // 切换状态 tab
  onStatusChange(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.activeStatus) return;
    this.setData({ activeStatus: key });
    this.loadList();
  },

  // 切换学科
  onSubjectChange(e) {
    this.setData({ subjectIndex: e.detail.value });
    this.loadList();
  },

  // 跳详情
  onItemTap(e) {
    const id = e.currentTarget.dataset.id;
    router.navigateTo('/pages/study/wrong-detail/index', { id });
  },

  // 右上+：去录入
  onAdd() {
    router.navigateTo('/pages/study/wrong-add/index');
  }
});
