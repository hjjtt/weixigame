// pages/study/wrong-add/index.js
// 错题录入：拍照/相册/手动 3个tab，表单校验，预览区
var config = require('../../../utils/config.js');
var SUBJECTS = config.SUBJECTS;
var DIFFICULTIES = config.DIFFICULTIES;
var validator = require('../../../utils/validator.js');
var isEmpty = validator.isEmpty;
var router = require('../../../utils/router.js');

Page({
  data: {
    activeTab: 'camera',
    tabs: [
      { key: 'camera', name: '拍照' },
      { key: 'album',  name: '相册' },
      { key: 'manual', name: '手动' }
    ],
    subjectIndex: 0,
    subjectPickerRange: SUBJECTS.map(function(s) { return s.name; }),
    subjectPickerValues: SUBJECTS.map(function(s) { return s.key; }),
    difficultyIndex: 0,
    difficultyPickerRange: DIFFICULTIES.map(function(d) { return d.name; }),
    question: '',
    answer: '',
    imagePath: '',
    previewSrc: '',
    submitting: false
  },

  onLoad: function() {},

  onTabChange: function(e) {
    var key = e.currentTarget.dataset.key;
    if (!key || key === this.data.activeTab) return;
    this.setData({ activeTab: key });
  },

  onTakePhoto: function() {
    this._preAuthAndChoose('camera');
  },

  onChooseAlbum: function() {
    this._preAuthAndChoose('album');
  },

  _preAuthAndChoose: function(sourceType) {
    var self = this;
    var doChoose = function() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: [sourceType],
        camera: 'back',
        success: function(res) {
          var path = res.tempFiles[0].tempFilePath;
          self.setData({ imagePath: path, previewSrc: path, activeTab: 'manual' });
          wx.showToast({ title: sourceType === 'camera' ? '照片已获取' : '图片已选择', icon: 'success' });
        },
        fail: function() {
          wx.showToast({ title: sourceType === 'camera' ? '未获取到照片' : '未选择图片', icon: 'none' });
        }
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

  onSubjectChange: function(e) { this.setData({ subjectIndex: e.detail.value }); },
  onDifficultyChange: function(e) { this.setData({ difficultyIndex: e.detail.value }); },
  onQuestionInput: function(e) { this.setData({ question: e.detail.value }); },
  onAnswerInput: function(e) { this.setData({ answer: e.detail.value }); },

  validate: function() {
    if (isEmpty(this.data.question)) {
      wx.showToast({ title: '请填写题目内容', icon: 'none' });
      return false;
    }
    if (isEmpty(this.data.answer)) {
      wx.showToast({ title: '请填写正确答案', icon: 'none' });
      return false;
    }
    return true;
  },

  onSubmit: function() {
    if (!this.validate()) return;
    var self = this;
    self.setData({ submitting: true });

    // 如果有图片，先上传到云存储
    if (self.data.imagePath) {
      var cloudPath = 'notes/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
      wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: self.data.imagePath,
        success: function(uploadRes) {
          self._submitToCloud(uploadRes.fileID);
        },
        fail: function(uploadErr) {
          console.error('[wrong-add] 图片上传失败:', uploadErr);
          // 图片上传失败也提交，只是不带图片
          self._submitToCloud('');
        }
      });
    } else {
      self._submitToCloud('');
    }
  },

  _submitToCloud: function(imageFileID) {
    var self = this;
    var formData = {
      type: 'notes',
      data: {
        subject: self.data.subjectPickerValues[self.data.subjectIndex],
        difficulty: DIFFICULTIES[self.data.difficultyIndex].key,
        title: self.data.question,
        correctAnswer: self.data.answer,
        image: imageFileID,
        source: 'manual'
      }
    };

    wx.cloud.callFunction({
      name: 'addRecord',
      data: formData,
      success: function(res) {
        var r = res.result || {};
        if (r.code === 0) {
          self.setData({ submitting: false });
          wx.showToast({ title: '录入成功', icon: 'success' });
          setTimeout(function() { router.navigateBack(); }, 800);
        } else {
          self.setData({ submitting: false });
          wx.showToast({ title: r.msg || '录入失败', icon: 'none' });
        }
      },
      fail: function(err) {
        console.error('[wrong-add] 提交失败:', err);
        self.setData({ submitting: false });
        wx.showToast({ title: '网络错误，请重试', icon: 'none' });
      }
    });
  },

  onPreviewImage: function() {
    if (this.data.previewSrc) {
      wx.previewImage({ urls: [this.data.previewSrc] });
    }
  },

  onClearImage: function() {
    this.setData({ imagePath: '', previewSrc: '' });
  },

});
