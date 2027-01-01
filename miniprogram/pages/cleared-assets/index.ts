import { getUiContext } from '../../services/ui-context';
import { blockDeveloperRoute, developerInspect, isDevelopment } from '../../services/app-environment';
import { pageLoading, disposePageLoading } from '../../ui-adapter/loading-presentation';
import { navigateReopen, resetReopenNavigation } from '../../ui-adapter/reopen-navigation';
import { initialFontData, syncFontPresentation } from '../../ui-adapter/font-presentation';
const context = getUiContext();
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);
Page({
  data:{ ...initialFontData,inspect:false,visualEmpty:false,view:null as ReturnType<typeof context.history.cleared> | null,ready:false,loading:false,error:'',actionError:''},
  blocked:false,
  onLoad(options: {inspect?:string;preview?:string} = {}) {
    this.blocked = blockDeveloperRoute(options); if (this.blocked) return;
    syncFontPresentation(this);
    this.setData({inspect:developerInspect(options.inspect),visualEmpty:developerInspect(options.inspect) && options.preview === 'empty'});
    this.reload();
  },
  onShow() { if (this.blocked) return; syncFontPresentation(this); resetReopenNavigation(this); this.reload(); },
  onUnload() { resetReopenNavigation(this); disposePageLoading(this); },
  onPullDownRefresh() { this.reload(); wx.stopPullDownRefresh(); },
  reload() {
    if (this.blocked) return false;
    const loading=pageLoading(this),request=loading.begin();
    if (request === undefined) return false;
    try {
      // Explicit readonly visual acceptance fixture; normal routes always read formal Storage.
      const view = this.data.visualEmpty && isDevelopment() ? {empty:true,cards:[]} : context.history.cleared();
      loading.success(request,{view,actionError:''}); return true;
    }
    catch(error) { loading.failure(request,{error:errorText(error)}); return false; }
  },
  back() { wx.navigateBack({fail:() => wx.reLaunch({url:'/pages/home/index' + (this.data.inspect ? '?inspect=1' : '')})}); },
  reopenCleared(event: WechatMiniprogram.CustomEvent<{id:number}>) {
    if (this.blocked || this.data.visualEmpty) return;
    navigateReopen(this, context.history, Number(event.detail.id), () => this.reload());
  },
  openHistory(event: WechatMiniprogram.CustomEvent<{id:number}>) {
    if (this.data.visualEmpty) return;
    const id = Number(event.detail?.id ?? event.currentTarget.dataset.id);
    try {
      if (!context.history.cleared().cards.some(card => card.id === id)) throw new Error('资产状态已变化，请刷新列表');
      wx.navigateTo({url:'/pages/sell-history/index?id=' + id + (this.data.inspect ? '&inspect=1' : ''),
        fail:error => this.setData({actionError:error.errMsg})});
    } catch(error) { this.reload(); this.setData({actionError:errorText(error)}); }
  }
});
