/**
 * 空状态组件
 */
Component({
  options: { multipleSlots: true },
  properties: {
    image: { type: String, value: '' },
    text: { type: String, value: '暂无数据' },
    buttonText: { type: String, value: '' }
  },
  methods: {
    onTap() { this.triggerEvent('action'); }
  }
});
