// pages/share/group-rank/index.js — 群排行榜
// 注：排行榜需要 groups 集合数据支持，暂用 users 集合查询
var storage = require('../../../utils/storage.js');

Page({
  data: {
    rankList: [],
    myRank: null,
    groupName: '知记学习交流群',
    rankType: 'days',
    rankTypes: [
      { key: 'days', label: '连续学习天数' },
      { key: 'cards', label: '卡片总数' }
    ],
    loading: true
  },

  onLoad: function() {
    this._loadRankData();
  },

  _loadRankData: function() {
    var self = this;
    self.setData({ loading: true });

    // 尝试从 users 集合加载排行榜
    wx.cloud.database().collection('users')
      .orderBy('streakDays', 'desc')
      .limit(20)
      .get({
        success: function(res) {
          var users = (res.data || []).map(function(u, i) {
            return {
              id: u._id,
              nickname: u.nickname || '用户' + (i + 1),
              avatar: u.avatarUrl || '',
              days: u.streakDays || 0,
              cards: u.totalCards || 0,
              motto: u.motto || '',
              isMe: false
            };
          });
          if (users.length === 0) {
            users = self._getDemoUsers();
          }
          self._sortByType(users, self.data.rankType);
          self.setData({ loading: false });
        },
        fail: function(err) {
          console.warn('[group-rank] 加载失败，使用示例数据:', err);
          self._sortByType(self._getDemoUsers(), self.data.rankType);
          self.setData({ loading: false });
        }
      });
  },

  _getDemoUsers: function() {
    return [
      { id: '1', nickname: '学霸小林', avatar: '', days: 128, cards: 1560, motto: '持之以恒' },
      { id: '2', nickname: '勤奋小王', avatar: '', days: 115, cards: 1320, motto: '每天进步' },
      { id: '3', nickname: '知识达人', avatar: '', days: 98, cards: 1180, motto: '学无止境' },
      { id: '4', nickname: '努力的小张', avatar: '', days: 87, cards: 960, motto: '加油' },
      { id: '5', nickname: '爱学习的喵', avatar: '', days: 76, cards: 890, motto: '喵喵学习' },
      { id: '6', nickname: '追梦人', avatar: '', days: 65, cards: 780, motto: '永不放弃' },
      { id: '7', nickname: '我（当前用户）', avatar: '', days: 54, cards: 620, motto: '稳步前进', isMe: true },
      { id: '8', nickname: '求知者', avatar: '', days: 43, cards: 510, motto: '好奇探索' },
      { id: '9', nickname: '每天背单词', avatar: '', days: 32, cards: 380, motto: '单词不能停' },
      { id: '10', nickname: '小白入门', avatar: '', days: 15, cards: 120, motto: '从零开始' }
    ];
  },

  _sortByType: function(users, type) {
    var sorted = users.sort(function(a, b) { return (b[type] || 0) - (a[type] || 0); });
    var rankIcons = ['🥇', '🥈', '🥉'];
    var rankList = sorted.map(function(u, i) {
      return {
        id: u.id,
        nickname: u.nickname,
        avatar: u.avatar,
        days: u.days,
        cards: u.cards,
        motto: u.motto,
        isMe: u.isMe,
        rank: i + 1,
        isTop: i < 3,
        rankIcon: rankIcons[i] || '',
        mainValue: u[type] || 0,
        avatarChar: (u.nickname || '?')[0]
      };
    });

    var myRank = null;
    for (var i = 0; i < rankList.length; i++) {
      if (rankList[i].isMe) { myRank = rankList[i]; break; }
    }
    this.setData({ rankList: rankList, myRank: myRank });
  },

  onSwitchRankType: function(e) {
    var key = e.currentTarget.dataset.key;
    if (key === this.data.rankType) return;
    this.setData({ rankType: key });
    var users = this.data.rankList.map(function(r) {
      return { id: r.id, nickname: r.nickname, avatar: r.avatar, days: r.days, cards: r.cards, motto: r.motto, isMe: r.isMe };
    });
    this._sortByType(users, key);
  },

  onShareAppMessage: function() {
    return {
      title: this.data.groupName + '学习排行榜，快来看看你的排名！',
      path: '/pages/share/group-rank/index'
    };
  }
});
