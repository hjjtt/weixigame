// pages/ai/photo-solve/index.js
// 拍照解题页
// - 选择图片：wx.chooseMedia
// - 选图预览
// - 点击"开始解析"：上传到云存储 → 调 aiImageUnderstand → 解析 JSON 结果
//   失败时降级 mock
const { ai } = require('../../../utils/ai-client.js');

const PHOTO_SOLVE_PROMPT =
  '请识别图片中的题目并给出解答。严格按以下 JSON 结构输出，不要输出任何额外文字、不要 markdown 代码块：' +
  '{"recognizedText":"识别出的题目原文","subject":"学科","difficulty":"难度",' +
  '"steps":[{"title":"步骤标题","content":"步骤内容"}],"answer":"最终答案","knowledgePoints":["知识点1"]}';

Page({
  data: {
    // 选中的图片临时路径
    imageUrl: '',
    // 是否已选图
    hasImage: false,
    // 解析状态: idle | parsing | done | error
    status: 'idle',
    // 解析结果
    result: null,
    // 进度文字
    statusText: '',
  },

  /**
   * 选择图片
   */
  onChooseAlbum: function() {
    this._preAuthAndChoose('album');
  },

  /**
   * 先请求隐私授权，再选图
   */
  _preAuthAndChoose: function(sourceType) {
    var self = this;
    if (typeof wx.requirePrivacyAuthorize === 'function') {
      wx.requirePrivacyAuthorize({
        success: function() {
          wx.setStorageSync('hasAgreedPrivacy', true);
          self._chooseMedia(sourceType);
        },
        fail: function() {
          wx.showToast({ title: '需要同意隐私协议才能使用', icon: 'none' });
        }
      });
    } else {
      self._chooseMedia(sourceType);
    }
  },

  /**
   * 公共选图逻辑
   */
  _chooseMedia: function(sourceType) {
    var self = this;
    // 使用 chooseImage（隐私限制更少，兼容性更好）
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: sourceType === 'camera' ? ['camera'] : ['album'],
      success: function(res) {
        if (res.tempFilePaths && res.tempFilePaths[0]) {
          self.setData({
            imageUrl: res.tempFilePaths[0],
            hasImage: true,
            status: 'idle',
            result: null,
          });
        }
      },
      fail: function(err) {
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          console.warn('[photo-solve] chooseImage 失败', err);
          wx.showToast({ title: '选取图片失败', icon: 'none' });
        }
      }
    });
  },

  /**
   * 清除选中的图片
   */
  onClearImage() {
    this.setData({
      imageUrl: '',
      hasImage: false,
      status: 'idle',
      result: null,
    });
  },

  /**
   * 预览大图
   */
  onPreviewImage() {
    if (this.data.imageUrl) {
      wx.previewImage({
        current: this.data.imageUrl,
        urls: [this.data.imageUrl],
      });
    }
  },

  /**
   * 开始解析（真实 AI）
   */
  async onStartParse() {
    if (!this.data.hasImage) {
      wx.showToast({ title: '请先选择图片', icon: 'none' });
      return;
    }
    this.setData({ status: 'parsing', statusText: '正在上传图片…' });

    try {
      // 1) 上传图片到云存储拿 fileID
      const filePath = this.data.imageUrl;
      const cloudPath = 'photo-solve/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
      let fileID = '';
      try {
        const up = await new Promise((resolve, reject) => {
          wx.cloud.uploadFile({
            cloudPath,
            filePath,
            success: resolve,
            fail: reject,
          });
        });
        fileID = up.fileID;
      } catch (uploadErr) {
        console.warn('[ai/photo-solve] 上传失败，尝试 base64 兜底', uploadErr);
      }

      this.setData({ statusText: '正在识别题目…' });

      // 内容安全前置校验（任务书模块3-内容风控红线）—— 图片走 imgSecCheck
      try {
        const checkR = await ai.checkContent({ imageUrl: fileID || undefined, useLocal: true, useWxApi: true });
        if (checkR && checkR.shouldBlock) {
          this.setData({ status: 'idle', statusText: '' });
          wx.showToast({ title: '图片内容违规，已拦截', icon: 'none' });
          return;
        }
      } catch (checkErr) {
        console.warn('[ai/photo-solve] 图片审核异常，放行：', checkErr && checkErr.message);
      }

      // 2) 调用图像理解云函数
      const data = await ai.understandImage({
        fileID: fileID || undefined,
        base64: fileID ? undefined : this._imageToBase64(filePath),
        mode: 'note',
        prompt: PHOTO_SOLVE_PROMPT,
      });

      this.setData({ statusText: '正在生成解答…' });

      // 3) 解析 JSON 结果
      const content = (data && data.content) || '';
      const parsed = this._parseSolveJson(content);
      if (!parsed) throw new Error('AI 返回内容无法解析');

      this.setData({
        status: 'done',
        statusText: '解析完成',
        result: parsed,
      });
    } catch (e) {
      console.error('[ai/photo-solve] AI 调用失败，降级 mock：', e);
      this.setData({
        status: 'done',
        statusText: '解析完成（示例）',
        result: this._getMockResult(),
      });
      wx.showToast({ title: 'AI 暂不可用，已显示示例', icon: 'none' });
    }
  },

  /**
   * wx 文件路径转 data URL（上传失败时的 base64 兜底，部分机型不支持）
   */
  _imageToBase64(filePath) {
    // 小程序无 fs API 直接转 base64，这里只能返回空；若 fileID 为空且不支持，会由云函数报错
    // 保留函数避免调用 undefined
    return '';
  },

  /**
   * 容错解析 AI 返回的 JSON
   */
  _parseSolveJson(text) {
    if (!text) return null;
    try { return JSON.parse(text); } catch (e) {}
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) {
      try { return JSON.parse(fenced[1]); } catch (e) {}
    }
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(text.slice(start, end + 1)); } catch (e) {}
    }
    return null;
  },

  /**
   * Mock 解析结果
   * 结构：识别文字 + 解题步骤 + 答案
   */
  _getMockResult() {
    return {
      // 识别出的文字
      recognizedText: '已知函数 f(x) = x² - 4x + 3，求 f(x) 的最小值。',
      // 学科标签
      subject: '数学',
      difficulty: '中等',
      // 解题步骤 3-4 步
      steps: [
        {
          title: '第一步：配方',
          content: 'f(x) = x² - 4x + 3\n       = (x - 2)² - 1',
        },
        {
          title: '第二步：分析',
          content: '因为 (x - 2)² ≥ 0 恒成立，\n当 x = 2 时，(x - 2)² = 0。',
        },
        {
          title: '第三步：求最小值',
          content: 'f(x) = (x - 2)² - 1 ≥ -1，\n当 x = 2 时，f(x) 取最小值 -1。',
        },
        {
          title: '第四步：结论',
          content: '所以 f(x) 的最小值为 **-1**，在 x = 2 处取得。',
        },
      ],
      // 最终答案
      answer: 'f(x) 的最小值为 -1（当 x = 2 时取得）',
      // 知识点
      knowledgePoints: ['二次函数', '配方法求最值', '完全平方公式'],
    };
  },

  /**
   * 复制识别文字
   */
  onCopyText() {
    if (!this.data.result) return;
    wx.setClipboardData({
      data: this.data.result.recognizedText,
      success: () => wx.showToast({ title: '已复制', icon: 'success' }),
    });
  },

  /**
   * 复制全部解答
   */
  onCopyAll() {
    if (!this.data.result) return;
    const r = this.data.result;
    let text = '识别文字：\n' + r.recognizedText + '\n\n';
    r.steps.forEach(step => {
      text += step.title + '\n' + step.content + '\n\n';
    });
    text += '答案：' + r.answer;
    wx.setClipboardData({
      data: text,
      success: () => wx.showToast({ title: '已复制全部', icon: 'success' }),
    });
  },

  /**
   * 保存为知识卡片
   */
  onSaveCard() {
    if (!this.data.result) return;
    var self = this;
    var r = self.data.result;
    wx.showLoading({ title: '保存中...', mask: true });
    wx.cloud.callFunction({
      name: 'addRecord',
      data: {
        type: 'cards',
        data: {
          subject: r.subject || '其他',
          front: r.recognizedText || '',
          back: r.answer || '',
          hint: r.steps && r.steps.length > 0 ? r.steps.map(function(s) { return s.title + '：' + s.content; }).join('\n') : '',
          knowledgePoints: r.knowledgePoints || [],
          source: 'photo-solve'
        }
      },
      success: function(res) {
        wx.hideLoading();
        var result = res.result || {};
        if (result.code === 0) {
          wx.showToast({ title: '已保存为卡片', icon: 'success' });
        } else {
          wx.showToast({ title: result.msg || '保存失败', icon: 'none' });
        }
      },
      fail: function(err) {
        wx.hideLoading();
        console.error('[photo-solve] 保存卡片失败:', err);
        wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      }
    });
  },

  onShareAppMessage() {
    return { title: '知记 AI · 拍照解题', path: '/pages/ai/index/index' };
  },
});
