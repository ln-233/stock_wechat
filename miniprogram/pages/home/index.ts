import { getUiContext } from '../../services/ui-context';
import { snapshotUiState } from '../../services/snapshot-recovery-service';
import { SnapshotPublishError } from '../../storage/snapshot-state-store';
import { HomeFilter, homeView } from '../../view-model/home';
import { blockDeveloperRoute, configureUserMode, developerInspect, isDevelopment } from '../../services/app-environment';
import { emptyState } from '../../models/state';
import { StaleTransferPreviewError } from '../../services/verified-transfer-service';
import { chooseImportCsv } from '../../ui-adapter/import-file-picker';
import { drawerFreezeData, openDrawerPresentation, closeDrawerPresentation, runDrawerAction, disposeDrawerPresentation } from '../../ui-adapter/drawer-presentation';
import { homeLoadDebug, importDebug } from '../../services/import-debug';
import { pageLoading, disposePageLoading } from '../../ui-adapter/loading-presentation';
import { navigateReopen, resetReopenNavigation } from '../../ui-adapter/reopen-navigation';
import { initialFontData, syncFontPresentation, consumeSettingsReturn, navigateSettings } from '../../ui-adapter/font-presentation';
import { importPreflightDetails } from '../../ui-adapter/import-preflight';
import { navigateDataSafety } from '../../ui-adapter/data-safety-navigation';

