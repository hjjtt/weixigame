// pages/home/search/index.js
// 搜索：自动聚焦、历史标签、热门、结果列表、empty
const format = require('../../../utils/format.js');

const HISTORY_KEY = 'search_history';

Page({
  data: {
    keyword: '',
    histories: [],
    hotSearches: [
      { word: '高考数学',   heat: 98 },
      { word: '英语作文模板', heat: 92 },
      { word: '物理电磁学',  heat: 86 },
      { word: '化学方程式',  heat: 78 },
      { word: '古诗词默写',  heat: 72 },
      { word: '导数大题',   heat: 65 }
    ],
    // mock 结果
    results: [],
    hasSearched: false,
    loading: false
  },

  onLoad() {
    this.loadHistory();
  },

  /** 加载搜索历史 */
  loadHistory() {
    const list = wx.getStorageSync(HISTORY_KEY) || [];
    this.setData({ histories: list });
  },

  /** 保存历史（去重 + 截断 10） */
  saveHistory(word) {
    if (!word) return;
    let list = wx.getStorageSync(HISTORY_KEY) || [];
    list = list.filter(w => w !== word);
    list.unshift(word);
    if (list.length > 10) list = list.slice(0, 10);
    wx.setStorageSync(HISTORY_KEY, list);
    this.setData({ histories: list });
  },

  /** 输入框 */
  onInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  /** 提交搜索 */
  onSearch(e) {
    const word = (e.detail.value || this.data.keyword || '').trim();
    if (!word) {
      wx.showToast({ title: '请输入关键词', icon: 'none' });
      return;
    }
    this.setData({ keyword: word, loading: true, hasSearched: true });
    this.saveHistory(word);
    this.mockSearch(word);
  },

  /** 取消 */
  onCancel() {
    wx.navigateBack({ delta: 1 });
  },

  /** 点击历史 */
  onTapHistory(e) {
    const { word } = e.currentTarget.dataset;
    this.setData({ keyword: word });
    this.onSearch({ detail: { value: word } });
  },

  /** 清除单个历史 */
  onRemoveHistory(e) {
    const { word } = e.currentTarget.dataset;
    let list = this.data.histories.filter(w => w !== word);
    wx.setStorageSync(HISTORY_KEY, list);
    this.setData({ histories: list });
  },

  /** 清空所有历史 */
  onClearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定清空搜索历史？',
      success: r => {
        if (r.confirm) {
          wx.removeStorageSync(HISTORY_KEY);
          this.setData({ histories: [] });
        }
      }
    });
  },

  /** 点击热门 */
  onTapHot(e) {
    const { word } = e.currentTarget.dataset;
    this.setData({ keyword: word });
    this.onSearch({ detail: { value: word } });
  },

  /** mock 搜索 */
  mockSearch(word) {
    setTimeout(() => {
      // 简单模拟：含特定关键词返回结果，否则空
      const lower = word.toLowerCase();
      let list = [];
      if (lower.indexOf('数学') >= 0 || lower.indexOf('math') >= 0) {
        list = [
          { id: '1', title: '高考数学函数专题', subject: '数学', summary: '函数的单调性、极值与最值问题', date: '2026-06-12' },
          { id: '2', title: '导数大题精选 20 道', subject: '数学', summary: '含详细解析，覆盖常见命题角度',  date: '2026-06-08' }
        ];
      } else if (lower.indexOf('英语') >= 0 || lower.indexOf('english') >= 0) {
        list = [
          { id: '3', title: '英语作文万能模板', subject: '英语', summary: '议论文 / 图表 / 信件三套模板', date: '2026-06-10' }
        ];
      } else if (lower.indexOf('物理') >= 0) {
        list = [
          { id: '4', title: '物理电磁学公式汇总', subject: '物理', summary: '电场、磁场、电磁感应核心公式', date: '2026-06-05' }
        ];
      }
      this.setData({ results: list, loading: false });
    }, 300);
  },

  /** 点击结果 */
  onTapResult(e) {
    const { id } = e.currentTarget.dataset;
    wx.showToast({ title: `查看笔记 ${id}`, icon: 'none' });
  }
});
