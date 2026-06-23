/**
 * getData — 通用数据查询
 *
 * 入参：
 *   {
 *     type: 'homeDashboard' | 'studyOverview' | 'subjects' | 'cardList'
 *         | 'cardDetail' | 'studyStats' | 'studyRecords' | 'wrongDetail' | 'dueCards'
 *     ...各 type 的额外参数
 *   }
 *
 * 返回：按 type 返回不同结构
 */

const cloud = require('wx-server-sdk');
const { ok, fail, safe, CODE } = require('./common/wx-utils');
const { requireOpenid } = require('./common/auth');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

exports.main = safe(async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = requireOpenid(wxContext);
  const { type } = event;

  if (!type) return fail(CODE.PARAM_MISSING, '缺少 type 参数');

  if (type === 'homeDashboard') {
    return await homeDashboard(openid);
  }
  if (type === 'studyOverview') {
    return await studyOverview(openid);
  }
  if (type === 'subjects') {
    return await getSubjects();
  }
  if (type === 'cardList') {
    return await getCardList(openid, event);
  }
  if (type === 'cardDetail') {
    return await getCardDetail(event);
  }
  if (type === 'studyStats') {
    return await studyStats(openid);
  }
  if (type === 'studyRecords') {
    return await studyRecords(openid);
  }
  if (type === 'wrongDetail') {
    return await getWrongDetail(event);
  }
  if (type === 'dueCards') {
    return await getDueCards(openid, event);
  }

  return fail(CODE.PARAM_MISSING, '不支持的 type: ' + type);
});

async function homeDashboard(openid) {
  const now = new Date();

  const [cardsDue, notesCount, cardsCount, subjectsRes] = await Promise.all([
    db.collection('cards').where({
      _openid: openid,
      isDeleted: _.neq(true),
      nextReviewTime: _.lte(now)
    }).count(),
    db.collection('notes').where({
      _openid: openid,
      isDeleted: _.neq(true)
    }).count(),
    db.collection('cards').where({
      _openid: openid,
      isDeleted: _.neq(true)
    }).count(),
    db.collection('subjects').where({ isEnabled: true }).orderBy('sort', 'asc').limit(10).get()
  ]);

  return ok({
    dueCards: cardsDue.total || 0,
    noteCount: notesCount.total || 0,
    cardCount: cardsCount.total || 0,
    subjects: (subjectsRes.data || []).map(s => ({
      key: s.code,
      name: s.name,
      color: s.color || '#6B7280'
    }))
  });
}

async function studyOverview(openid) {
  const now = new Date();

  const [notesRes, cardsRes, noteCount, cardCount, reviewCount] = await Promise.all([
    db.collection('notes').where({ _openid: openid, isDeleted: _.neq(true) })
      .orderBy('createTime', 'desc').limit(5).get(),
    db.collection('cards').where({ _openid: openid, isDeleted: _.neq(true) })
      .orderBy('createTime', 'desc').limit(6).get(),
    db.collection('notes').where({ _openid: openid, isDeleted: _.neq(true) }).count(),
    db.collection('cards').where({ _openid: openid, isDeleted: _.neq(true) }).count(),
    db.collection('cards').where({
      _openid: openid,
      isDeleted: _.neq(true),
      nextReviewTime: _.lte(now)
    }).count()
  ]);

  return ok({
    notes: notesRes.data || [],
    cards: cardsRes.data || [],
    noteTotal: noteCount.total || 0,
    cardTotal: cardCount.total || 0,
    reviewToday: reviewCount.total || 0
  });
}

async function getSubjects() {
  const res = await db.collection('subjects')
    .where({ isEnabled: true })
    .orderBy('sort', 'asc')
    .limit(20)
    .get();

  return ok({
    subjects: (res.data || []).map(s => ({
      key: s.code,
      name: s.name,
      color: s.color || '#6B7280'
    }))
  });
}

// 学科 key → 中文名映射（兼容旧 tags 数据）
const SUBJECT_KEY_TO_NAME = {
  math: '数学', chinese: '语文', english: '英语',
  physics: '物理', chemistry: '化学', biology: '生物',
  history: '历史', geography: '地理', politics: '政治'
};

async function getCardList(openid, event) {
  const { subject, pageSize = 50 } = event;
  const query = { _openid: openid, isDeleted: _.neq(true) };

  // 查询全部卡片
  const allRes = await db.collection('cards')
    .where(query)
    .orderBy('createTime', 'desc')
    .limit(Math.min(100, pageSize))
    .get();
  let cards = allRes.data || [];

  // 按学科筛选
  if (subject && subject !== 'all') {
    const name = SUBJECT_KEY_TO_NAME[subject] || subject;
    const filtered = cards.filter(c => {
      if (c.subject === subject) return true;
      if (c.tags && c.tags.length > 0) {
        for (let i = 0; i < c.tags.length; i++) {
          if (c.tags[i] === name || c.tags[i] === subject) return true;
        }
      }
      return false;
    });
    // 有匹配就用匹配的，没有就返回全部（兜底）
    if (filtered.length > 0) cards = filtered;
  }

  return ok({
    cards: cards.map(card => ({
      id: card._id,
      front: card.front || '',
      back: card.back || '',
      hint: card.hint || '',
      tags: card.tags || [],
      subject: card.subject || (card.tags && card.tags[0]) || '其他',
      createTime: card.createTime || Date.now()
    }))
  });
}