const ui = getUiContext();
type TransferPreview = ReturnType<typeof ui.transfer.preview>;
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);
Page({
  data: { ...snapshotUiState(),
    ...initialFontData,
    ...drawerFreezeData,
    view: homeView(emptyState()), filter: 'CURRENT' as HomeFilter, development: false,
    ready: false, loading: false, error: '', actionError: '', busy: false, inspect: false,
    renameId: 0, renameName: '', renameError: '', drawerOpen: false, pageScrollLocked: false,
    transferPreview: null as TransferPreview | null,
    csvImportPreview: null as (ReturnType<typeof ui.csvImport.preview> & ReturnType<typeof importPreflightDetails>) | null, importStatus: ''
  },
  blocked: false,
  onLoad(options: { inspect?: string; preview?: string; userMode?: string } = {}) {
    configureUserMode(options);
    this.blocked = blockDeveloperRoute(options);
    if (this.blocked) return;
    syncFontPresentation(this);
    this.setData({ filter: 'CURRENT', inspect: developerInspect(options.inspect), development: isDevelopment() }); this.reload();
  },
  onShow() {
    if (this.blocked) return;
    syncFontPresentation(this); resetReopenNavigation(this);
    if (consumeSettingsReturn(this) && this.data.ready) return;
    this.reload();
  },
  onUnload() { disposeDrawerPresentation(this); resetReopenNavigation(this); disposePageLoading(this); },
  onPullDownRefresh() { if (!this.data.pageScrollLocked) this.reload(); wx.stopPullDownRefresh(); },
  reload() {
    this.setData(snapshotUiState(ui.snapshot));
    if (this.blocked) return false;
    const loading = pageLoading(this), request = loading.begin();
    if (request === undefined) return false;
    try {
      const view = ui.ui.home(this.data.filter);
      this.setData(snapshotUiState(ui.snapshot));
      loading.success(request, { view, development: isDevelopment(), actionError:'' });
      homeLoadDebug(ui.repository.storage.key, view.assetCount); return true;
    }
    catch (error) { loading.failure(request, {error:errorText(error)}); return false; }
  },
  selectFilter(event: WechatMiniprogram.TouchEvent) {
    const filter = String(event.currentTarget.dataset.filter);
    if (!['CURRENT','HOLDING','WATCHING','CLEARED'].includes(filter)) return;
    this.setData({ filter: filter as HomeFilter }); this.reload();
  },
  openClearedHistory(event: WechatMiniprogram.CustomEvent<{id:number}>) {
    try {
      if (!ui.history.cleared().cards.some(card => card.id === event.detail.id)) throw new Error('资产状态已变化，请刷新列表');
      this.openHistory(event.detail.id);
    } catch(error) { this.reload(); this.setData({actionError:errorText(error)}); }
  },
  reopenCleared(event: WechatMiniprogram.CustomEvent<{id:number}>) {
    if (this.blocked || this.data.busy) return;
    navigateReopen(this, ui.history, Number(event.detail.id), () => this.reload());
  },
  addAsset() { wx.navigateTo({ url: '/pages/add-asset/index', fail: e => this.setData({ actionError: e.errMsg }) }); },
  openAsset(event: WechatMiniprogram.CustomEvent<{ id: number }>) {
    try {
      const asset = ui.ui.visibleAsset(event.detail.id);
      wx.navigateTo({ url: '/pages/asset-detail/index?id=' + asset.id + (this.data.inspect ? '&inspect=1' : ''),
        fail: e => this.setData({ actionError: e.errMsg }) });
    } catch (error) { this.setData({ actionError: errorText(error) }); }
  },
  cardMenu(event: WechatMiniprogram.CustomEvent<{ id: number }>) {
    try {
      const asset = ui.ui.visibleAsset(event.detail.id);
      wx.showActionSheet({ itemList: ['修改名称', '卖出记录', '删除资产'], success: result => {
        if (result.tapIndex === 0) this.setData({ renameId: asset.id, renameName: asset.stockName, renameError: '' });
        if (result.tapIndex === 1) this.openHistory(asset.id);
        if (result.tapIndex === 2) this.confirmDelete(asset.id, asset.stockName);
      } });
    } catch (error) { this.setData({ actionError: errorText(error) }); }
  },
  openHistory(id: number) {
    wx.navigateTo({ url: '/pages/sell-history/index?id=' + id + (this.data.inspect ? '&inspect=1' : ''),
      fail: error => this.setData({ actionError: error.errMsg }) });
  },
  openCleared() {
    wx.navigateTo({ url: '/pages/cleared-assets/index' + (this.data.inspect ? '?inspect=1' : ''),
      fail: error => this.setData({ actionError: error.errMsg }) });
  },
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
  openDrawer() { openDrawerPresentation(this); },
  closeDrawer() { closeDrawerPresentation(this); },
  drawerAction(event: WechatMiniprogram.CustomEvent<{ action: string }>) {
    const action = event.detail.action;
    if (!['settings','import','export','safety','transfer','verify'].includes(action)) { this.closeDrawer(); return; }
    runDrawerAction(this, action, pendingAction => this.executeDrawerAction(pendingAction));
  },
  executeDrawerAction(action: string) {
    if (this.data.busy && action !== 'settings') return;
    if (action === 'settings') navigateSettings(this);
    if (action === 'import') void this.chooseFormalCsv();
    if (action === 'transfer' && isDevelopment()) this.previewTransfer();
    if (action === 'verify' && isDevelopment()) wx.navigateTo({
      url: '/pages/verify/index', fail: error => this.setData({ actionError: error.errMsg })
    });
    if (action === 'export') navigateDataSafety(this, 'export');
    if (action === 'safety') navigateDataSafety(this, 'safety');
  },
  previewTransfer() {
    if (this.data.busy || !isDevelopment()) return;
    ui.csvImport.discard(); this.setData({ csvImportPreview: null });
    try { this.setData({ transferPreview: ui.transfer.preview(), actionError: '' }); }
    catch (error) { this.setData({ transferPreview: null, actionError: errorText(error) }); }
  },
  cancelTransfer() {
    if (this.data.busy) return;
    ui.transfer.discard(); ui.csvImport.discard(); this.setData({ transferPreview: null, csvImportPreview: null });
  },
  async chooseFormalCsv() {
    if (this.data.busy) return;
    ui.transfer.discard(); ui.csvImport.discard();
    this.setData({ busy: true, transferPreview: null, csvImportPreview: null, actionError: '', importStatus: '正在读取 CSV…' });
    try {
      const file = await chooseImportCsv();
      if (!file) return;
      const preview = ui.csvImport.preview(file.text, file);
      this.setData({ csvImportPreview: { ...preview, ...importPreflightDetails(file.text) } });
    } catch (error) {
      importDebug('file/preview', { success: false });
      this.setData({ actionError: error instanceof SnapshotPublishError ? errorText(error) : '导入失败：' + errorText(error) });
    } finally { this.setData({ busy: false, importStatus: '' }); }
  },
  confirmCsvImport() {
    const preview = this.data.csvImportPreview;
    if (!preview || this.data.busy) return;
    wx.showModal({ title: '确认导入正式区', confirmText: '确认导入',
      content: '将 CSV 四表数据写入正式区 ' + preview.targetNamespace + '。' +
        (preview.targetHasData ? '正式区已有 ' + preview.targetAssetCount + ' 条资产，确认后替换四表，保留上一版快照。' : '验证区数据不变。') + '是否继续？',
      success: result => { if (result.confirm) void this.commitCsvImport(); }
    });
  },
  async commitCsvImport() {
    if (!this.data.csvImportPreview || this.data.busy) return;
    this.setData({ busy: true, actionError: '', importStatus: '正在导入…' });
    try {
      await ui.csvImport.commit(true);
      this.setData({ csvImportPreview: null });
      if (!this.reload()) {
        if(ui.snapshot){this.setData({actionError:'CSV 已验证并发布，但首页暂时无法读取。请核对本地数据，不要重复导入。'});return;}
        throw new Error('正式区已提交并回读，但首页读取失败，请检查上方错误');
      }
      wx.showToast({ title: '导入成功', icon: 'success' });
    } catch (error) {
      this.setData({ csvImportPreview: null, actionError: error instanceof SnapshotPublishError ? errorText(error) : errorText(error) + '；请重新选择 CSV 预览后重试' });
    } finally { this.setData({ busy: false, importStatus: '', ...snapshotUiState(ui.snapshot) }); }
  },
  confirmTransfer() {
    if (this.data.csvImportPreview) { this.confirmCsvImport(); return; }
    if (!isDevelopment()) return;
    const preview = this.data.transferPreview;
    if (!preview || this.data.busy) return;
    wx.showModal({
      title: '确认导入已验证数据',
      content: preview.targetHasData
        ? '正式区已有 ' + preview.targetAssetCount + ' 条资产。此次将替换正式区四表数据，并保留上一版快照。验证区数据不变。是否继续？'
        : '将预览中已校验的四表数据写入正式区。验证区数据不变。是否继续？',
      confirmText: '确认导入', success: result => {
        if (!result.confirm || this.data.busy || !isDevelopment()) return;
        this.setData({ busy: true, actionError: '' });
        try {
          ui.transfer.commit(true); this.setData({ transferPreview: null });
          if (!this.reload()) throw new Error('正式区已提交并回读，但首页读取失败');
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



