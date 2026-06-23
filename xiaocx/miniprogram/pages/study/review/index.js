// pages/study/review/index.js
// 复习模式：翻卡（正面题目→背面答案+解析）、1-5星评分、上/下一题、进度、完成后统计
var config = require('../../../utils/config.js');
var MASTERY = config.MASTERY;
var SUBJECTS = config.SUBJECTS;

Page({
  data: {
    currentIndex: 0,
    total: 0,
    flipped: false,
    cardList: [],
    currentCard: null,
    rated: false,
    selectedStar: 0,
    finished: false,
    stats: null,
    loading: true
  },

  onLoad: function() {
    this.loadCards();
  },

  // 从云端加载待复习卡片
  loadCards: function() {
    var self = this;
    self.setData({ loading: true });

    var subjectMap = {};
    SUBJECTS.forEach(function(s) { subjectMap[s.key] = s; });

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'dueCards', limit: 20 },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[review] getData 失败:', r.msg);
          self._loadFallback();
          return;
        }
        var cards = (r.data && r.data.cards) || [];
        if (cards.length === 0) {
          self.setData({ loading: false, finished: true });
          wx.showToast({ title: '暂无待复习卡片', icon: 'none' });
          return;
        }
        var cardList = cards.map(function(c) {
          var s = subjectMap[c.subject];
          return {
            id: c.id,
            subject: c.subject,
            question: c.front || '',
            answer: c.back || '',
            steps: c.hint ? [c.hint] : [],
            subjectName: s ? s.name : '其他',
            subjectColor: s ? s.color : '#95A5A6',
            easeFactor: c.easeFactor || 2.5,
            interval: c.interval || 1,
            repetitions: c.repetitions || 0,
            star: 0
          };
        });
        self.setData({
          cardList: cardList,
          total: cardList.length,
          currentCard: cardList[0],
          currentIndex: 0,
          flipped: false,
          rated: false,
          selectedStar: 0,
          finished: false,
          stats: null,
          loading: false
        });
      },
      fail: function(err) {
        console.error('[review] 加载失败:', err);
        self._loadFallback();
      }
    });
  },

  // 云端无数据时使用学科配置里的示例
  _loadFallback: function() {
    var self = this;
    var subjectMap = {};
    SUBJECTS.forEach(function(s) { subjectMap[s.key] = s; });

    var cardList = [
      { id: 'demo1', subject: 'math', question: '已知 f(x) = 2x + 1，求 f(3) 的值。', answer: 'f(3) = 7', steps: ['代入 x=3', '2×3+1=7'], star: 0 },
      { id: 'demo2', subject: 'physics', question: 'F = m·a 中各符号含义？', answer: 'F=合力, m=质量, a=加速度', steps: ['牛顿第二定律'], star: 0 },
      { id: 'demo3', subject: 'english', question: 'What is the past tense of "go"?', answer: 'went', steps: ['go → went (irregular verb)'], star: 0 }
    ];
    cardList.forEach(function(c) {
      var s = subjectMap[c.subject];
      c.subjectName = s ? s.name : '其他';
      c.subjectColor = s ? s.color : '#95A5A6';
    });
    self.setData({
      cardList: cardList, total: cardList.length, currentCard: cardList[0],
      currentIndex: 0, flipped: false, rated: false, selectedStar: 0,
      finished: false, stats: null, loading: false
    });
  },

  onFlip: function() {
    this.setData({ flipped: !this.data.flipped });
  },

  onStarSelect: function(e) {
    var star = parseInt(e.currentTarget.dataset.star, 10);
    this.setData({ selectedStar: star, rated: true });
    var list = this.data.cardList;
    list[this.data.currentIndex].star = star;
    this.setData({ cardList: list });
  },

  onNext: function() {
    if (!this.data.rated) {
      wx.showToast({ title: '请先评分', icon: 'none' });
      return;
    }
    var nextIdx = this.data.currentIndex + 1;
    if (nextIdx >= this.data.total) {
      this.finishReview();
      return;
    }
    this.setData({
      currentIndex: nextIdx,
      currentCard: this.data.cardList[nextIdx],
      flipped: false,
      rated: false,
      selectedStar: this.data.cardList[nextIdx].star || 0
    });
  },

  onPrev: function() {
    var prevIdx = this.data.currentIndex - 1;
    if (prevIdx < 0) {
      wx.showToast({ title: '已经是第一题', icon: 'none' });
      return;
    }
    var card = this.data.cardList[prevIdx];
    this.setData({
      currentIndex: prevIdx,
      currentCard: card,
      flipped: false,
      rated: card.star > 0,
      selectedStar: card.star || 0
    });
  },

  finishReview: function() {
    var self = this;
    var list = self.data.cardList;
    var totalStars = 0;
    list.forEach(function(c) { totalStars += c.star; });
    var maxStars = list.length * 5;
    var accuracy = Math.round((totalStars / maxStars) * 100);
    var avgStars = (totalStars / list.length).toFixed(1);

    var distribution = [0, 0, 0, 0, 0];
    list.forEach(function(c) {
      if (c.star >= 1 && c.star <= 5) distribution[c.star - 1]++;
    });

    self.setData({
      finished: true,
      stats: {
        total: list.length,
        totalStars: totalStars,
        accuracy: accuracy,
        avgStars: avgStars,
        distribution: distribution,
        labels: ['1星-陌生', '2星-了解', '3星-熟悉', '4星-掌握', '5星-精通']
      }
    });

    // 保存复习记录 + 更新每张卡片的下次复习时间（SM-2 算法）
    var db = wx.cloud.database();
    var _ = db.command;
    var now = new Date();

    // 星级 → SM-2 quality 映射
    var starToQ = { 1: 0, 2: 1, 3: 3, 4: 4, 5: 5 };

    list.forEach(function(c) {
      if (!c.id || c.id.indexOf('demo') === 0) return; // 跳过示例卡片
      var q = starToQ[c.star] || 3;
      var ef = c.easeFactor || 2.5;
      var interval = c.interval || 1;
      var reps = c.repetitions || 0;

      // 更新 easeFactor
      ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
      if (ef < 1.3) ef = 1.3;

      if (q >= 3) {
        // 通过：增加间隔
        if (reps === 0) { interval = 1; }
        else if (reps === 1) { interval = 6; }
        else { interval = Math.round(interval * ef); }
        reps = reps + 1;
      } else {
        // 未通过：重置
        interval = 1;
        reps = 0;
      }

      // 计算下次复习时间
      var nextReview = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

      db.collection('cards').doc(c.id).update({
        data: {
          easeFactor: ef,
          interval: interval,
          repetitions: reps,
          nextReviewTime: nextReview,
          lastReviewTime: now,
          totalReviews: _.inc(1)
        }
      });
    });

    // 保存复习日志
    var reviewItems = list.map(function(c) {
      return {
        cardId: c.id,
        subject: c.subject,
        star: c.star,
        question: c.question
      };
    });
    wx.cloud.callFunction({
      name: 'addRecord',
      data: {
        type: 'review_logs',
        data: {
          totalCards: list.length,
          totalStars: totalStars,
          accuracy: accuracy,
          avgStars: parseFloat(avgStars),
          items: reviewItems
        }
      },
      success: function(res) {
        var r = res.result || {};
        if (r.code === 0) {
          console.log('[review] 复习记录已保存');
        }
      },
      fail: function(err) {
        console.error('[review] 保存复习记录失败:', err);
      }
    });
  },

  onRestart: function() { this.loadCards(); },
  onGoBack: function() { wx.navigateBack({ delta: 1 }); }
});
