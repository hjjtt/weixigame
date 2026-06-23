/**
 * 学科切换页
 * @description 从云数据库加载学科列表，点击切换高亮，图标+名称
 */

Page({
  data: {
    activeId: '',
    subjects: [],
    loading: true
  },

  onLoad: function() {
    this.setData({ activeId: '' });
    this.loadSubjects();
  },

  loadSubjects: function() {
    var self = this;
    self.setData({ loading: true });

    var defaultIcons = {
      '数学': '∑', '语文': '文', '英语': 'A', '物理': '⚡',
      '化学': '⚗', '生物': '🧬', '历史': '📜', '地理': '🌍',
      '政治': '⚖', '其他': '⋯'
    };

    wx.cloud.callFunction({
      name: 'getData',
      data: { type: 'subjects' },
      success: function(res) {
        var r = res.result || {};
        if (r.code !== 0) {
          console.warn('[subject] getData 失败:', r.msg);
          self._loadFallback();
          return;
        }
        var raw = (r.data && r.data.subjects) || r.data || [];
        if (!raw || raw.length === 0) {
          self._loadFallback();
          return;
        }
        var list = raw.map(function(s) {
          return {
            id: s.key || s.id,
            name: s.name,
            icon: s.icon || defaultIcons[s.name] || '📚',
            color: s.color || '#6B7280',
            errors: 0
          };
        });
        self.setData({ subjects: list, loading: false });
      },
      fail: function(err) {
        console.error('[subject] 加载失败:', err);
        self._loadFallback();
      }
    });
  },

  _loadFallback: function() {
    var list = [
      { id: 'math', name: '数学', icon: '∑', color: '#4A90E2', errors: 0 },
      { id: 'chinese', name: '语文', icon: '文', color: '#F59E0B', errors: 0 },
      { id: 'english', name: '英语', icon: 'A', color: '#10B981', errors: 0 },
      { id: 'physics', name: '物理', icon: '⚡', color: '#6366F1', errors: 0 },
      { id: 'chemistry', name: '化学', icon: '⚗', color: '#EC4899', errors: 0 },
      { id: 'biology', name: '生物', icon: '🧬', color: '#84CC16', errors: 0 },
      { id: 'history', name: '历史', icon: '📜', color: '#F97316', errors: 0 },
      { id: 'geography', name: '地理', icon: '🌍', color: '#14B8A6', errors: 0 },
      { id: 'politics', name: '政治', icon: '⚖', color: '#8B5CF6', errors: 0 },
      { id: 'other', name: '其他', icon: '⋯', color: '#9CA3AF', errors: 0 }
    ];
    this.setData({ subjects: list, loading: false });
  },

  onSubjectTap: function(e) {
    var id = e.currentTarget.dataset.id;
    this.setData({ activeId: id });
    wx.navigateTo({ url: '/pages/study/card-list/index?filter=' + id });
  },

  onSubjectLongPress: function(e) {
    var id = e.currentTarget.dataset.id;
    var sub = null;
    for (var i = 0; i < this.data.subjects.length; i++) {
      if (this.data.subjects[i].id === id) { sub = this.data.subjects[i]; break; }
    }
    if (sub) {
      wx.showModal({ title: sub.name, content: '学科 ID：' + sub.id, showCancel: false });
    }
  }
});
