// UI navigation only: recheck the existing cleared query and pass an ID-based intent.
interface ReopenHost {
  data: { inspect: boolean };
  setData(patch: { actionError: string }): void;
}
interface ClearedReader { cleared(): { cards: { id: number }[] } }
const pending = new WeakMap<ReopenHost, object>();
export function resetReopenNavigation(host: ReopenHost): void { pending.delete(host); }
export function navigateReopen(host: ReopenHost, reader: ClearedReader, id: number, refresh: () => unknown): void {
  if (pending.has(host)) return;
  const token = {};
  try {
    if (!Number.isSafeInteger(id) || id <= 0 || !reader.cleared().cards.some(card => card.id === id)) {
      throw new Error('资产状态已变化，无法重新开仓，请刷新列表');
    }
    pending.set(host, token);
    wx.navigateTo({
      url: '/pages/asset-detail/index?id=' + id + '&openBuy=1&source=reopen' + (host.data.inspect ? '&inspect=1' : ''),
      fail: error => {
        if (pending.get(host) !== token) return;
        pending.delete(host); host.setData({ actionError: error.errMsg });
      }
    });
    // Keep the gate until this source page returns to onShow; success does not permit a second tap.
  } catch (error) {
    pending.delete(host); refresh();
    host.setData({ actionError: error instanceof Error ? error.message : String(error) });
  }
}
