// utils/errorHandler.js
// 全局错误捕获
function init() {
  // App onError
  const app = getApp && getApp();
  if (app && app.onError) {
    const original = app.onError;
    app.onError = function (err) {
      console.error('[GlobalError]', err);
      // 上报到云函数（可选）
      // wx.cloud.callFunction({ name: 'logError', data: { err: String(err) } });
      if (typeof original === 'function') original.call(this, err);
    };
  }
  // 异步 Promise 未捕获
  if (typeof wx !== 'undefined' && wx.onUnhandledRejection) {
    wx.onUnhandledRejection((res) => {
      console.error('[UnhandledRejection]', res.reason, res.promise);
    });
  }
}

/** 业务异常统一抛出 */
class BizError extends Error {
  constructor(code, msg) {
    super(msg);
    this.code = code;
  }
}

module.exports = { init, BizError };
