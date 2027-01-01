import { getUiContext } from '../../services/ui-context';
import { snapshotUiState } from '../../services/snapshot-recovery-service';
import { OperationForm, OperationKind } from '../../ui-adapter/operation-form';
import { blockDeveloperRoute, developerInspect } from '../../services/app-environment';
import { pageLoading, disposePageLoading } from '../../ui-adapter/loading-presentation';
import { initialFontData, syncFontPresentation } from '../../ui-adapter/font-presentation';

const context = getUiContext();
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);
Page({
  data: { ...snapshotUiState(), ...initialFontData, id: 0, name: '', view: null as ReturnType<typeof context.detail.read> | null,
    ready:false, loading: false, error: '', actionError: '', inspect: false, sheetOpen: false,
    form: null as OperationForm | null, formError: '', saving: false },
  reopenIntent: false,
  reopenForm: false,
  reopenError: '',
  onLoad(options: { id?: string; inspect?: string; preview?: string; fromDuplicate?: string; openBuy?: string; source?: string }) {
    if (blockDeveloperRoute(options)) return;
    syncFontPresentation(this);
    this.reopenIntent = options.openBuy === '1' && options.source === 'reopen';
    this.reopenForm = false;
    this.reopenError = '';
    const id = Number(options.id);
    this.setData({ id: Number.isSafeInteger(id) && id > 0 ? id : 0, inspect: developerInspect(options.inspect), error: '', view: null });
    const loading = pageLoading(this), request = loading.begin();
    if (request === undefined) return;
    try {
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error('资产 ID 无效');
      const view = this.data.inspect || options.fromDuplicate === '1' || this.reopenIntent || context.snapshot?.writeLocked ? context.detail.read(id) : context.detail.enter(id);
      this.setData(snapshotUiState(context.snapshot));
      if (loading.success(request, {view,name:view.name})) this.consumeReopenIntent();
    } catch (error) { loading.failure(request, {error:errorText(error)}); }
  },
  onShow() { if (this.data.id > 0 && !this.data.error) { syncFontPresentation(this); this.reload(); } },
  onUnload() { this.reopenIntent = false; this.reopenForm = false; this.reopenError = ''; disposePageLoading(this); },
  onPullDownRefresh() { this.reload(); wx.stopPullDownRefresh(); },
  reload() {
    this.setData(snapshotUiState(context.snapshot));
    const loading = pageLoading(this), request = loading.begin();
    if (request === undefined) return false;
    try {
      const view = context.detail.read(this.data.id);
      this.setData(snapshotUiState(context.snapshot));
      if (loading.success(request, {view,name:view.name,actionError:this.reopenError})) this.consumeReopenIntent(); return true;
    } catch (error) { loading.failure(request, {error:errorText(error)}); return false; }
  },
  back() {
    if (this.data.saving) return;
    wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/home/index' + (this.data.inspect ? '?inspect=1' : '') }) });
  },
  noop() {},
  openHistory() {
    if (!this.data.view || this.data.saving) return;
    wx.navigateTo({ url: '/pages/sell-history/index?id=' + this.data.id + (this.data.inspect ? '&inspect=1' : ''),
      fail: error => this.setData({ actionError: error.errMsg }) });
  },
  openOperations() { if (this.data.view && !this.data.saving) { this.reopenError = ''; this.setData({ sheetOpen: true, actionError: '' }); } },
  consumeReopenIntent() {
    if (!this.reopenIntent || !this.data.ready || !this.data.view) return;
    this.reopenIntent = false;
    try {
      if (!context.history.cleared().cards.some(card => card.id === this.data.id)) throw new Error('资产状态已变化，无法重新开仓，请刷新列表');
      this.openForm('buy'); this.reopenForm = this.data.form?.kind === 'buy';
      if (!this.reopenForm) this.reopenError = this.data.actionError;
    } catch (error) { this.reopenError = errorText(error); this.setData({ actionError: this.reopenError }); }
  },
  closeSheet() { this.setData({ sheetOpen: false }); },
  chooseOperation(event: WechatMiniprogram.TouchEvent) {
    const kind = event.currentTarget.dataset.kind as OperationKind;
    if (kind === 'buy' || kind === 'dividend' || kind === 'parameters') this.openForm(kind);
  },
  openForm(kind: OperationKind, buyId = 0) {
    if (this.data.saving) return;
    this.reopenForm = false;
    try { this.setData({ form: context.detail.form(this.data.id,kind,buyId), formError: '', sheetOpen: false }); }
    catch (error) { this.setData({ actionError: errorText(error), sheetOpen: false }); }
  },
  closeForm() { if (!this.data.saving) { this.reopenForm = false; this.setData({ form: null, formError: '' }); } },
  inputField(event: WechatMiniprogram.Input) {
    if (this.data.saving || !this.data.form) return;
    const key = String(event.currentTarget.dataset.key);
    if (!this.data.form.fields.some(field => field.key === key && !field.date)) return;
    this.setData({ ['form.values.'+key]: event.detail.value, formError: '' });
  },
  dateField(event: WechatMiniprogram.PickerChange) {
    if (this.data.saving || !this.data.form) return;
    this.setData({ 'form.values.date': String(event.detail.value).replace(/-/g,'.'), 'form.pickerDate': String(event.detail.value), formError: '' });
  },
  saveForm() {
    const form = this.data.form;
    if (!form || this.data.saving) return;
    if (this.data.inspect) { this.setData({ formError: '只读验收入口不保存数据' }); return; }
    this.setData({ saving: true, formError: '' });
    try {
      if (this.reopenForm && !context.history.cleared().cards.some(card => card.id === this.data.id)) throw new Error('资产状态已变化，无法重新开仓，请刷新列表');
      context.detail.save(this.data.id,form);
      // Consume the command before reload: a read failure must never enable duplicate saving.
      this.reopenForm = false; this.setData({ form: null });
      const read = this.reload();
      if (!read) this.setData({ actionError: '已保存，读取失败，请刷新后查看' });
      wx.showToast({ title: '已保存', icon: 'success' });
    } catch (error) { this.setData({ formError: errorText(error) }); }
    finally { this.setData({ saving: false, ...snapshotUiState(context.snapshot) }); }
  },
  recordMenu(event: WechatMiniprogram.TouchEvent) {
    if (this.data.saving || !this.data.view) return;
    const buyId = Number(event.currentTarget.dataset.id);
    wx.showActionSheet({ itemList: ['卖出','删除'], success: result => {
      if (result.tapIndex === 0) this.openForm('sell',buyId);
      if (result.tapIndex === 1) this.confirmDelete(buyId);
    } });
  },
  confirmDelete(buyId: number) {
    if (this.data.saving || this.data.inspect) {
      if (this.data.inspect) wx.showToast({title:'只读验收入口不删除数据',icon:'none'});
      return;
    }
    wx.showModal({ title: '删除记录', content: '这条买入记录会被隐藏，后续不再计入持仓。', confirmText: '删除', confirmColor: '#FF4D67', success: result => {
      if (!result.confirm || this.data.saving || this.data.inspect) return;
      this.setData({ saving: true });
      try { context.detail.removeBuy(this.data.id,buyId); this.reload(); }
      catch (error) { this.setData({ actionError: errorText(error) }); }
      finally { this.setData({ saving: false }); }
    } });
  }
});
