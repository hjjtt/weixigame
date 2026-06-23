/**
 * initDatabase — 一键初始化数据库
 *
 * 功能：
 *   1. 创建 14 个集合
 *   2. 导入预置种子数据（subjects 字典、configs 配置、示例笔记/卡片）
 *   3. 建立索引
 *
 * 调用方式：在小程序中调用一次即可
 */

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// ==================== 集合清单 ====================
// ⚠️ 微信云开发禁止集合名以 _ 开头，故使用 admins/configs/audit_logs/stats_daily
const COLLECTIONS = [
  'users', 'notes', 'summaries', 'cards', 'review_logs',
  'conversations', 'messages', 'favorites', 'subjects', 'feedback', 'share_logs',
  'admins', 'configs', 'audit_logs', 'stats_daily', 'ai_usage'
];

// ==================== 种子数据 ====================

// 学科字典
const SUBJECTS_SEED = [
  { code: 'chinese', name: '语文', icon: '', color: '#EF4444', parentId: '0', sort: 1, isEnabled: true },
  { code: 'math', name: '数学', icon: '', color: '#F59E0B', parentId: '0', sort: 2, isEnabled: true },
  { code: 'english', name: '英语', icon: '', color: '#3B82F6', parentId: '0', sort: 3, isEnabled: true },
  { code: 'physics', name: '物理', icon: '', color: '#8B5CF6', parentId: '0', sort: 4, isEnabled: true },
  { code: 'chemistry', name: '化学', icon: '', color: '#10B981', parentId: '0', sort: 5, isEnabled: true },
  { code: 'biology', name: '生物', icon: '', color: '#06B6D4', parentId: '0', sort: 6, isEnabled: true },
  { code: 'history', name: '历史', icon: '', color: '#D97706', parentId: '0', sort: 7, isEnabled: true },
  { code: 'geography', name: '地理', icon: '', color: '#059669', parentId: '0', sort: 8, isEnabled: true },
  { code: 'politics', name: '政治', icon: '', color: '#DC2626', parentId: '0', sort: 9, isEnabled: true },
  { code: 'other', name: '其他', icon: '', color: '#6B7280', parentId: '0', sort: 99, isEnabled: true }
];

// 系统配置
const CONFIGS_SEED = [
  { key: 'ai.qwen.endpoint', value: 'https://api-inference.modelscope.cn/v1', category: 'ai', description: 'Qwen API 地址', isEnabled: true },
  { key: 'ai.qwen.model', value: 'Qwen/Qwen3-VL-8B-Instruct', category: 'ai', description: 'AI 模型名称', isEnabled: true },
  { key: 'ai.qwen.maxTokens', value: 2000, category: 'ai', description: '单次最大 token', isEnabled: true },
  { key: 'ai.quota.dailyFree', value: 10, category: 'ai', description: '免费用户每日 AI 额度', isEnabled: true },
  { key: 'ai.quota.dailyMember', value: 100, category: 'ai', description: '会员每日 AI 额度', isEnabled: true },
  { key: 'pricing.monthly', value: 9.9, category: 'pricing', description: '月卡价格（元）', isEnabled: true },
  { key: 'pricing.yearly', value: 68, category: 'pricing', description: '年卡价格（元）', isEnabled: true },
  { key: 'notice.welcome', value: '欢迎使用知记！拍照笔记，AI 帮你总结～', category: 'notice', description: '欢迎公告', isEnabled: true },
  { key: 'feature.shareEnabled', value: true, category: 'feature', description: '分享功能开关', isEnabled: true },
  { key: 'feature.reviewEnabled', value: true, category: 'feature', description: '复习功能开关', isEnabled: true }
];

