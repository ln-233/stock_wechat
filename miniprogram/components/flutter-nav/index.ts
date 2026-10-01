import { navigationLayout, readNavigationLayout } from '../../ui-adapter/navigation-layout';
Component({
  properties: { title: String, back: Boolean, refresh: Boolean, busy: Boolean },
  data: { layout: navigationLayout() },
  lifetimes: { attached() { this.setData({ layout: readNavigationLayout(this.data.refresh) }); } },
  pageLifetimes: { resize() { this.setData({ layout: readNavigationLayout(this.data.refresh) }); } },
  methods: {
    leftTap() { if (!this.data.busy) this.triggerEvent(this.data.back ? 'back' : 'menu'); },
    refreshTap() { if (!this.data.busy) this.triggerEvent('refresh'); }
  }
});
