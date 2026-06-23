// pages/me/team/index.js — 团队页面
Page({
  data: {
    // 团队信息
    teamName: '知记团队',
    teamSlogan: '让知识触手可及，让学习更有温度',
    // 团队成员 mock
    members: [
      {
        id: 1,
        name: '林逸晨',
        role: '创始人 / 产品',
        avatar: '',
        intro: '连续创业者，10年教育行业经验，致力于用AI技术革新学习方式'
      },
      {
        id: 2,
        name: '苏雨涵',
        role: '技术负责人',
        avatar: '',
        intro: '全栈工程师，前大厂技术专家，主导知记AI核心架构设计'
      },
      {
        id: 3,
        name: '陈子墨',
        role: '算法工程师',
        avatar: '',
        intro: 'NLP方向硕士，专注知识图谱与智能推荐，负责AI卡片生成'
      },
      {
        id: 4,
        name: '王诗语',
        role: 'UI/UX 设计师',
        avatar: '',
        intro: '资深交互设计师，追求简洁优雅的用户体验，让学习不枯燥'
      },
      {
        id: 5,
        name: '张浩然',
        role: '运营总监',
        avatar: '',
        intro: '内容运营专家，搭建知记社区生态，连接百万学习者'
      }
    ],
    // 愿景
    vision: '我们相信，每个人都值得拥有一个智能学习伙伴。知记用AI帮助你整理笔记、生成卡片、智能复习，让碎片化知识变成系统化认知。未来三年，我们希望服务1000万学习者。',
    // 联系方式
    contact: {
      email: 'team@zhiji.app',
      wechat: 'zhiji_official',
      website: 'https://zhiji.app'
    }
  },

  /** 复制联系方式 */
  onCopyContact(e) {
    const text = e.currentTarget.dataset.value;
    wx.setClipboardData({
      data: text,
      success() {
        wx.showToast({ title: '已复制', icon: 'success' });
      }
    });
  },

  /** 分享 */
  onShareAppMessage() {
    return {
      title: '知记团队 — 让知识触手可及',
      path: '/pages/home/index/index'
    };
  }
});
