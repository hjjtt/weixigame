/**
 * 确认弹窗 / 隐私协议
 */
Component({
  options: { multipleSlots: true },
  properties: {
    visible: { type: Boolean, value: false },
    title: { type: String, value: '提示' },
    content: { type: String, value: '' },
    confirmText: { type: String, value: '确定' },
    cancelText: { type: String, value: '取消' },
    showCancel: { type: Boolean, value: true },
    showCheckbox: { type: Boolean, value: false },
    checkboxText: { type: String, value: '不再提示' },
    maskClosable: { type: Boolean, value: true },
    type: { type: String, value: 'default' } // default | privacy | warning
  },
  data: {
    checked: false
  },
  methods: {
    onMask() {
      if (this.data.maskClosable) this.onCancel();
    },
    onCancel() { this.triggerEvent('cancel', { checked: this.data.checked }); },
    onConfirm() { this.triggerEvent('confirm', { checked: this.data.checked }); },
    onCheck(e) { this.setData({ checked: e.detail.value.length > 0 }); }
  }
});
