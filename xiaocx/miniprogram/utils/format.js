// utils/format.js
// 时间 / 数字 / 文件大小 / 脱敏
function pad(n) { return n < 10 ? '0' + n : '' + n; }

/** 时间戳 → 'YYYY-MM-DD HH:mm' */
function formatTime(ts, withSec = false) {
  if (!ts) return '';
  const d = new Date(ts);
  const base = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return withSec ? `${base}:${pad(d.getSeconds())}` : base;
}

/** 相对时间：刚刚 / N分钟前 / N小时前 / N天前 */
function relativeTime(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 7 * 86400000) return `${Math.floor(diff / 86400000)} 天前`;
  return formatTime(ts).split(' ')[0];
}

/** 分钟 → 'Xh Ym' */
function formatDuration(min) {
  if (!min) return '0 分钟';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h} 小时 ${m} 分钟`;
  if (h) return `${h} 小时`;
  return `${m} 分钟`;
}

/** 数字千分位 */
function formatNumber(n) {
  if (typeof n !== 'number') return n;
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 日期格式化（支持自定义） */
function formatDate(date, fmt = 'yyyy-MM-dd') {
  const d = (date instanceof Date) ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  const map = {
    yyyy: d.getFullYear(),
    MM: pad(d.getMonth() + 1),
    dd: pad(d.getDate()),
    hh: pad(d.getHours()),
    mm: pad(d.getMinutes()),
    ss: pad(d.getSeconds())
  };
  return fmt.replace(/yyyy|MM|dd|hh|mm|ss/g, k => map[k]);
}

/** 手机号脱敏 138****8000 */
function maskPhone(phone) {
  if (!phone || phone.length < 7) return phone || '';
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}

/** 身份证脱敏 */
function maskIdCard(id) {
  if (!id || id.length < 8) return id || '';
  return id.slice(0, 4) + '*'.repeat(id.length - 8) + id.slice(-4);
}

/** 文件大小 */
function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

/** 倒计时 mm:ss */
function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return pad(m) + ':' + pad(s);
}

/**
 * 简易 Markdown → rich-text nodes
 * 支持：代码块```、标题#、列表-/*、加粗**、行内代码`、链接[]()
 * 用于 AI 对话消息渲染（避免引入完整 markdown 库）
 * @param {string} md markdown 文本
 * @returns {Array} rich-text nodes 数组
 */
function mdToNodes(md) {
  if (!md) return [];
  const lines = String(md).split('\n');
  const nodes = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // 代码块 ```
    if (/^```/.test(line.trim())) {
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // 跳过结束 ```
      nodes.push({ name: 'div', attrs: { class: 'md-block' }, children: [{ type: 'text', text: codeLines.join('\n') }] });
      continue;
    }

    // 标题 # ## ###
    const hMatch = /^(#{1,3})\s+(.*)$/.exec(line);
    if (hMatch) {
      const level = hMatch[1].length;
      nodes.push({ name: 'div', attrs: { class: 'md-h' + level }, children: parseInline(hMatch[2]) });
      i++;
      continue;
    }

    // 无序列表 - 或 *
    if (/^[\-\*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[\-\*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[\-\*]\s+/, ''));
        i++;
      }
      nodes.push({ name: 'div', attrs: { class: 'md-list' }, children: items.map(t => ({ name: 'div', attrs: { class: 'md-li' }, children: [{ type: 'text', text: '• ' }, ...parseInline(t)] })) });
      continue;
    }

    // 空行
    if (line.trim() === '') { i++; continue; }

    // 普通段落
    nodes.push({ name: 'div', attrs: { class: 'md-p' }, children: parseInline(line) });
    i++;
  }
  return nodes;
}

/** 解析行内：**加粗** `代码` [链接](url) */
function parseInline(text) {
  const children = [];
  // 按顺序匹配：链接 > 加粗 > 行内代码 > 普通文本
  const regex = /(\*\*([^*]+)\*\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let last = 0;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) children.push({ type: 'text', text: text.slice(last, m.index) });
    if (m[2]) {
      // **加粗**
      children.push({ name: 'span', attrs: { class: 'md-b' }, children: [{ type: 'text', text: m[2] }] });
    } else if (m[4]) {
      // `代码`
      children.push({ name: 'span', attrs: { class: 'md-code' }, children: [{ type: 'text', text: m[4] }] });
    } else if (m[6]) {
      // [链接](url)
      children.push({ name: 'span', attrs: { class: 'md-link' }, children: [{ type: 'text', text: m[6] }] });
    }
    last = regex.lastIndex;
  }
  if (last < text.length) children.push({ type: 'text', text: text.slice(last) });
  return children;
}

module.exports = {
  formatTime, relativeTime, formatDuration, formatNumber,
  formatDate, maskPhone, maskIdCard, formatSize, formatCountdown,
  mdToNodes
};