// 示例笔记数据
const DEMO_NOTES = [
  {
    title: '光的折射定律',
    subject: 'physics',
    sourceType: 1,
    images: [],
    ocrText: '光从一种介质斜射入另一种介质时，传播方向发生偏折，这种现象叫做光的折射。\n折射定律：n₁sinθ₁ = n₂sinθ₂\n其中 n 为折射率，θ 为入射角/折射角。\n全反射条件：光从光密介质到光疏介质，入射角≥临界角。',
    tags: ['光学', '折射', '高考必考'],
    status: 2,
    isPublic: true,
    viewCount: 42,
    createTime: new Date('2026-06-10'),
    updateTime: new Date('2026-06-10')
  },
  {
    title: '二次函数图像与性质',
    subject: 'math',
    sourceType: 1,
    images: [],
    ocrText: '二次函数 y = ax² + bx + c (a≠0)\n顶点坐标：(-b/2a, (4ac-b²)/4a)\n对称轴：x = -b/2a\na>0 开口向上，a<0 开口向下\n判别式 Δ = b²-4ac：\n  Δ>0 两个不等实根\n  Δ=0 两个相等实根\n  Δ<0 无实根',
    tags: ['函数', '图像', '二次函数'],
    status: 2,
    isPublic: true,
    viewCount: 38,
    createTime: new Date('2026-06-12'),
    updateTime: new Date('2026-06-12')
  },
  {
    title: '英语虚拟语气',
    subject: 'english',
    sourceType: 1,
    images: [],
    ocrText: '虚拟语气（Subjunctive Mood）\n\n1. 与现在事实相反：If + 主语 + did/were, 主语 + would/could/might + do\n   例：If I were you, I would study harder.\n\n2. 与过去事实相反：If + 主语 + had done, 主语 + would/could/might + have done\n   例：If he had come earlier, he would not have missed the bus.\n\n3. 与将来事实相反：If + 主语 + should do / were to do, 主语 + would + do',
    tags: ['语法', '虚拟语气', '高考'],
    status: 2,
    isPublic: false,
    viewCount: 15,
    createTime: new Date('2026-06-14'),
    updateTime: new Date('2026-06-14')
  }
];

