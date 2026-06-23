/**
 * 分享卡片 / 海报生成
 * - 支持纯数据渲染 + 海报导出
 */
Component({
  properties: {
    cardData: { type: Object, value: {} }, // { title, content, cover, tag, qrcode }
    showActions: { type: Boolean, value: true }
  },
  data: {
    posterPath: ''
  },
  methods: {
    onShareApp() {
      this.triggerEvent('shareapp', { data: this.data.cardData });
    },
    onShareTimeline() {
      this.triggerEvent('sharetimeline', { data: this.data.cardData });
    },
    onSavePoster() {
      // 调用 canvas 生成海报（演示版用提示替代）
      wx.showLoading({ title: '生成中...' });
      setTimeout(() => {
        wx.hideLoading();
        this.triggerEvent('save', { data: this.data.cardData });
        wx.showToast({ title: '已保存到相册', icon: 'success' });
      }, 800);
    }
  }
});
