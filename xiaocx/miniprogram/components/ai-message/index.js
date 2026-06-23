/**
 * AI 消息气泡组件
 * - 支持 Markdown（粗体/标题/列表/代码块/行内代码/链接）
 * - 代码高亮（简化版：根据语言打 class）
 * - 复制 / 点赞 / 点踩 / 重新生成
 * - 流式打字光标
 */
Component({
  options: {
    styleIsolation: 'apply-shared',
  },
  properties: {
    content: { type: String, value: '' },
    streaming: { type: Boolean, value: false },
    messageId: { type: String, value: '' },
  },
  data: {
    blocks: [], // [{type:'md'|'code', lang, text}]
  },
  observers: {
    'content, streaming': function (content) {
      this._parseMarkdown(content || '');
    },
  },
  lifetimes: {
    attached() {
      this._parseMarkdown(this.data.content || '');
    },
  },
  methods: {
    _parseMarkdown(text) {
      const blocks = [];
      const lines = text.split('\n');
      let inCode = false;
      let codeLang = '';
      let codeBuf = [];
      let mdBuf = [];

      const flushMd = () => {
        if (mdBuf.length) {
          const text = mdBuf.join('\n');
          blocks.push({ type: 'md', text, html: this._renderInline(text) });
          mdBuf = [];
        }
      };
      const flushCode = () => {
        blocks.push({ type: 'code', lang: codeLang || 'text', text: codeBuf.join('\n') });
        codeBuf = [];
        codeLang = '';
      };

      for (const line of lines) {
        const m = line.match(/^```(\w*)/);
        if (m && !inCode) {
          flushMd();
          inCode = true;
          codeLang = m[1] || '';
          continue;
        }
        if (line.startsWith('```') && inCode) {
          flushCode();
          inCode = false;
          continue;
        }
        if (inCode) {
          codeBuf.push(line);
        } else {
          mdBuf.push(line);
        }
      }
      if (inCode) flushCode();
      else flushMd();
      this.setData({ blocks });
    },

    _renderInline(text) {
      if (!text) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/^###\s?(.*)$/gm, '<view class="md-h3">$1</view>')
        .replace(/^##\s?(.*)$/gm, '<view class="md-h2">$1</view>')
        .replace(/^#\s?(.*)$/gm, '<view class="md-h1">$1</view>')
        .replace(/\*\*(.+?)\*\*/g, '<text class="md-b">$1</text>')
        .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<text class="md-i">$1</text>')
        .replace(/`([^`]+)`/g, '<text class="md-code">$1</text>')
        .replace(/\[(.+?)\]\((https?:\/\/.+?)\)/g, '<text class="md-link" data-url="$2" catchtap="onTapLink">$1</text>')
        .replace(/^\s*[-*]\s+(.+)$/gm, '<view class="md-li">• $1</view>')
        .replace(/^\s*(\d+)\.\s+(.+)$/gm, '<view class="md-li">$1. $2</view>')
        .replace(/\n/g, '<br/>');
    },

    onTapLink(e) {
      const url = e.currentTarget.dataset.url;
      if (!url) return;
      wx.setClipboardData({ data: url, success: () => wx.showToast({ title: '链接已复制' }) });
    },

    onCopy() {
      wx.setClipboardData({
        data: this.data.content,
        success: () => wx.showToast({ title: '已复制', icon: 'success' }),
      });
      this.triggerEvent('copy', { content: this.data.content });
    },

    onThumbsUp() {
      this.triggerEvent('feedback', { id: this.data.messageId, type: 'up' });
    },

    onThumbsDown() {
      this.triggerEvent('feedback', { id: this.data.messageId, type: 'down' });
    },

    onRegenerate() {
      this.triggerEvent('regenerate', { id: this.data.messageId });
    },

    onShare() {
      this.triggerEvent('share', { content: this.data.content });
    },
  },
});
