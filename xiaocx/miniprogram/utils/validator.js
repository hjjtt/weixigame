/**
 * 表单验证
 * @module utils/validator
 */

const REGEX = {
  phone:    /^1[3-9]\d{9}$/,
  email:    /^[\w-]+(\.[\w-]+)*@[\w-]+(\.[\w-]+)+$/,
  idCard:   /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/,
  password: /^(?=.*[A-Za-z])(?=.*\d)[\w!@#$%^&*]{8,20}$/,
  url:      /^https?:\/\/.+/,
  number:   /^\d+(\.\d+)?$/,
  chinese:  /^[一-龥]+$/
};

/**
 * 校验手机号
 */
function isPhone(v) { return REGEX.phone.test(String(v)); }

/**
 * 校验邮箱
 */
function isEmail(v) { return REGEX.email.test(String(v)); }

/**
 * 校验身份证
 */
function isIdCard(v) { return REGEX.idCard.test(String(v)); }

/**
 * 校验密码强度
 */
function isPassword(v) { return REGEX.password.test(String(v)); }

/**
 * 是否为空
 */
function isEmpty(v) {
  if (v == null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object') return Object.keys(v).length === 0;
  return false;
}

/**
 * 单字段验证
 * @param {*} value
 * @param {string} rule 'phone' | 'email' | 'required' | ...
 */
function validate(value, rule) {
  if (rule === 'required') return !isEmpty(value) || '此项必填';
  if (rule === 'phone')    return isPhone(value) || '手机号格式错误';
  if (rule === 'email')    return isEmail(value) || '邮箱格式错误';
  if (rule === 'idCard')   return isIdCard(value) || '身份证号错误';
  if (rule === 'password') return isPassword(value) || '密码需 8-20 位含字母数字';
  return true;
}

/**
 * 批量验证表单
 * @param {object} data 表单数据
 * @param {object} rules { field: rule }
 * @returns {{ok:boolean, errors:object}}
 */
function validateForm(data, rules) {
  const errors = {};
  for (const field of Object.keys(rules)) {
    const r = validate(data[field], rules[field]);
    if (r !== true) errors[field] = r;
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

module.exports = {
  REGEX,
  isPhone, isEmail, isIdCard, isPassword,
  isEmpty,
  validate,
  validateForm
};
