/**
 * 加载状态 / 骨架屏
 */
Component({
  properties: {
    show: { type: Boolean, value: true },
    type: { type: String, value: 'spinner' }, // spinner | skeleton
    text: { type: String, value: '加载中...' },
    rows: { type: Number, value: 3 },
    fullscreen: { type: Boolean, value: false }
  }
});
