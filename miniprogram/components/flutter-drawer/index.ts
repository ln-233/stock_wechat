import { readNavigationLayout } from '../../ui-adapter/navigation-layout';
Component({
  properties: { open: Boolean },
  data: { statusHeight: 24 },
  lifetimes: { attached() { this.setData({ statusHeight: readNavigationLayout(false).statusHeight }); } },
  methods: {
    close() { this.triggerEvent('close'); },
    action(event: WechatMiniprogram.TouchEvent) {
      this.triggerEvent('action', { action: String(event.currentTarget.dataset.action) });
    },
    preventScroll() {}
  }
});
