// pages/home/about/index.js
// 关于页面：Logo、项目介绍、团队成员、联系方式、协议入口

Page({
  data: {
    // 基本信息
    appName: '知记 Zhiji',
    version: 'V1.0.0',
    slogan: 'AI 笔记总结与知识卡片',
    logoUrl: '/assets/logo.png',

    // 项目介绍
    intros: [
      '知记是一款基于 AI 的智能学习助手。通过拍照录入笔记，AI 自动识别并生成结构化知识卡片，帮助你高效整理课堂内容。',
      '结合艾宾浩斯遗忘曲线，知记会智能安排复习计划，科学规划每一次复习，让记忆更加持久。支持 AI 对话答疑，随时解决学习疑问。'
    ],

    // 团队成员
    teamMembers: [
      { id: 't1', name: '张晓明', role: '产品设计',   avatar: '' },
      { id: 't2', name: '李思远', role: '前端开发',   avatar: '' },
      { id: 't3', name: '王雨桐', role: 'AI 算法',    avatar: '' },
      { id: 't4', name: '陈宇航', role: '后端开发',   avatar: '' },
      { id: 't5', name: '赵星瑶', role: '测试 & 运营', avatar: '' }
    ],

    // 联系方式
    contact: {
      email: 'zhiji@support.com',
      qqGroup: '123456789',
      wechat: 'zhiji_official'
    },

    // 协议入口
    agreements: [
      { id: 'service',  title: '用户服务协议', url: '' },
      { id: 'privacy',  title: '隐私政策',     url: '' },
      { id: 'openSource', title: '开源许可证', url: '' }
    ]
  },

  onLoad() {},

  /** 复制联系方式 */
  onCopyContact(e) {
    const { text, label } = e.currentTarget.dataset;
    wx.setClipboardData({
      data: text,
      success() {
        wx.showToast({ title: `${label}已复制`, icon: 'success' });
      }
    });
  },

  /** 协议点击 */
  onAgreementTap(e) {
    const { title } = e.currentTarget.dataset;
    wx.showToast({ title: `${title}开发中`, icon: 'none' });
  }
});
