// utils/router.js
// 路由封装：navigateTo / redirectTo / switchTab / reLaunch / back
// 含登录守卫 + 拦截器
const auth = require('./auth.js');

/** 受保护页面的 onLoad 通用守卫 */
function guardPage(loginUrl = '/pages/login/index') {
  if (auth.checkLogin()) return true;
  wx.redirectTo({ url: loginUrl });
  return false;
}

/** 拼接 query */
function buildUrl(url, params = {}) {
  const keys = Object.keys(params).filter(k => params[k] != null);
  if (!keys.length) return url;
  const query = keys.map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&');
  return url + (url.indexOf('?') >= 0 ? '&' : '?') + query;
}

/** navigateTo 带登录守卫 */
function navigateTo(url, params, options = {}) {
  if (options.requireLogin && !auth.checkLogin(false)) {
    wx.redirectTo({ url: '/pages/login/index' });
    return Promise.reject(new Error('未登录'));
  }
  return new Promise((resolve, reject) => {
    wx.navigateTo({
      url: buildUrl(url, params),
      success: res => resolve(res),
      fail: err => reject(err)
    });
  });
}

/** redirectTo */
function redirectTo(url, params) {
  return new Promise((resolve, reject) => {
    wx.redirectTo({
      url: buildUrl(url, params),
      success: res => resolve(res),
      fail: err => reject(err)
    });
  });
}

/** switchTab */
function switchTab(url) {
  return new Promise((resolve, reject) => {
    wx.switchTab({
      url,
      success: res => resolve(res),
      fail: err => reject(err)
    });
  });
}

/** reLaunch */
function reLaunch(url, params) {
  return new Promise((resolve, reject) => {
    wx.reLaunch({
      url: buildUrl(url, params),
      success: res => resolve(res),
      fail: err => reject(err)
    });
  });
}

/** navigateBack */
function navigateBack(delta = 1) {
  return new Promise(resolve => {
    wx.navigateBack({ delta, success: res => resolve(res) });
  });
}

/** 拦截器 */
const interceptors = [];
function use(fn) { interceptors.push(fn); }
async function runWithInterceptor(url, params, next) {
  let handled = false;
  for (const fn of interceptors) {
    if (handled) break;
    try {
      const r = await fn(url, params, () => { handled = true; });
      if (r && typeof r === 'string') url = r;
    } catch (e) { console.error('[router] interceptor', e); }
  }
  if (!handled) return next(url, params);
}

module.exports = {
  guardPage,
  buildUrl,
  navigateTo,
  redirectTo,
  switchTab,
  reLaunch,
  navigateBack,
  use,
  runWithInterceptor
};
