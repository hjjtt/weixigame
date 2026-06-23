/**
 * 云函数统一请求封装
 * @module utils/request
 */

/**
 * Loading 计数器（支持并发）
 */
let loadingCount = 0;
function showLoading(title = '加载中') {
  if (loadingCount === 0) wx.showLoading({ title, mask: true });
  loadingCount++;
}
function hideLoading() {
  loadingCount = Math.max(0, loadingCount - 1);
  if (loadingCount === 0) wx.hideLoading();
}

/**
 * 统一错误提示
 * @param {string|Error} err
 */
function showError(err) {
  const msg = (err && (err.errMsg || err.message)) || '请求失败';
  wx.showToast({ title: msg.length > 20 ? msg.slice(0, 20) + '...' : msg, icon: 'none' });
}

/**
 * 调用云函数
 * @param {string} name 云函数名
 * @param {object} data 参数
 * @param {object} [options] { loading, silent }
 * @returns {Promise<object>}
 */
function callFunction(name, data = {}, options = {}) {
  const { loading = false, silent = false } = options;
  if (loading) showLoading();
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({ name, data })
      .then(res => {
        if (loading) hideLoading();
        if (res && res.result && res.result.code === 0) {
          resolve(res.result.data);
        } else {
          const msg = (res && res.result && res.result.msg) || '业务异常';
          if (!silent) showError(msg);
          reject(new Error(msg));
        }
      })
      .catch(err => {
        if (loading) hideLoading();
        console.error(`[request] ${name} 调用失败`, err);
        if (!silent) showError(err);
        reject(err);
      });
  });
}

module.exports = {
  callFunction,
  showLoading,
  hideLoading,
  showError
};
