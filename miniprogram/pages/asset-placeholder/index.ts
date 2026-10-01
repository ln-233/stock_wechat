import { getUiContext } from '../../services/ui-context';
const ui = getUiContext();
Page({
  data: { id: 0, name: '', error: '' },
  onLoad(options: Record<string, string | undefined>) {
    const id = Number(options.id);
    if (!Number.isSafeInteger(id) || id < 1) { this.setData({ error: '资产编号无效' }); return; }
    this.setData({ id }); this.reload();
  },
  onShow() { if (this.data.id) this.reload(); },
  reload() {
    try { this.setData({ name: ui.ui.visibleAsset(this.data.id).stockName, error: '' }); }
    catch (error) { this.setData({ error: error instanceof Error ? error.message : String(error) }); }
  },
  back() { wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/home/index' }) }); }
});
