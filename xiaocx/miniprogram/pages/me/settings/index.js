/**
 * pages/me/settings — 设置
 * 深色模式开关 / 字体大小 / 复习提醒时间 / AI模型选择 / 清除缓存 / 语言
 */
const storage = require('../../../utils/storage.js');
const config = require('../../../utils/config.js');

const DEFAULT_AI_MODELS = [
  { key: 'qwen-vl-plus',  name: '通义千问 VL-Plus',  desc: '多模态：图片+文本，最强能力' },
  { key: 'qwen-turbo',   name: '通义千问 Turbo',     desc: '纯文本，速度快，性价比高' },
  { key: 'qwen-plus',    name: '通义千问 Plus',      desc: '均衡能力和速度' }
];

const REMIND_TIMES = [
  { label: '不提醒',     value: 'off' },
  { label: '每天 08:00', value: '08:00' },
  { label: '每天 12:00', value: '12:00' },
  { label: '每天 18:00', value: '18:00' },
  { label: '每天 21:00', value: '21:00' }
];

const FONT_SIZES = [
  { label: '小', value: 'small',  size: 26 },
  { label: '标准', value: 'normal', size: 28 },
  { label: '大', value: 'large',  size: 32 }
];

const LANGUAGES = [
  { label: '简体中文', value: 'zh-CN' },
  { label: 'English',  value: 'en-US' }
];

Page({
  data: {
    darkMode: false,
    fontSize: 'normal',
    fontSizeIndex: 1,
    fontSizeList: FONT_SIZES,
    fontSizeShow: false,
    remindTime: '08:00',
    remindShow: false,
    remindList: REMIND_TIMES,
    remindIndex: 1,
    aiModel: config.AI_MODEL,
    aiModelShow: false,
    aiModelList: DEFAULT_AI_MODELS,
    aiModelIndex: 0,
    lang: 'zh-CN',
    langShow: false,
    langList: LANGUAGES,
    langIndex: 0,
    showClearDialog: false,
    cacheSize: ''
  },

  onLoad() {
    const s = storage.getSync('zhiji_settings') || {};
    this.setData({
      darkMode: s.darkMode || false,
      fontSize: s.fontSize || 'normal',
      fontSizeIndex: s.fontSizeIndex || 1,
      remindTime: s.remindTime || '08:00',
      remindIndex: s.remindIndex || 1,
      aiModel: s.aiModel || config.AI_MODEL,
      aiModelIndex: s.aiModelIndex || 0,
      lang: s.lang || 'zh-CN',
      langIndex: s.langIndex || 0
    });
    this.loadCacheSize();
    this.loadAiModels();
  },

  loadAiModels() {
    wx.cloud.callFunction({
      name: 'getConfig',
      data: { category: 'ai' },
      success: (res) => {
        const r = res.result || {};
        if (r.code !== 0) return;
        const configs = (r.data && r.data.configs) || {};
        if (configs['ai.models'] && configs['ai.models'].length) {
          this.setData({ aiModelList: configs['ai.models'] });
        }
      },
      fail: () => {}
    });
  },

  // 计算缓存大小
  loadCacheSize() {
    try {
      const info = wx.getStorageInfoSync();
      this.setData({ cacheSize: (info.currentSize || 0) + ' KB' });
    } catch (e) {
      this.setData({ cacheSize: '未知' });
    }
  },

  // 深色模式
  onToggleDark() {
    const dark = !this.data.darkMode;
    this.setData({ darkMode: dark });
    this.saveSetting('darkMode', dark);
    // 模拟切换全局样式（生产需要配合全局样式变量）
    wx.showToast({ title: dark ? '已开启深色模式' : '已关闭深色模式', icon: 'none' });
  },

  // 弹层打开/关闭
  onShowPicker(e) {
    const { type } = e.currentTarget.dataset;
    if (type === 'fontSize')    this.setData({ fontSizeShow: true });
    if (type === 'remind')      this.setData({ remindShow: true });
    if (type === 'aiModel')     this.setData({ aiModelShow: true });
    if (type === 'lang')        this.setData({ langShow: true });
  },

  // 通用关闭
  onPickerTap() {}, // 阻止冒泡

  onPickFontSize(e) {
    const { index } = e.currentTarget.dataset;
    this.setData({ fontSizeIndex: index, fontSize: FONT_SIZES[index].value, fontSizeShow: false });
    this.saveSetting('fontSize', FONT_SIZES[index].value);
    this.saveSetting('fontSizeIndex', index);
  },

  onPickRemind(e) {
    const { index } = e.currentTarget.dataset;
    this.setData({ remindIndex: index, remindTime: REMIND_TIMES[index].value, remindShow: false });
    this.saveSetting('remindTime', REMIND_TIMES[index].value);
    this.saveSetting('remindIndex', index);
    wx.showToast({ title: `提醒设置为 ${REMIND_TIMES[index].label}`, icon: 'none' });
  },

  onPickAiModel(e) {
    const { index } = e.currentTarget.dataset;
    const models = this.data.aiModelList;
    this.setData({ aiModelIndex: index, aiModel: models[index].key, aiModelShow: false });
    this.saveSetting('aiModel', models[index].key);
    this.saveSetting('aiModelIndex', index);
    wx.showToast({ title: `AI 模型已切换`, icon: 'success' });
  },

  onPickLang(e) {
    const { index } = e.currentTarget.dataset;
    this.setData({ langIndex: index, lang: LANGUAGES[index].value, langShow: false });
    this.saveSetting('lang', LANGUAGES[index].value);
    this.saveSetting('langIndex', index);
    wx.showToast({ title: `语言已切换`, icon: 'success' });
  },

  // 清除缓存
  onShowClear() {
    this.setData({ showClearDialog: true });
  },
  onCancelClear() {
    this.setData({ showClearDialog: false });
  },
  onConfirmClear() {
    this.setData({ showClearDialog: false });
    wx.showLoading({ title: '清除中...' });
    setTimeout(() => {
      wx.clearStorageSync();
      wx.hideLoading();
      this.setData({ cacheSize: '0 KB' });
      wx.showToast({ title: '缓存已清除', icon: 'success' });
    }, 600);
  },

  // 持久化单个设置
  saveSetting(key, value) {
    const s = storage.getSync('zhiji_settings') || {};
    s[key] = value;
    storage.setSync('zhiji_settings', s);
  }
});
