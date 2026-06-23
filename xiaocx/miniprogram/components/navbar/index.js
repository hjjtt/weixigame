/**
 * 自定义导航栏
 * @description 兼容 iOS/Android，支持返回/标题/右侧按钮
 */
Component({
  options: {
    multipleSlots: true,
    addGlobalClass: true
  },
  properties: {
    title: { type: String, value: '' },
    showBack: { type: Boolean, value: true },
    transparent: { type: Boolean, value: false },
    background: { type: String, value: '#ffffff' },
    color: { type: String, value: '#1F2937' },
    rightText: { type: String, value: '' }
  },
  data: {
    statusBarHeight: 20,
    navBarHeight: 44
  },
  lifetimes: {
    attached: function() {
      try {
        var windowInfo = wx.getWindowInfo();
        var menu = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect();
        var sbh = windowInfo.statusBarHeight || 20;
        var navH = menu ? (menu.top + menu.height / 2) * 2 + 8 : 44;
        this.setData({ statusBarHeight: sbh, navBarHeight: navH });
      } catch (e) { console.error(e); }
    }
  },
  methods: {
    onBack: function() {
      var pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack({ delta: 1 });
      } else {
        wx.switchTab({ url: '/pages/home/index/index' });
      }
    },
    onRight: function() {
      this.triggerEvent('right');
    }
  }
});
