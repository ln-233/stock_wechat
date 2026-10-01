import { getUiContext } from '../../services/ui-context';
import { homeView } from '../../view-model/home';
import { emptyState } from '../../models/state';
import { StaleTransferPreviewError } from '../../services/verified-transfer-service';

const ui = getUiContext();
type TransferPreview = ReturnType<typeof ui.transfer.preview>;
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);
Page({
  data: {
    view: homeView(emptyState()), loading: true, error: '', actionError: '', busy: false,
    renameId: 0, renameName: '', renameError: '', drawerOpen: false,
    transferPreview: null as TransferPreview | null
  },
  onShow() { this.reload(); },
  onPullDownRefresh() { this.reload(); wx.stopPullDownRefresh(); },
  reload() {
    this.setData({ loading: true, error: '', actionError: '' });
    try { this.setData({ view: ui.ui.home() }); }
    catch (error) { this.setData({ error: errorText(error) }); }
    finally { this.setData({ loading: false }); }
  },
  addAsset() { wx.navigateTo({ url: '/pages/add-asset/index', fail: e => this.setData({ actionError: e.errMsg }) }); },
  openAsset(event: WechatMiniprogram.CustomEvent<{ id: number }>) {
    try {
      const asset = ui.ui.visibleAsset(event.detail.id);
      // Phase 2A placeholder is read-only; opening-price recalculation belongs to Phase 2B.
      wx.navigateTo({ url: '/pages/asset-placeholder/index?id=' + asset.id,
        fail: e => this.setData({ actionError: e.errMsg }) });
    } catch (error) { this.setData({ actionError: errorText(error) }); }
  },
  cardMenu(event: WechatMiniprogram.CustomEvent<{ id: number }>) {
    try {
      const asset = ui.ui.visibleAsset(event.detail.id);
      wx.showActionSheet({ itemList: ['修改名称', '卖出记录', '删除资产'], success: result => {
        if (result.tapIndex === 0) this.setData({ renameId: asset.id, renameName: asset.stockName, renameError: '' });
        if (result.tapIndex === 1) this.historyPending();
        if (result.tapIndex === 2) this.confirmDelete(asset.id, asset.stockName);
      } });
    } catch (error) { this.setData({ actionError: errorText(error) }); }
  },
  historyPending() { wx.showToast({ title: '卖出历史将在 Phase 2C 开放', icon: 'none' }); },
  clearedPending() { wx.showToast({ title: '清仓资产将在 Phase 2C 开放', icon: 'none' }); },
  onRenameInput(event: WechatMiniprogram.Input) { this.setData({ renameName: event.detail.value, renameError: '' }); },
  cancelRename() { if (!this.data.busy) this.setData({ renameId: 0, renameError: '' }); },
  saveRename() {
    if (this.data.busy) return;
    if (!this.data.renameName.trim()) { this.setData({ renameError: '请输入股票名称' }); return; }
    this.setData({ busy: true });
    try { ui.ui.rename(this.data.renameId, this.data.renameName); this.setData({ renameId: 0 }); this.reload(); }
    catch (error) { this.setData({ renameError: errorText(error) }); }
    finally { this.setData({ busy: false }); }
  },
  confirmDelete(id: number, name: string) {
    if (this.data.busy) return;
    wx.showModal({ title: '删除资产', content: '删除“' + name + '”后，该资产及相关持仓记录会被隐藏。是否继续？',
      confirmText: '删除', confirmColor: '#bf3d3d', success: result => {
        if (!result.confirm || this.data.busy) return;
        this.setData({ busy: true, actionError: '' });
        try { ui.ui.remove(id); this.reload(); }
        catch (error) { this.setData({ actionError: errorText(error) }); }
        finally { this.setData({ busy: false }); }
      }
    });
  },
  openDrawer() { if (!this.data.busy) this.setData({ drawerOpen: true }); },
  closeDrawer() { this.setData({ drawerOpen: false }); },
  drawerAction(event: WechatMiniprogram.CustomEvent<{ action: string }>) {
    this.closeDrawer();
    if (event.detail.action === 'transfer') this.previewTransfer();
    if (event.detail.action === 'verify') wx.navigateTo({
      url: '/pages/verify/index', fail: error => this.setData({ actionError: error.errMsg })
    });
    if (event.detail.action === 'export') wx.showToast({ title: 'CSV 导出界面尚未迁移', icon: 'none' });
  },
  previewTransfer() {
    if (this.data.busy) return;
    try { this.setData({ transferPreview: ui.transfer.preview(), actionError: '' }); }
    catch (error) { this.setData({ transferPreview: null, actionError: errorText(error) }); }
  },
  cancelTransfer() {
    if (this.data.busy) return;
    ui.transfer.discard(); this.setData({ transferPreview: null });
  },
  confirmTransfer() {
    const preview = this.data.transferPreview;
    if (!preview || this.data.busy) return;
    wx.showModal({
      title: '确认导入已验证数据',
      content: preview.targetHasData
        ? '正式区已有 ' + preview.targetAssetCount + ' 条资产。此次将替换正式区四表数据，并保留上一版快照。验证区数据不变。是否继续？'
        : '将预览中已校验的四表数据写入正式区。验证区数据不变。是否继续？',
      confirmText: '确认导入', success: result => {
        if (!result.confirm || this.data.busy) return;
        this.setData({ busy: true, actionError: '' });
        try {
          ui.transfer.commit(true); this.setData({ transferPreview: null }); this.reload();
          wx.showToast({ title: '已导入正式区', icon: 'success' });
        } catch (error) {
          if (error instanceof StaleTransferPreviewError) this.setData({ transferPreview: null });
          this.setData({ actionError: errorText(error) });
        }
        finally { this.setData({ busy: false }); }
      }
    });
  }
});



