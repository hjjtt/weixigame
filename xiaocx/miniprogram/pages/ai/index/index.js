// pages/ai/index/index.js AI 助手主页
Page({
  data: {
    loading: true,
    greeting: '你好，我是小知 AI',
    shortcuts: [
      { icon: 'camera', label: '拍照解题', url: '/pages/ai/photo-solve/index', color: '#3B82F6', bg: '#DBEAFE' },
      { icon: 'note',   label: '总结笔记', url: '/pages/ai/summarize/index',   color: '#10B981', bg: '#D1FAE5' },
      { icon: 'card',     label: '生成卡片', url: '/pages/ai/card-workshop/index', color: '#A855F7', bg: '#F3E8FF' },
      { icon: 'robot-red', label: '智能问答', url: '/pages/ai/chat/index',       color: '#F43F5E', bg: '#FFE4E6' },
    ],
    recentChats: [
      { id: 1, title: '二次函数求最值', time: '2小时前', preview: '已为您生成解题步骤...' },
      { id: 2, title: '英语作文模板', time: '昨天', preview: '推荐使用三段式结构...' },
      { id: 3, title: '化学方程式配平', time: '3天前', preview: '配平步骤：1.标化合价...' },
    ],
  },
  onLoad() { setTimeout(() => { this.setData({ loading: false }); }, 400); },
  goChat() { wx.navigateTo({ url: '/pages/ai/chat/index' }); },
  goShortcut(e) { wx.navigateTo({ url: e.currentTarget.dataset.url }); },
  goHistory() { wx.navigateTo({ url: '/pages/ai/history/index' }); },
  goChatDetail(e) { wx.navigateTo({ url: '/pages/ai/chat/index?id=' + e.currentTarget.dataset.id }); },
  onShareAppMessage() {
    return { title: '知记 Zhiji AI - 拍照解题、笔记总结、智能问答', path: '/pages/ai/index/index' };
  },
});
