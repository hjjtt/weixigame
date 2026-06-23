/**
 * pages/common/webview — WebView
 * 接收 url 参数、web-view 组件、mock 加载占位
 */
Page({
  data: {
    // 目标 URL
    url: '',
    // 是否正在加载
    loading: true,
    // 加载失败
    loadError: false
  },

  onLoad(options) {
    // 接收 url 参数并解码
    const url = options && options.url ? decodeURIComponent(options.url) : '';
    if (url) {
      this.setData({ url, loading: true, loadError: false });
      // 设置导航标题
      if (options.title) {
        wx.setNavigationBarTitle({ title: decodeURIComponent(options.title) });
      }
    } else {
      // 无 url 时显示错误占位
      this.setData({ loading: false, loadError: true });
    }
  },

  // web-view 加载成功
  onWebviewLoad() {
    this.setData({ loading: false });
  },

  // web-view 加载失败
  onWebviewError(e) {
    console.error('[webview] load error', e);
    this.setData({ loading: false, loadError: true });
  }
});
