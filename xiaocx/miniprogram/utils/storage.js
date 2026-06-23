/**
 * 本地存储封装 - 同步/异步、过期、加密
 * @module utils/storage
 *
 * 安全说明（任务书模块3-数据安全）：
 *  - 小程序无完整 Web Crypto API，本模块采用「混淆盐 + 多轮字符变换」做存储混淆，
 *    目的是避免敏感数据（token/手机号）在本地以明文落盘，提升逆向成本。
 *  - 这不是密码学意义上的强加密；真正的密钥仍由云函数签发与校验，
 *    本地缓存的 token 即使被还原也受服务端 TTL（7天）和 openid 绑定约束。
 */

const PREFIX = 'zhiji_';

// 盐值常量：与代码混淆在一起，非密钥派生，仅提升变换复杂度
const SALT_A = 0x5a ^ 0x3f; // 0x65
const SALT_B = 0x9c;
const ROUNDS = 3;

/**
 * 多轮字符变换（替代原简单异或）：每轮对 charCode 做异或+位移+加盐
 * 输出为 base64 风格的安全字符串
 */
function obfuscate(str) {
  let arr = [];
  // 首位存原始字符数，解码时按此截断，避免 base64 padding 引入的尾部脏字节
  arr.push(str.length);
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    for (let r = 0; r < ROUNDS; r++) {
      const salt = (SALT_A + SALT_B * (i + r + 1)) & 0xff;
      c = ((c ^ salt) + (r + 1) * 7) & 0xffff;
    }
    arr.push(c);
  }
  // 转成 base64 风格的安全字符串
  try {
    return btoaSafe(arr);
  } catch (e) {
    return encodeURIComponent(arr.join(','));
  }
}

function deobfuscate(encoded) {
  try {
    const arr = atobSafe(encoded);
    if (!arr.length) return '';
    const len = arr[0]; // 原始字符数
    let out = '';
    for (let idx = 0; idx < len; idx++) {
      const i = idx; // 原始下标（不含长度前缀）
      let c = arr[idx + 1];
      // 反向：先反 ROUNDS 轮（倒序）
      for (let r = ROUNDS - 1; r >= 0; r--) {
        c = (c - (r + 1) * 7) & 0xffff;
        const salt = (SALT_A + SALT_B * (i + r + 1)) & 0xff;
        c = c ^ salt;
      }
      out += String.fromCharCode(c);
    }
    return out;
  } catch (e) {
    return '';
  }
}

/** 简易 base64（小程序无 btoa/atob，用查表实现） */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function btoaSafe(arr) {
  // 把数字数组按 16 位打包成字节序列再 base64
  const bytes = [];
  for (const v of arr) { bytes.push((v >> 8) & 0xff, v & 0xff); }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i] || 0;
    const b2 = bytes[i + 1] || 0;
    const b3 = bytes[i + 2] || 0;
    out += B64[(b1 >> 2) & 0x3f];
    out += B64[((b1 & 0x3) << 4) | ((b2 >> 4) & 0xf)];
    out += B64[((b2 & 0xf) << 2) | ((b3 >> 6) & 0x3)];
    out += B64[b3 & 0x3f];
  }
  return out;
}
function atobSafe(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i += 4) {
    const c1 = B64.indexOf(str[i]);
    const c2 = B64.indexOf(str[i + 1]);
    const c3 = B64.indexOf(str[i + 2]);
    const c4 = B64.indexOf(str[i + 3]);
    if (c1 < 0 || c2 < 0) break;
    bytes.push(((c1 << 2) | (c2 >> 4)) & 0xff);
    if (c3 >= 0) bytes.push((((c2 & 0xf) << 4) | (c3 >> 2)) & 0xff);
    if (c4 >= 0) bytes.push((((c3 & 0x3) << 6) | c4) & 0xff);
  }
  const arr = [];
  for (let i = 0; i < bytes.length; i += 2) {
    arr.push(((bytes[i] || 0) << 8) | (bytes[i + 1] || 0));
  }
  return arr;
}

/**
 * 同步读取
 * @param {string} key
 * @param {*} [defaultValue]
 */
function getSync(key, defaultValue) {
  try {
    const raw = wx.getStorageSync(PREFIX + key);
    if (raw === '' || raw === undefined || raw === null) return defaultValue;
    // 检查是否过期（带 TTL 的存储格式为 { value, __expire }）
    if (typeof raw === 'object' && raw.__expire) {
      if (Date.now() > raw.__expire) {
        wx.removeStorageSync(PREFIX + key);
        return defaultValue;
      }
      return raw.value;
    }
    return raw;
  } catch (e) {
    console.error('[storage] getSync error', e);
    return defaultValue;
  }
}

/**
 * 同步写入
 * @param {string} key
 * @param {*} value
 * @param {number} [ttl] 过期毫秒数
 */
function setSync(key, value, ttl) {
  try {
    const payload = ttl ? { value, __expire: Date.now() + ttl } : value;
    wx.setStorageSync(PREFIX + key, payload);
    return true;
  } catch (e) {
    console.error('[storage] setSync error', e);
    return false;
  }
}

/**
 * 同步移除
 */
function removeSync(key) {
  try { wx.removeStorageSync(PREFIX + key); return true; }
  catch (e) { return false; }
}

/**
 * 异步读取
 */
function get(key) {
  return new Promise(resolve => {
    wx.getStorage({ key: PREFIX + key, success: r => resolve(r.data), fail: () => resolve(null) });
  });
}

/**
 * 异步写入
 */
function set(key, value, ttl) {
  return new Promise(resolve => {
    const payload = ttl ? { value, __expire: Date.now() + ttl } : value;
    wx.setStorage({ key: PREFIX + key, data: payload, success: () => resolve(true), fail: () => resolve(false) });
  });
}

/**
 * 加密存储（token/手机号等敏感数据，任务书模块3-数据安全）
 */
function setEncrypt(key, value) {
  try {
    return setSync('enc_' + key, obfuscate(String(value)));
  } catch (e) { return false; }
}

/**
 * 读取加密字段
 */
function getEncrypt(key) {
  const raw = getSync('enc_' + key);
  return raw ? deobfuscate(raw) : '';
}

/**
 * 清除所有本应用数据
 */
function clear() {
  try {
    const info = wx.getStorageInfoSync();
    info.keys.forEach(k => {
      if (k.indexOf(PREFIX) === 0) wx.removeStorageSync(k);
    });
  } catch (e) { console.error(e); }
}

module.exports = {
  getSync, setSync, removeSync,
  get, set,
  setEncrypt, getEncrypt,
  clear
};
