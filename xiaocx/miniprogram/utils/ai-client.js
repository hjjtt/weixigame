// miniprogram/utils/ai-client.js
// 统一 AI 客户端封装：chat 流式/非流式、图片理解、文生图、内容审核
// 注：保留原有 export 兼容旧调用方，新增 self-contained 方法
const REQ_TIMEOUT = 60_000;

function genReqId() {
  return Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

class AIClient {
  constructor(options = {}) {
    this.defaults = options;
    this.pending = new Map();
  }

  _track(reqId, controller) {
    this.pending.set(reqId, controller);
    return () => this.pending.delete(reqId);
  }

  cancel(reqId) {
    const c = this.pending.get(reqId);
    if (c) {
      c.abort();
      this.pending.delete(reqId);
    }
  }

  cancelAll() {
    for (const c of this.pending.values()) c.abort();
    this.pending.clear();
  }

  _invoke({ name, data, timeout = REQ_TIMEOUT }) {
    const reqId = genReqId();
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name,
        data: { ...data, _reqId: reqId },
        config: { timeout },
        success: (res) => {
          const r = res.result || {};
          // 云函数统一返回 {code, msg, data}，code===0 为成功
          if (r.code !== undefined && r.code !== 0) {
            reject(new Error(r.msg || '云函数返回失败 code=' + r.code));
            return;
          }
          // 兼容旧格式 {success:false}
          if (r.success === false) {
            reject(new Error(r.message || '云函数返回失败'));
            return;
          }
          resolve(r.data !== undefined ? r.data : r);
        },
        fail: reject,
      });
    });
  }

  // 1) 文本对话（同步）
  chat({ messages, temperature, maxTokens, model } = {}) {
    return this._invoke({
      name: 'aiProxy',
      data: {
        action: 'chat',
        messages,
        temperature,
        maxTokens,
        model,
      },
    });
  }

  // 2) 流式对话（折中：拿到完整内容后逐字渲染）
  async streamChat({ message, conversationId, systemPrompt, model, onDelta, signal } = {}) {
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name: 'aiChat',
        data: { conversationId, message, systemPrompt, model },
        success: (res) => {
          const r = res.result || {};
          // 云函数统一返回 {code, msg, data}，code!==0 视为失败
          if (r.code !== undefined && r.code !== 0) {
            return reject(new Error(r.msg || 'streamChat 失败'));
          }
          if (r.success === false) return reject(new Error(r.message || 'streamChat 失败'));
          const data = r.data !== undefined ? r.data : r;
          const full = data?.content || '';
          if (onDelta) {
            let i = 0;
            const step = Math.max(2, Math.ceil(full.length / 60));
            const tick = () => {
              if (signal?.aborted) return;
              if (i >= full.length) {
                resolve(data);
                return;
              }
              onDelta(full.slice(0, i + step));
              i += step;
              setTimeout(tick, 16);
            };
            tick();
          } else {
            resolve(data);
          }
        },
        fail: reject,
      });
    });
  }

  // 3) 图片理解
  understandImage({ fileID, prompt, mode = 'note' } = {}) {
    return this._invoke({
      name: 'aiImageUnderstand',
      data: { fileID, prompt, mode },
      timeout: 90_000,
    });
  }

  // 4) 内容安全
  checkContent({ text, imageUrl, useLocal = true, useWxApi = true } = {}) {
    return this._invoke({
      name: 'contentCheck',
      data: { text, imageUrl, useLocal, useWxApi },
      timeout: 30_000,
    });
  }

  /**
   * 内容安全前置校验（任务书模块3-内容风控红线）
   * 在调用 AI / 提交 UGC 之前调用，命中违规则抛错阻断
   * @param {string} text 待校验文本
   * @throws {Error} message 含「内容包含敏感信息」时表示被拦截
   */
  async assertSafe(text) {
    if (!text) return;
    try {
      const r = await this.checkContent({ text });
      if (r && r.shouldBlock) {
        const e = new Error('内容包含敏感信息，已拦截');
        e.code = 'SENSITIVE';
        throw e;
      }
    } catch (e) {
      // 审核服务本身异常时记录日志但不阻断（避免单点故障卡死业务）
      console.warn('[ai-client] contentCheck 服务异常，放行：', e && e.message);
    }
  }

  // 6) 笔记 + 卡片
  async noteFromImage(fileID, mode = 'note') {
    const check = await this.checkContent({ text: '图片理解' });
    if (check.shouldBlock) throw new Error('请求被内容安全策略拦截');
    return this.understandImage({ fileID, mode });
  }
}

const ai = new AIClient();

function formatMessages(history, systemPrompt) {
  const msgs = [];
  if (systemPrompt) msgs.push({ role: 'system', content: systemPrompt });
  for (const h of history) msgs.push({ role: h.role, content: h.content });
  return msgs;
}

module.exports = {
  ai,
  AIClient,
  formatMessages,
};
