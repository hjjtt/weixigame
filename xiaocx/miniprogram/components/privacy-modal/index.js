Component({
  options: {
    multipleSlots: true
  },
  properties: {},
  data: {
    visible: false
  },
  methods: {
    show() {
      this.setData({ visible: true });
    },
    hide() {
      this.setData({ visible: false });
    },
    /** 调用微信官方隐私授权 resolve（如果由 onNeedPrivacyAuthorization 触发） */
    _resolveWxPrivacy(event) {
      if (typeof this._privacyResolve === 'function') {
        try {
          this._privacyResolve({ event, buttonId: '' });
        } catch (e) {}
        this._privacyResolve = null;
      }
    },
    onAgree() {
      this.triggerEvent('agree');
      this._resolveWxPrivacy('agree');
      this.hide();
    },
    onDisagree() {
      this.triggerEvent('disagree');
      this._resolveWxPrivacy('disagree');
      this.hide();
    }
  }
});
