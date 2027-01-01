import { readNavigationLayout } from '../../ui-adapter/navigation-layout';
import { isDevelopment } from '../../services/app-environment';
const closingRequests = new WeakSet<object>();
const detachedDrawers = new WeakSet<object>();
function debugInteraction(drawer: {data:{open:boolean;development?:boolean}}, step: string): void {
  // TEMP: state transitions only, no move logging, UI patches or Storage.
  if (drawer.data.development && isDevelopment()) {
    console.info('[drawer-interaction]', step, { open: drawer.data.open, pending: closingRequests.has(drawer), swipe: 'suspended' });
  }
}
function drawerWidth(): number {
  try { const width = wx.getWindowInfo().windowWidth; if (Number.isFinite(width) && width >= 280) return width * .845; }
  catch { /* Same 375px viewport fallback as the existing navigation layout. */ }
  return 375 * .845;
}
Component({
  properties: { open: Boolean, development: Boolean, fontStyle: String },
  data: { statusHeight: 24, drawerWidth: 375 * .845, gestureEpoch: 0 },
  lifetimes: {
    attached() { detachedDrawers.delete(this); this.setData({ statusHeight: readNavigationLayout(false).statusHeight, drawerWidth: drawerWidth() }); },
    detached() { detachedDrawers.add(this); closingRequests.delete(this); }
  },
  observers: { open() { closingRequests.delete(this); this.setData({ drawerWidth: drawerWidth(), gestureEpoch: this.data.gestureEpoch + 1 }); } },
  pageLifetimes: {
    resize() { this.resetGesture(); },
    hide() { this.resetGesture(); }
  },
  methods: {
    resetGesture() { this.setData({ drawerWidth: drawerWidth(), gestureEpoch: this.data.gestureEpoch + 1 }); },
    gestureClose(payload: {epoch:number}) {
      if (!detachedDrawers.has(this) && payload.epoch === this.data.gestureEpoch) this.close();
    },
    gestureAction(payload: {epoch:number;action:string}) {
      if (!detachedDrawers.has(this) && payload.epoch === this.data.gestureEpoch) {
        this.action({ currentTarget: { dataset: { action: payload.action } } });
      }
    },
    close() {
      if (!this.data.open || closingRequests.has(this)) return;
      debugInteraction(this, 'mask-close');
      closingRequests.add(this); this.triggerEvent('close');
    },
    action(event: {currentTarget:{dataset:{action?:unknown}}}) {
      debugInteraction(this, 'menu:' + String(event.currentTarget.dataset.action));
      if (!this.data.open || closingRequests.has(this)) return;
      const action = String(event.currentTarget.dataset.action);
      if (!['import', 'export', 'safety', 'settings', 'transfer', 'verify'].includes(action)) return;
      if ((action === 'transfer' || action === 'verify') && !isDevelopment()) return;
      const pendingAction = action;
      closingRequests.add(this);
      try { this.triggerEvent('action', { action: pendingAction }); }
      catch (error) { closingRequests.delete(this); throw error; }
    },
    preventScroll() {}
  }
});
