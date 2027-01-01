import { navigationLayout, readNavigationLayout } from '../../ui-adapter/navigation-layout';
function layoutFor(refresh: boolean, star: boolean) {
  const layout = readNavigationLayout(refresh || star);
  if (star) layout.titleCenter = (56 + layout.actionLeft - 8) / 2;
  return layout;
}
Component({
  properties: { title: String, back: Boolean, refresh: Boolean, busy: Boolean, star: Boolean, fontStyle: String },
  data: { layout: navigationLayout() },
  lifetimes: { attached() { this.setData({ layout: layoutFor(this.data.refresh, this.data.star) }); } },
  pageLifetimes: { resize() { this.setData({ layout: layoutFor(this.data.refresh, this.data.star) }); } },
  methods: {
    starTap() { /* Flutter's star button has no action or persisted state. */ },
    leftTap() { if (!this.data.busy) this.triggerEvent(this.data.back ? 'back' : 'menu'); },
    refreshTap() { if (!this.data.busy) this.triggerEvent('refresh'); }
  }
});
