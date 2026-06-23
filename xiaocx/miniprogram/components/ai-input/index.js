/**
 * AI 对话输入框
 * - 支持文字 / 图片 / 语音
 * - 自动撑高
 */
Component({
  options: { multipleSlots: true },
  properties: {
    placeholder: { type: String, value: '说点什么…' },
    value: { type: String, value: '' },
    maxLength: { type: Number, value: 2000 },
    disabled: { type: Boolean, value: false },
    showImage: { type: Boolean, value: true },
    showVoice: { type: Boolean, value: true },
    sending: { type: Boolean, value: false }
  },
  data: {
    inputHeight: 80,
    isRecording: false
  },
  methods: {
    onInput(e) {
      this.triggerEvent('input', { value: e.detail.value });
    },
    onFocus() { this.triggerEvent('focus'); },
    onBlur() { this.triggerEvent('blur'); },
    onSend() {
      if (!this.data.value || this.data.sending) return;
      this.triggerEvent('send', { value: this.data.value });
    },
    onChooseImage() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        success: res => this.triggerEvent('image', { file: res.tempFiles[0] })
      });
    },
    onVoiceStart() {
      this.setData({ isRecording: true });
      const recorder = wx.getRecorderManager();
      this._recorder = recorder;
      recorder.onStop(res => {
        this.setData({ isRecording: false });
        this.triggerEvent('voice', { file: res });
      });
      recorder.start({ format: 'mp3', duration: 60_000 });
      this.triggerEvent('voicestart');
    },
    onVoiceEnd() {
      if (this._recorder) this._recorder.stop();
    }
  }
});