async function getCardDetail(event) {
  const { id } = event;
  if (!id) return fail(CODE.PARAM_MISSING, '缺少卡片 id');
  const res = await db.collection('cards').doc(id).get();
  const card = res.data;
  return ok({
    id: card._id,
    front: card.front || '',
    back: card.back || '',
    hint: card.hint || '',
    terms: card.terms || card.tags || [],
    tags: card.tags || [],
    subject: card.subject || (card.tags && card.tags[0]) || '其他',
    difficulty: card.difficulty || 'medium',
    mastery: card.mastery || 0,
    createTime: card.createTime
  });
}

async function studyStats(openid) {
  const now = Date.now();
  const day7 = 7 * 86400000;
  const day30 = 30 * 86400000;

  const [reviewRes, cardsRes, notesRes] = await Promise.all([
    db.collection('review_logs').where({ _openid: openid }).orderBy('createTime', 'desc').limit(1000).get(),
    db.collection('cards').where({ _openid: openid, isDeleted: _.neq(true) }).limit(1000).get(),
    db.collection('notes').where({ _openid: openid, isDeleted: _.neq(true) }).limit(1000).get()
  ]);

  const logs = reviewRes.data || [];
  const weekLogs = logs.filter(l => now - new Date(l.createTime).getTime() < day7);
  const monthLogs = logs.filter(l => now - new Date(l.createTime).getTime() < day30);

  const subjectMap = {};
  (notesRes.data || []).forEach(n => {
    const sub = n.subject || '其他';
    subjectMap[sub] = (subjectMap[sub] || 0) + 1;
  });

  const cards = cardsRes.data || [];
  const mastery = { excellent: 0, good: 0, fair: 0, weak: 0 };
  cards.forEach(c => {
    const ef = c.easeFactor || 2.5;
    if (ef >= 2.5) mastery.excellent++;
    else if (ef >= 2.0) mastery.good++;
    else if (ef >= 1.5) mastery.fair++;
    else mastery.weak++;
  });

  const daySet = {};
  logs.forEach(l => {
    const d = new Date(l.createTime);
    daySet[d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate()] = true;
  });

  return ok({
    week: { reviewCount: weekLogs.length },
    month: { reviewCount: monthLogs.length },
    all: { reviewCount: logs.length },
    subjectDistribution: subjectMap,
    masteryDistribution: mastery,
    streak: Object.keys(daySet).length,
    totalCards: cards.length,
    totalNotes: (notesRes.data || []).length
  });
}

async function studyRecords(openid) {
  const [notesRes, reviewRes] = await Promise.all([
    db.collection('notes').where({ _openid: openid, isDeleted: _.neq(true) })
      .orderBy('createTime', 'desc').limit(50).get(),
    db.collection('review_logs').where({ _openid: openid })
      .orderBy('createTime', 'desc').limit(50).get()
  ]);
  return ok({
    notes: notesRes.data || [],
    reviews: reviewRes.data || []
  });
}

async function getWrongDetail(event) {
  const { id } = event;
  if (!id) return fail(CODE.PARAM_MISSING, '缺少错题 id');
  const res = await db.collection('notes').doc(id).get();
  const note = res.data;
  return ok({
    id: note._id,
    subject: note.subject || '其他',
    image: note.imageUrl || note.image || '',
    question: note.title || note.ocrText || '',
    myAnswer: note.myAnswer || '',
    correctAnswer: note.correctAnswer || note.answer || '',
    aiSteps: note.aiSteps || note.steps || [],
    similar: note.similar || [],
    mastery: note.mastery || 1,
    difficulty: note.difficulty || 'medium',
    createTime: note.createTime
  });
}

async function getDueCards(openid, event) {
  const limit = event.limit || 20;
  const now = new Date();
  const res = await db.collection('cards').where({
    _openid: openid,
    isDeleted: _.neq(true),
    nextReviewTime: _.lte(now)
  }).orderBy('nextReviewTime', 'asc').limit(limit).get();

  return ok({
    cards: (res.data || []).map(c => ({
      id: c._id,
      front: c.front || '',
      back: c.back || '',
      hint: c.hint || '',
      subject: c.subject || (c.tags && c.tags[0]) || '其他',
      easeFactor: c.easeFactor !== undefined ? c.easeFactor : 2.5,
      interval: c.interval !== undefined ? c.interval : 1,
      repetitions: c.repetitions !== undefined ? c.repetitions : 0
    }))
  });
}
