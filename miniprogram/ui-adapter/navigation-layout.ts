export interface CapsuleRect { left: number; right: number; top: number; bottom: number; height: number; width: number }
export interface NavigationLayout { statusHeight: number; barHeight: number; totalHeight: number; actionLeft: number; titleCenter: number; titleMaxWidth: number }
export function navigationLayout(width = 375, status = 24, capsule: CapsuleRect | null = null, refresh = true): NavigationLayout {
  if (!Number.isFinite(width) || width < 280) width = 375;
  if (!Number.isFinite(status) || status < 0 || status > 100) status = 24;
  const valid = capsule && Number.isFinite(capsule.left) && capsule.left > width / 2 && capsule.right <= width &&
    Number.isFinite(capsule.top) && capsule.top >= status && capsule.top <= status + 40 && capsule.height > 0 && capsule.height <= 48;
  const capsuleLeft = valid ? capsule.left : width - 96;
  const barHeight = valid ? Math.max(56, (capsule.top - status) * 2 + capsule.height) : 56;
  const actionLeft = Math.max(56, capsuleLeft - 52);
  // Four-character title remains centered where the platform capsule leaves room.
  const titleCenter = refresh ? Math.min(width / 2, actionLeft - 8 - width * 38 / 750 * 2) : width / 2;
  const rightEdge = refresh ? actionLeft - 8 : capsuleLeft - 8;
  const titleMaxWidth = Math.max(0, 2 * Math.min(titleCenter - 56, rightEdge - titleCenter));
  return { statusHeight: status, barHeight, totalHeight: status + barHeight, actionLeft, titleCenter, titleMaxWidth };
}
export function readNavigationLayout(refresh = true): NavigationLayout {
  let width = 375, status = 24, capsule: CapsuleRect | null = null;
  try { const info = wx.getWindowInfo(); width = info.windowWidth; status = info.statusBarHeight; } catch { /* Simulator fallback. */ }
  try { capsule = wx.getMenuButtonBoundingClientRect(); } catch { /* Keep capsule space reserved. */ }
  return navigationLayout(width, status, capsule, refresh);
}

