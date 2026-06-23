Component({
  options: { addGlobalClass: true },
  properties: {
    name: { type: String, value: '' },
    size: { type: String, value: 'md' }, // xs/sm/md/lg/xl
    color: { type: String, value: 'default' } // default/primary/white/success/warning/danger
  },

  data: {
    src: '',
    sizeClass: 'svg-icon-md'
  },

  observers: {
    'name,color': function(name, color) {
      const suffix = color && color !== 'default' ? `-${color}` : '';
      this.setData({
        src: `/images/icons/${name}${suffix}.svg`
      });
    },
    'size': function(size) {
      this.setData({ sizeClass: `svg-icon-${size}` });
    }
  }
});
