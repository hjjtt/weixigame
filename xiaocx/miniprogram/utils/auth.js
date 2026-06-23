/**
 * 认证模块 - 微信登录、用户信息、角色判断
 * @module utils/auth
 */
const storage = require('./storage.js');
const request = require('./request.js');

const TOKEN_KEY = 'zhiji_token';
const USERINFO_KEY = 'zhiji_user_info';

/**
 * 检查是否登录（token + userInfo 双重判断）
 */
function isLoggedIn() {
  // token 走加密存储（任务书模块3-数据安全），userInfo 明文（非敏感）
  const token = storage.getEncrypt(TOKEN_KEY) || storage.getSync(TOKEN_KEY);
  const userInfo = storage.getSync(USERINFO_KEY);
  return !!(token && userInfo && userInfo.isProfileCompleted);
}

/**
 * 检查是否管理员（基于 users 集合 role 字段）
 */
function isAdmin() {
  const userInfo = storage.getSync(USERINFO_KEY);
  return !!(userInfo && userInfo.role === 'admin');
}

/**
 * 微信一键登录
 * - wx.login() 拿 code
 * - 调云函数 login
 * - 缓存 token 与 userInfo
 * - 同步更新 app.globalData
 * @returns {Promise<{token:string, openid:string, userInfo:object, isNew:boolean}>}
 */
function login() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: async res => {
        if (!res.code) return reject(new Error('获取 code 失败'));
        try {
          const data = await request.callFunction('login', { code: res.code });
          if (data && data.token) {
            // token 走加密存储（任务书模块3-数据安全）
            storage.setEncrypt(TOKEN_KEY, data.token);
          }
          if (data && data.userInfo) {
            storage.setSync(USERINFO_KEY, data.userInfo);
          }
          // 同步到 globalData
          const app = getApp();
          if (app && app.globalData) {
            app.globalData.token = data.token;
            app.globalData.openid = data.openid;
            app.globalData.userInfo = data.userInfo;
            app.globalData.isLogged = !!(data.userInfo && data.userInfo.isProfileCompleted);
            if (typeof app.notifyUserInfoChange === 'function') {
              app.notifyUserInfoChange(data.userInfo);
            }
          }
          resolve(data);
        } catch (e) { reject(e); }
      },
      fail: err => reject(err)
    });
  });
}

/**
 * 完善/更新用户资料
 * - 支持头像（cloud:// 或 https:// 链接）与昵称
 * - 区分首次完善 / 重复更新
 * @param {{nickName?:string, avatarUrl?:string}} profile
 */
function updateProfile(profile) {
  return new Promise((resolve, reject) => {
    if (!profile || (!profile.nickName && !profile.avatarUrl)) {
      return reject(new Error('昵称和头像至少需要一个'));
    }
    request.callFunction('getUserProfile', {
      nickName: profile.nickName || '',
      avatarUrl: profile.avatarUrl || ''
    }).then(res => {
      if (res && res.userInfo) {
        storage.setSync(USERINFO_KEY, res.userInfo);
        const app = getApp();
        if (app && app.globalData) {
          app.globalData.userInfo = res.userInfo;
          app.globalData.isLogged = true;
          if (typeof app.notifyUserInfoChange === 'function') {
            app.notifyUserInfoChange(res.userInfo);
          }
        }
      }
      resolve(res);
    }).catch(reject);
  });
}

/**
 * 获取用户信息（兼容旧 API）：直接从 storage 读
 */
function getUserProfile() {
  return storage.getSync(USERINFO_KEY) || null;
}

/**
 * 获取手机号
 * @param {object} e button getPhoneNumber 事件对象
 */
function getPhoneNumber(e) {
  return new Promise((resolve, reject) => {
    if (!e.detail.cloudID) return reject(new Error('用户拒绝授权'));
    wx.cloud.callFunction({
      name: 'getPhone',
      data: { cloudID: e.detail.cloudID }
    }).then(res => {
      const phone = res.result && res.result.phone;
      if (!phone) return reject(new Error('手机号解析失败'));
      storage.setEncrypt('phone', phone);
      resolve(phone);
    }).catch(reject);
  });
}

/**
 * 检查登录态，未登录跳转登录页
 * @param {boolean} [redirect=true] false 则只返回 false
 */
function checkLogin(redirect = true) {
  if (isLoggedIn()) return true;
  if (!redirect) return false;
  wx.navigateTo({ url: '/pages/user/login/login' });
  return false;
}

/**
 * 检查管理员：未登录跳登录；非管理员 toast 提示
 */
function checkAdmin() {
  if (!isLoggedIn()) {
    wx.navigateTo({ url: '/pages/user/login/login' });
    return false;
  }
  if (!isAdmin()) {
    wx.showToast({ title: '无权访问', icon: 'none' });
    return false;
  }
  return true;
}

/**
 * 退出登录：清除 token + userInfo + globalData
 */
function logout() {
  storage.removeSync(TOKEN_KEY);
  storage.removeSync('enc_' + TOKEN_KEY);
  storage.removeSync(USERINFO_KEY);
  const app = getApp();
  if (app && app.globalData) {
    app.globalData.token = '';
    app.globalData.openid = '';
    app.globalData.userInfo = null;
    app.globalData.isLogged = false;
    if (typeof app.notifyUserInfoChange === 'function') {
      app.notifyUserInfoChange(null);
    }
  }
}

module.exports = {
  TOKEN_KEY,
  USERINFO_KEY,
  isLoggedIn,
  isAdmin,
  login,
  updateProfile,
  getUserProfile,
  getPhoneNumber,
  checkLogin,
  checkAdmin,
  logout
};
