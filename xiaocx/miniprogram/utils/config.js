// utils/config.js
// 全局配置
module.exports = {
  // 学科白名单
  SUBJECTS: [
    { key: 'math', name: '数学', color: '#3D7BFF' },
    { key: 'chinese', name: '语文', color: '#E85D75' },
    { key: 'english', name: '英语', color: '#54A0FF' },
    { key: 'physics', name: '物理', color: '#A55EEA' },
    { key: 'chemistry', name: '化学', color: '#26AD66' },
    { key: 'biology', name: '生物', color: '#2BCBBA' },
    { key: 'history', name: '历史', color: '#CD853F' },
    { key: 'geography', name: '地理', color: '#5F9EA0' },
    { key: 'politics', name: '政治', color: '#DC143C' },
    { key: 'other', name: '其他', color: '#95A5A6' },
  ],
  // 难度
  DIFFICULTIES: [
    { key: 'easy', name: '简单' },
    { key: 'medium', name: '中等' },
    { key: 'hard', name: '困难' },
  ],
  // 掌握度
  MASTERY: [
    { value: 1, label: '陌生' },
    { value: 2, label: '了解' },
    { value: 3, label: '熟悉' },
    { value: 4, label: '掌握' },
    { value: 5, label: '精通' },
  ],
  // 艾宾浩斯复习节点（天）
  EBBINGHAUS_INTERVALS: [1, 2, 4, 7, 15, 30],
  // 分页默认值
  DEFAULT_PAGE_SIZE: 20,
  // AI 模型（默认值，运行时通过 getConfig 云函数从 _configs 集合动态加载）
  AI_MODEL: 'qwen-vl-plus',
  AI_TEXT_MODEL: 'qwen-turbo',
};