// 示例知识卡片
const DEMO_CARDS = [
  // 物理
  {
    front: '光的折射定律公式是什么？',
    back: 'n₁sinθ₁ = n₂sinθ₂，其中 n 为折射率，θ 为光线与法线的夹角。',
    hint: '想想 Snell 怎么说的',
    subject: 'physics',
    cardType: 1,
    tags: ['物理', '光学', '折射'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: true,
    isDeleted: false,
    createTime: new Date('2026-06-10')
  },
  {
    front: '什么是全反射？发生条件是什么？',
    back: '光从光密介质射向光疏介质时，当入射角≥临界角，光线全部反射回原介质，不再有折射光。',
    hint: '想想光纤的原理',
    subject: 'physics',
    cardType: 1,
    tags: ['物理', '光学', '全反射'],
    difficulty: 3,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-10')
  },
  {
    front: '牛顿第二定律的公式和含义？',
    back: 'F = ma\nF 是合外力（N），m 是质量（kg），a 是加速度（m/s²）\n加速度与合外力成正比，与质量成反比。',
    hint: '力是改变运动状态的原因',
    subject: 'physics',
    cardType: 1,
    tags: ['物理', '力学', '牛顿定律'],
    difficulty: 1,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-10')
  },
  // 数学
  {
    front: '二次函数 y=ax²+bx+c 的顶点坐标公式？',
    back: '(-b/2a, (4ac-b²)/4a)',
    hint: '配方法推导',
    subject: 'math',
    cardType: 4,
    tags: ['数学', '函数', '二次函数'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: true,
    isDeleted: false,
    createTime: new Date('2026-06-12')
  },
  {
    front: '二次函数判别式 Δ=b²-4ac >0 说明什么？',
    back: '方程 ax²+bx+c=0 有两个不相等的实数根。',
    hint: 'Δ 决定根的情况',
    subject: 'math',
    cardType: 1,
    tags: ['数学', '方程', '判别式'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-12')
  },
  {
    front: '等差数列的通项公式和求和公式？',
    back: '通项：an = a1 + (n-1)d\n求和：Sn = n(a1+an)/2 = na1 + n(n-1)d/2\nd 为公差',
    hint: '每一项与前一项的差相等',
    subject: 'math',
    cardType: 1,
    tags: ['数学', '数列', '等差数列'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-12')
  },
  // 英语
  {
    front: '与现在事实相反的虚拟语气句型？',
    back: 'If + 主语 + 动词过去式/were, 主语 + would/could/might + 动词原形\n例：If I were you, I would study harder.',
    hint: '时态退一步',
    subject: 'english',
    cardType: 1,
    tags: ['英语', '语法', '虚拟语气'],
    difficulty: 3,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-14')
  },
  {
    front: '虚拟语气中 If he ___ (come) earlier, he would not have missed the bus. 填什么？',
    back: 'had come\n这是与过去事实相反的虚拟语气，if 从句用过去完成时。',
    hint: '与过去相反，时态退两步',
    subject: 'english',
    cardType: 2,
    tags: ['英语', '语法', '虚拟语气'],
    difficulty: 4,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-14')
  },
  {
    front: '定语从句中 which 和 that 的区别？',
    back: 'that 不能用于非限制性定语从句；介词后面不能用 that\n例：The book, which I bought yesterday, is interesting.',
    hint: '逗号后面用 which',
    subject: 'english',
    cardType: 1,
    tags: ['英语', '语法', '定语从句'],
    difficulty: 3,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-14')
  },
  // 语文
  {
    front: '《论语》中"学而时习之"的下一句是什么？',
    back: '不亦说乎？\n全文：学而时习之，不亦说乎？有朋自远方来，不亦乐乎？',
    hint: '孔子论学习之乐',
    subject: 'chinese',
    cardType: 1,
    tags: ['语文', '古文', '论语'],
    difficulty: 1,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-15')
  },
  {
    front: '比喻和拟人的区别是什么？',
    back: '比喻：用相似事物打比方（本体、喻体、喻词）\n拟人：把事物当人来写，赋予人的动作情感\n例：月亮像玉盘（比喻）vs 月亮害羞地躲进云层（拟人）',
    hint: '比喻重"像"，拟人重"人"',
    subject: 'chinese',
    cardType: 1,
    tags: ['语文', '修辞', '比喻'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-15')
  },
  // 化学
  {
    front: '水的化学式和电解方程式？',
    back: '化学式：H₂O\n电解方程式：2H₂O → 2H₂↑ + O₂↑（通电条件）\n正极产生氧气，负极产生氢气，体积比 1:2',
    hint: '正氧负氢',
    subject: 'chemistry',
    cardType: 1,
    tags: ['化学', '电解', '水'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-16')
  },
  {
    front: '酸碱中和反应的通式？',
    back: '酸 + 碱 → 盐 + 水\n例：HCl + NaOH → NaCl + H₂O\n本质：H⁺ + OH⁻ → H₂O',
    hint: '氢离子和氢氧根结合',
    subject: 'chemistry',
    cardType: 1,
    tags: ['化学', '酸碱', '中和反应'],
    difficulty: 1,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-16')
  },
  // 生物
  {
    front: '光合作用的总方程式？',
    back: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂（光能、叶绿体）\n光反应：水的光解、ATP合成\n暗反应：CO₂固定、C₃还原',
    hint: '光能转化为化学能',
    subject: 'biology',
    cardType: 1,
    tags: ['生物', '光合作用', '代谢'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-17')
  },
  {
    front: 'DNA 双螺旋结构的碱基配对规则？',
    back: 'A-T（腺嘌呤-胸腺嘧啶）：2个氢键\nG-C（鸟嘌呤-胞嘧啶）：3个氢键\n遵循碱基互补配对原则',
    hint: 'A-T 配对，G-C 配对',
    subject: 'biology',
    cardType: 1,
    tags: ['生物', 'DNA', '遗传'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-17')
  },
  // 历史
  {
    front: '鸦片战争的时间和影响？',
    back: '1840-1842年\n影响：中国开始沦为半殖民地半封建社会\n签订《南京条约》，割让香港岛，开放五口通商',
    hint: '中国近代史开端',
    subject: 'history',
    cardType: 1,
    tags: ['历史', '鸦片战争', '近代史'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-18')
  },
  {
    front: '辛亥革命的历史意义？',
    back: '1911年\n推翻了清朝统治，结束了两千多年的封建帝制\n建立了中华民国，使民主共和观念深入人心',
    hint: '亚洲第一个民主共和国',
    subject: 'history',
    cardType: 1,
    tags: ['历史', '辛亥革命', '近代史'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-18')
  },
  // 地理
  {
    front: '地球自转和公转的周期？',
    back: '自转：23小时56分4秒（恒星日）/ 24小时（太阳日）\n公转：365天6小时9分10秒（恒星年）\n自转产生昼夜交替，公转产生四季变化',
    hint: '自转一天，公转一年',
    subject: 'geography',
    cardType: 1,
    tags: ['地理', '地球运动', '自转公转'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-19')
  },
  {
    front: '季风气候的特点和成因？',
    back: '特点：夏季高温多雨，冬季寒冷干燥（温带季风）/ 温和少雨（亚热带季风）\n成因：海陆热力性质差异，冬夏季风向交替变换',
    hint: '海陆热力差异',
    subject: 'geography',
    cardType: 1,
    tags: ['地理', '气候', '季风'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-19')
  },
  // 政治
  {
    front: '唯物辩证法的三大规律？',
    back: '1. 对立统一规律（实质和核心）\n2. 质量互变规律\n3. 否定之否定规律\n揭示了事物发展的源泉、形式和方向',
    hint: '对立统一是核心',
    subject: 'politics',
    cardType: 1,
    tags: ['政治', '哲学', '辩证法'],
    difficulty: 3,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-20')
  },
  {
    front: '我国的基本经济制度是什么？',
    back: '公有制为主体、多种所有制经济共同发展\n按劳分配为主体、多种分配方式并存\n社会主义市场经济体制',
    hint: '公有制为主体',
    subject: 'politics',
    cardType: 1,
    tags: ['政治', '经济', '基本制度'],
    difficulty: 2,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewTime: new Date(),
    totalReviews: 0,
    correctRate: 0,
    isStarred: false,
    isDeleted: false,
    createTime: new Date('2026-06-20')
  }
];

// ==================== 主函数 ====================
exports.main = async (event, context) => {
  var wxContext = cloud.getWXContext();
  var openid = wxContext.OPENID;
  var results = {
    collections: [],
    data: { subjects: 0, configs: 0, notes: 0, cards: 0 },
    indexes: [],
    errors: []
  };

  // 1) 并行创建所有集合
  var collResults = await Promise.allSettled(
    COLLECTIONS.map(function (name) {
      return db.createCollection(name)
        .then(function () { return { name: name, status: 'created' }; })
        .catch(function (e) {
          if (e.errCode === -501001 || (e.errMsg && e.errMsg.indexOf('already exists') !== -1)) {
            return { name: name, status: 'exists' };
          }
          throw e;
        });
    })
  );
  for (var i = 0; i < collResults.length; i++) {
    var r = collResults[i];
    if (r.status === 'fulfilled') {
      results.collections.push(r.value);
    } else {
      results.errors.push({ step: 'createCollection', error: r.reason ? r.reason.message : String(r.reason) });
    }
  }

  // 1.5) 创建索引
  try {
    await db.collection('subjects').createIndex({ isEnabled: 1, _openid: 1, sort: 1 }, { name: 'idx_enabled_openid_sort' });
    results.indexes.push('subjects.idx_enabled_openid_sort');
  } catch (e) {
    if (!(e.errMsg && e.errMsg.indexOf('already exists') !== -1)) {
      results.errors.push({ step: 'index_subjects', error: e.message });
    }
  }
  try {
    await db.collection('cards').createIndex({ isDeleted: 1, _openid: 1, nextReviewTime: 1 }, { name: 'idx_deleted_openid_review' });
    results.indexes.push('cards.idx_deleted_openid_review');
  } catch (e) {
    if (!(e.errMsg && e.errMsg.indexOf('already exists') !== -1)) {
      results.errors.push({ step: 'index_cards', error: e.message });
    }
  }

  // 2) 导入学科字典
  try {
    var subjExist = await db.collection('subjects').count();
    if (subjExist.total === 0) {
      await Promise.all(
        SUBJECTS_SEED.map(function (item) {
          return db.collection('subjects').add({ data: item });
        })
      );
      results.data.subjects = SUBJECTS_SEED.length;
    } else {
      results.data.subjects = subjExist.total;
    }
  } catch (e) {
    results.errors.push({ step: 'subjects', error: e.message });
  }

  // 3) 导入系统配置
  try {
    var cfgExist = await db.collection('configs').count();
    if (cfgExist.total === 0) {
      await Promise.all(
        CONFIGS_SEED.map(function (item) {
          var doc = Object.assign({}, item, { updateTime: new Date() });
          return db.collection('configs').add({ data: doc });
        })
      );
      results.data.configs = CONFIGS_SEED.length;
    } else {
      results.data.configs = cfgExist.total;
    }
  } catch (e) {
    results.errors.push({ step: 'configs', error: e.message });
  }

  // 4) 导入示例笔记（绑定当前用户）
  try {
    var noteExist = await db.collection('notes').where({ _openid: openid }).count();
    if (noteExist.total === 0) {
      await Promise.all(
        DEMO_NOTES.map(function (note) {
          var doc = Object.assign({}, note, {
            _openid: openid,
            summaryId: '',
            grade: 'senior',
            thumbnail: '',
            handwriting: null,
            rawMeta: {}
          });
          return db.collection('notes').add({ data: doc });
        })
      );
      results.data.notes = DEMO_NOTES.length;
    } else {
      results.data.notes = noteExist.total;
    }
  } catch (e) {
    results.errors.push({ step: 'notes', error: e.message });
  }

  // 5) 导入示例知识卡片（绑定当前用户）
  try {
    var cardExist = await db.collection('cards').where({ _openid: openid }).count();
    if (cardExist.total === 0) {
      await Promise.all(
        DEMO_CARDS.map(function (card) {
          var doc = Object.assign({}, card, {
            _openid: openid,
            summaryId: '',
            lastReviewTime: null
          });
          return db.collection('cards').add({ data: doc });
        })
      );
      results.data.cards = DEMO_CARDS.length;
    } else {
      results.data.cards = cardExist.total;
    }
  } catch (e) {
    results.errors.push({ step: 'cards', error: e.message });
  }

  return { code: 0, msg: '数据库初始化完成', data: results };
};
