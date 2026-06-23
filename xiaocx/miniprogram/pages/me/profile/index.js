/**
 * pages/me/profile — 编辑资料
 * 头像点击换（wx.chooseMedia）、昵称输入、年级选择、学科偏好多选
 * 保存时通过 auth.updateProfile() 调用 getUserProfile 云函数
 */
const config = require('../../../utils/config.js');
const storage = require('../../../utils/storage.js');
const validator = require('../../../utils/validator.js');
const auth = require('../../../utils/auth.js');

const GRADES = ['初一', '初二', '初三', '高一', '高二', '高三', '大一', '大二', '大三', '大四'];

Page({
  data: {
    avatarUrl: '',
    initial: '小',
    nickName: '',
    grades: GRADES,
    gradeIndex: 3,
    subjects: config.SUBJECTS,
    selectedSubjects: [],
    showGradePicker: false,
    canSave: false
  },

  onLoad() {
    const local = storage.getSync('zhiji_user_info');
    const p = local && local.nickName ? local : { nickName: '', avatarUrl: '', subjects: [] };
    this.setData({
      avatarUrl: p.avatarUrl || '',
      initial: (p.nickName || '小')[0],
      nickName: p.nickName || '',
      gradeIndex: GRADES.indexOf(p.grade) >= 0 ? GRADES.indexOf(p.grade) : 3,
      selectedSubjects: p.subjects || []
    });
    this.checkCanSave();
  },

  onNickInput(e) {
    this.setData({ nickName: e.detail.value });
    this.checkCanSave();
  },

  checkCanSave() {
    const ok = validator.validate(this.data.nickName, 'required') === true;
    this.setData({ canSave: ok });
  },

  onChangeAvatar() {
    var self = this;
    var doChoose = function() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed'],
        camera: 'front',
        success: function(res) {
          var file = res.tempFiles[0];
          if (!file) return;
          self.setData({
            avatarUrl: file.tempFilePath,
            initial: ''
          });
          wx.showToast({ title: '头像已更新', icon: 'success' });
        },
        fail: function() {}
      });
    };
    if (typeof wx.requirePrivacyAuthorize === 'function') {
      wx.requirePrivacyAuthorize({
        success: function() {
          wx.setStorageSync('hasAgreedPrivacy', true);
          doChoose();
        },
        fail: function() {
          wx.showToast({ title: '需要同意隐私协议才能使用', icon: 'none' });
        }
      });
    } else {
      doChoose();
    }
  },

  onOpenGrade() {
    this.setData({ showGradePicker: true });
  },
  onCloseGrade() {
    this.setData({ showGradePicker: false });
  },
  onPickerTap() {},
  onPickGrade(e) {
    const { index } = e.currentTarget.dataset;
    this.setData({ gradeIndex: index, showGradePicker: false });
  },

  onToggleSubject(e) {
    const { key } = e.currentTarget.dataset;
    const list = this.data.selectedSubjects.slice();
    const idx = list.indexOf(key);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      if (list.length >= 5) {
        wx.showToast({ title: '最多选 5 门学科', icon: 'none' });
        return;
      }
      list.push(key);
    }
    this.setData({ selectedSubjects: list });
  },

  async onSave() {
    if (!this.data.canSave) {
      wx.showToast({ title: '请填写昵称', icon: 'none' });
      return;
    }
    if (this.data.selectedSubjects.length === 0) {
      wx.showToast({ title: '请至少选择一门学科', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '保存中...' });

    try {
      const profile = {
        nickName: this.data.nickName,
        avatarUrl: this.data.avatarUrl,
        grade: this.data.grades[this.data.gradeIndex],
        subjects: this.data.selectedSubjects
      };

      const result = await new Promise((resolve, reject) => {
        wx.cloud.callFunction({
          name: 'getUserProfile',
          data: {
            action: 'update',
            nickname: profile.nickName,
            avatarUrl: profile.avatarUrl,
            grade: profile.grade,
            subjects: profile.subjects
          },
          success: (res) => {
            const r = res.result || {};
            if (r.code === 0) resolve(r.data);
            else reject(new Error(r.msg || '保存失败'));
          },
          fail: reject
        });
      });

      if (result && result.userInfo) {
        storage.setSync('zhiji_user_info', result.userInfo);
        const app = getApp();
        if (app && app.globalData) {
          app.globalData.userInfo = result.userInfo;
          if (typeof app.notifyUserInfoChange === 'function') {
            app.notifyUserInfoChange(result.userInfo);
          }
        }
      }

      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => wx.navigateBack({ delta: 1 }), 600);
    } catch (e) {
      wx.hideLoading();
      console.error('[profile] 保存失败:', e);
      wx.showToast({ title: (e && e.message) || '保存失败', icon: 'none' });
    }
  }
});
