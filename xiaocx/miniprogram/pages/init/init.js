Page({
  data: {
    status: 'idle', // idle | loading | done | error
    result: null,
    errorMsg: ''
  },

  initDB() {
    this.setData({ status: 'loading' });
    wx.cloud.callFunction({
      name: 'initDatabase',
      config: { timeout: 120000 },
      success: (res) => {
        if (res.result && res.result.code === 0) {
          this.setData({
            status: 'done',
            result: res.result.data
          });
        } else {
          this.setData({
            status: 'error',
            errorMsg: JSON.stringify(res.result)
          });
        }
      },
      fail: (err) => {
        console.error('[initDB] 调用失败:', err);
        this.setData({
          status: 'error',
          errorMsg: err.errMsg || '调用失败'
        });
      }
    });
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/index/index' });
  }
});
