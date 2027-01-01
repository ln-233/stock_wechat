import { getUiContext } from '../../services/ui-context';
import { snapshotUiState } from '../../services/snapshot-recovery-service';
import { percent } from '../../formatters/display';
import { DuplicateAssetNameError } from '../../services/ui-asset-service';
import { initialFontData, syncFontPresentation } from '../../ui-adapter/font-presentation';
const ui = getUiContext();
Page({
  data: { ...snapshotUiState(),
    ...initialFontData,
    name: '', error: '', saving: false, saved: false, duplicatePending: false,
    annualPercentage: percent(0.15), dropPercentage: percent(0.03)
  },
  alive: true,
  onLoad() { syncFontPresentation(this); this.alive = true; this.setData(snapshotUiState(ui.snapshot)); },
  onShow() { syncFontPresentation(this); this.setData(snapshotUiState(ui.snapshot)); },
  onUnload() { this.alive = false; },
  onNameInput(event: WechatMiniprogram.Input) {
    if (!this.data.saved && !this.data.saving && !this.data.duplicatePending) this.setData({ name: event.detail.value, error: '' });
  },
  save() {
    if (this.data.saving || this.data.duplicatePending || !this.alive) return;
    if (this.data.saved) { this.returnHome(); return; }
    if (!this.data.name.trim()) { this.setData({ error: '请输入股票名称' }); return; }
    this.setData({ saving: true, error: '' });
    try {
      ui.ui.create(this.data.name);
      // A navigation failure must never allow a second create.
      this.setData({ saved: true });
      wx.showToast({ title: '资产已添加', icon: 'success' });
      this.returnHome();
    } catch (error) {
      if (error instanceof DuplicateAssetNameError) { this.offerExisting(error); return; }
      this.setData({ error: (this.data.saved ? '资产已保存。' : '') +
        (error instanceof Error ? error.message : String(error)) });
    } finally { this.setData({ saving: false, ...snapshotUiState(ui.snapshot) }); }
  },
  offerExisting(duplicate: DuplicateAssetNameError) {
    this.setData({ duplicatePending: true });
    let consumed = false;
    wx.showModal({ title: '资产已存在',
      content: '已存在同名资产“' + duplicate.assetName + '”，无需重复创建。是否进入已有资产？',
      cancelText: '取消', confirmText: '进入资产', success: result => {
        if (consumed) return; consumed = true;
        if (!this.alive) return;
        this.setData({ duplicatePending: false });
        if (!result.confirm) return;
        try {
          const asset = ui.ui.visibleAsset(duplicate.assetId);
          if (asset.stockName !== duplicate.assetName) throw new Error('资产名称已变化，请重新保存以检查');
          // This entry reads existing values; it does not run entry-time price writes.
          wx.navigateTo({ url: '/pages/asset-detail/index?id=' + asset.id + '&fromDuplicate=1',
            fail: error => { if (this.alive) this.setData({ error: error.errMsg }); } });
        } catch (error) { this.setData({ error: error instanceof Error ? error.message : String(error) }); }
      }, fail: error => {
        if (consumed) return; consumed = true;
        if (this.alive) this.setData({ duplicatePending: false, error: '无法显示资产确认：' + error.errMsg });
      }
    });
  },
  returnHome() {
    wx.navigateBack({ fail: () => wx.reLaunch({
      url: '/pages/home/index',
      fail: error => this.setData({ error: (this.data.saved ? '资产已保存，' : '') +
        '返回失败，请点击返回首页重试。' + error.errMsg })
    }) });
  },
  cancel() { if (!this.data.saving && !this.data.duplicatePending) this.returnHome(); }
});
