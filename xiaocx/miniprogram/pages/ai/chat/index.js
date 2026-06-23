// pages/ai/chat/index.js
// AI 对话页
// 左侧 AI / 右侧用户，AI 支持简单 markdown
// 调用云函数 aiChat（ModelScope MiniMax-M3），失败时降级到本地 mock
const storage = require('../../../utils/storage.js');
const format = require('../../../utils/format.js');
const { ai } = require('../../../utils/ai-client.js');

Page({
  data: {
    // 会话 id（首次进入会创建）
    sessionId: '',
    // 消息列表
    messages: [],
    // 输入
    inputValue: '',
    // 发送中
    sending: false,
    // 滚动锚点
    scrollIntoView: '',
    // 快捷能力
    quickActions: [
      { key: 'explain',   icon: 'lightbulb', name: '讲解' },
      { key: 'example',   icon: 'pin',       name: '举例' },
      { key: 'translate', icon: 'globe',     name: '翻译' },
      { key: 'code',      icon: 'copy',      name: '写代码' },
      { key: 'summary',   icon: 'document',  name: '总结' },
    ],
    // 输入框高度
    inputBottom: 0,
  },

  onLoad(options) {
    // 创建或恢复会话
    const sessionId = options.id || ('chat_' + Date.now());
    let messages = [];
    if (options.id) {
      // 从历史继续
      const sessions = storage.getSync('ai_sessions') || {};
      messages = (sessions[options.id] && sessions[options.id].messages) || [];
    }
    this.setData({ sessionId, messages });

    // 如果携带 preset，作为首条用户消息
    if (options.preset) {
      this._sendUserMessage(options.preset);
    } else if (messages.length === 0) {
      // 首次进入：AI 主动问候
      this._pushMessage({
        role: 'ai',
        type: 'text',
        content: '你好，我是知记 AI ✨\n\n我可以帮你：\n- 解答学科问题（数学/物理/语文…）\n- 总结长文/笔记\n- 翻译、写作、写代码\n\n请直接输入你的问题吧～',
        time: Date.now(),
      });
    }
  },

  /**
   * 用户发送消息
   */
  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  onSend() {
    const value = (this.data.inputValue || '').trim();
    if (!value || this.data.sending) return;
    this.setData({ inputValue: '' });
    this._sendUserMessage(value);
  },

  /**
   * 推送用户消息并触发 AI 回复
   */
  _sendUserMessage(text) {
    const userMsg = {
      id: 'msg_' + Date.now() + '_u',
      role: 'user',
      type: 'text',
      content: text,
      time: Date.now(),
    };
    this._pushMessage(userMsg);
    this._aiReply(text);
  },

  /**
   * 真实 AI 回复：先插入 loading 占位，再调云函数
   * 失败时降级到 _buildMockReply 保证可用性
   */
  async _aiReply(prompt) {
    const loadingMsg = {
      id: 'msg_loading_' + Date.now(),
      role: 'ai',
      type: 'loading',
      content: '',
      time: Date.now(),
    };
    this._pushMessage(loadingMsg);
    this.setData({ sending: true });

    // 用于实时更新占位消息（流式渲染时同步生成 _html）
    const updateLoading = (patch) => {
      const list = this.data.messages.map(m => {
        if (m.id !== loadingMsg.id) return m;
        const merged = { ...m, ...patch };
        if (patch.content !== undefined) {
          merged._html = format.mdToNodes(patch.content);
        }
        return merged;
      });
      this.setData({ messages: list });
    };

    try {
      // 内容安全前置校验（任务书模块3-内容风控红线）
      await ai.assertSafe(prompt);

      // 读取 settings 里的系统提示词
      const settings = storage.getSync('ai_settings') || {};
      // 续接已有云函数会话；本地 sessionId 形如 chat_xxx 是临时 id，首次需传空让云函数创建
      const convId = this.data.sessionId.startsWith('chat_') ? '' : this.data.sessionId;

      const data = await ai.streamChat({
        message: prompt,
        conversationId: convId,
        systemPrompt: settings.systemPrompt || '',
        onDelta: (partial) => {
          updateLoading({ type: 'text', content: partial });
        },
      });

      // 写回云函数返回的 conversationId
      if (data && data.conversationId && this.data.sessionId.startsWith('chat_')) {
        this.setData({ sessionId: data.conversationId });
      }

      const reply = this._buildAiMsg((data && data.content) || '');
      // 替换占位消息
      const list = this.data.messages.filter(m => m.id !== loadingMsg.id);
      this.setData({ messages: [...list, reply], sending: false });
      this._saveSession();
    } catch (e) {
      console.error('[ai/chat] 真实调用失败，降级 mock：', e);
      const list = this.data.messages.filter(m => m.id !== loadingMsg.id);
      // 敏感词拦截：不降级 mock，直接提示用户
      if (e && e.code === 'SENSITIVE') {
        const reply = this._buildAiMsg('⚠️ ' + e.message);
        this.setData({ messages: [...list, reply], sending: false });
        this._saveSession();
        return;
      }
      const mockContent = this._buildMockReply(prompt).content;
      const reply = this._buildAiMsg('⚠️ AI 服务暂时不可用，已切换为模拟回复：\n\n' + mockContent);
      this.setData({ messages: [...list, reply], sending: false });
      this._saveSession();
    }
  },

  /** 统一构造 AI 文本消息（自动生成 _html 供 rich-text 渲染） */
  _buildAiMsg(content) {
    return {
      id: 'msg_' + Date.now() + '_a',
      role: 'ai',
      type: 'text',
      content: content || '',
      _html: format.mdToNodes(content || ''),
      time: Date.now(),
    };
  },

  /**
   * 根据用户输入构造 mock 回复（包含简单 markdown）
   */
  _buildMockReply(prompt) {
    const lower = (prompt || '').toLowerCase();
    let content = '';
    if (/你好|hello|hi/i.test(prompt)) {
      content = '你好！很高兴见到你 😊\n\n有什么我可以帮你的吗？\n- **学科问题**：数学、物理、英语…\n- **学习助手**：总结、翻译、写作\n- **编程**：Python、JavaScript 等';
    } else if (/翻译|translate/i.test(prompt)) {
      content = '## 翻译示例\n\n**原文**：\n> Knowledge is power.\n\n**译文**：\n> 知识就是力量。\n\n需要我翻译别的内容吗？';
    } else if (/总结|笔记/i.test(prompt)) {
      content = '### 核心要点\n1. 抓住文章主题与结构\n2. 标注关键术语与定义\n3. 用自己的话复述\n\n**复习建议**：可用 [艾宾浩斯](https://example.com) 间隔复习法';
    } else if (/代码|code|写一个/i.test(prompt)) {
      content = '下面是一个简单的示例：\n\n```javascript\n// 数组求和\nfunction sum(arr) {\n  return arr.reduce((a, b) => a + b, 0);\n}\nconsole.log(sum([1, 2, 3])); // 6\n```\n\n需要其他语言版本吗？';
    } else {
      content = `收到你的问题：**${prompt}**\n\n这是一个模拟回答。在真实场景下，我会调用通义千问模型为你生成详细解答。\n\n- 我会先理解你的问题\n- 再分步骤给出解答\n- 如有必要给出**例题**与**易错点**\n\n可以再说得具体一些吗？`;
    }
    return {
      id: 'msg_' + Date.now() + '_a',
      role: 'ai',
      type: 'text',
      content,
      time: Date.now(),
    };
  },

  /**
   * 内部方法：往 messages 列表追加
   */
  _pushMessage(msg) {
    // AI 文本消息自动生成 _html（供 rich-text 渲染 markdown）
    if (msg.role === 'ai' && msg.type === 'text' && msg.content) {
      msg._html = format.mdToNodes(msg.content);
    }
    const list = this.data.messages.concat([msg]);
    this.setData({
      messages: list,
      scrollIntoView: 'msg-' + (list.length - 1),
    });
  },

  /**
   * 快捷能力按钮（点击追加到输入框）
   */
  onQuickAction(e) {
    const { name, key } = e.currentTarget.dataset;
    const prompts = {
      explain: '请用通俗易懂的方式讲解：',
      example: '请给我举个具体的例子：',
      translate: '请帮我翻译成英文：',
      code: '请帮我写一段代码：',
      summary: '请帮我总结以下内容：',
    };
    const text = (this.data.inputValue || '') + (prompts[key] || name);
    this.setData({ inputValue: text });
  },

  /**
   * 复制 AI 消息
   */
  onCopyMsg(e) {
    const { content } = e.currentTarget.dataset;
    wx.setClipboardData({
      data: content,
      success: () => wx.showToast({ title: '已复制', icon: 'success' }),
    });
  },

  /**
   * 输入框聚焦时调整位置
   */
  onFocus(e) {
    this.setData({ inputBottom: e.detail.height || 0 });
  },
  onBlur() {
    this.setData({ inputBottom: 0 });
  },

  /**
   * 保存当前会话到 storage，供首页"最近对话"展示
   */
  _saveSession() {
    const sessions = storage.getSync('ai_sessions') || {};
    const list = storage.getSync('ai_recent_chats') || [];
    const firstUser = this.data.messages.find(m => m.role === 'user');
    const lastMsg = this.data.messages[this.data.messages.length - 1];
    sessions[this.data.sessionId] = {
      id: this.data.sessionId,
      title: firstUser ? (firstUser.content || '').slice(0, 18) : '新对话',
      messages: this.data.messages,
      updateTime: Date.now(),
    };
    storage.setSync('ai_sessions', sessions);

    // 更新最近列表（去重 + 最新置顶）
    const filtered = list.filter(i => i.id !== this.data.sessionId);
    filtered.unshift({
      id: this.data.sessionId,
      title: firstUser ? (firstUser.content || '').slice(0, 18) : '新对话',
      lastMessage: (lastMsg && lastMsg.content) || '',
      updateTime: Date.now(),
    });
    storage.setSync('ai_recent_chats', filtered.slice(0, 20));
  },

  onUnload() {
    this._saveSession();
  },

  onShareAppMessage() {
    return { title: '知记 AI 对话', path: '/pages/ai/index/index' };
  },
});
