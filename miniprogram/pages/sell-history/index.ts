import { getUiContext } from '../../services/ui-context';
import { snapshotUiState } from '../../services/snapshot-recovery-service';
import { blockDeveloperRoute, developerInspect } from '../../services/app-environment';
import { RollbackSelection } from '../../services/ui-history-service';
import { pageLoading, disposePageLoading } from '../../ui-adapter/loading-presentation';
import { initialFontData, syncFontPresentation } from '../../ui-adapter/font-presentation';
const context = getUiContext();
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);
Page({
  data: { ...snapshotUiState(), ...initialFontData,id:0,inspect:false,name:'',view:null as ReturnType<typeof context.history.read> | null,
    ready:false,loading:false,error:'',actionError:'',selection:null as RollbackSelection | null,busy:false},
  actionPending:false,
  actionEpoch:0,
  confirmEpoch:0,
  onLoad(options: {id?:string;inspect?:string;preview?:string}) {
    if (blockDeveloperRoute(options)) return;
    syncFontPresentation(this);
    const id = Number(options.id);
    this.setData({id:Number.isSafeInteger(id) && id > 0 ? id : 0,inspect:developerInspect(options.inspect)});
    this.reload();
  },
  onShow() { if (this.data.id > 0) syncFontPresentation(this); this.reload(); },
  onPullDownRefresh() { this.reload(); wx.stopPullDownRefresh(); },
  onUnload() { this.actionEpoch++; this.confirmEpoch++; disposePageLoading(this); },
  reload() {
    this.setData(snapshotUiState(context.snapshot));
    const loading=pageLoading(this),request=loading.begin();
    if (request === undefined) return false;
    try {
      if (!this.data.id) throw new Error('资产 ID 无效');
      const view = context.history.read(this.data.id);
      this.setData(snapshotUiState(context.snapshot));
      loading.success(request,{view,name:view.name}); return true;
    } catch(error) { loading.failure(request,{error:errorText(error)}); return false; }
  },
  back() {
    if (!this.data.busy) wx.navigateBack({fail:() => wx.reLaunch({url:'/pages/home/index' + (this.data.inspect ? '?inspect=1' : '')})});
  },
  recordMenu(event: WechatMiniprogram.TouchEvent) {
    if (this.data.busy || this.data.selection || this.actionPending) return;
    const id = Number(event.currentTarget.dataset.id);
    if (!this.data.view?.records.some(record => record.id === id)) return;
    this.actionPending = true;
    const epoch = ++this.actionEpoch;
    this.setData({actionError:''});
    wx.showActionSheet({itemList:['卖出撤回'],success:result => {
      if (epoch !== this.actionEpoch) return;
      this.actionPending = false;
      if (result.tapIndex === 0) this.prepareRollback(id);
    },fail:error => {
      if (epoch !== this.actionEpoch) return;
      this.actionPending = false;
      if (!/cancel/i.test(error.errMsg)) this.setData({actionError:error.errMsg});
    }});
  },
  prepareRollback(sellId:number) {
    if (this.data.busy || this.data.selection) return;
    if (this.data.inspect) { this.setData({actionError:'只读验收入口不撤回数据'}); return; }
    try {
      const selection = context.history.prepareRollback(this.data.id,sellId);
      this.setData({selection,actionError:''});
      const epoch = ++this.confirmEpoch;
      wx.showModal({title:'撤回卖出',content:'确定要撤回这条卖出记录吗？撤回后将恢复买入记录的剩余数量。',
        cancelText:'取消',confirmText:'确定撤回',confirmColor:'#FF4D67',success:result => {
          if (epoch !== this.confirmEpoch) return;
          if (result.confirm) this.confirmRollback(); else this.cancelRollback();
        },fail:error => {
          if (epoch !== this.confirmEpoch) return;
          this.cancelRollback();
          if (!/cancel/i.test(error.errMsg)) this.setData({actionError:error.errMsg});
        }});
    } catch(error) { this.setData({selection:null,actionError:errorText(error)}); this.reload(); }
  },
  cancelRollback() { if (!this.data.busy) { this.confirmEpoch++; this.setData({selection:null}); } },
  confirmRollback() {
    const selection = this.data.selection;
    if (!selection || this.data.busy || this.data.inspect) return;
    this.confirmEpoch++;
    this.setData({busy:true,actionError:''});
    try {
      context.history.rollback(selection);
      // Consume confirmation before reading: failed readback cannot submit twice.
      this.setData({selection:null});
      if (!this.reload()) this.setData({actionError:'已撤回，读取失败，请刷新后查看'});
      wx.showToast({title:'已撤回',icon:'success'});
    } catch(error) { this.setData({selection:null,actionError:errorText(error)}); this.reload(); }
    finally { this.setData({busy:false}); }
  }
});
