import { getUiContext } from '../../services/ui-context';
import { CsvExportService, CsvExportError, ExportArtifact } from '../../services/csv-export-service';
import { previousSnapshotPreview } from '../../services/data-safety-service';
import { createNativeExportFilePort } from '../../ui-adapter/export-file-port';
import { isShareFileCancel } from '../../ui-adapter/share-file-cancel';
import { snapshotUiState, SnapshotRecoveryService } from '../../services/snapshot-recovery-service';
import { chooseImportCsv } from '../../ui-adapter/import-file-picker';
import { initialFontData, syncFontPresentation } from '../../ui-adapter/font-presentation';
import { dataSafetyPresentation } from '../../ui-adapter/data-safety-presentation';

type ExportState='IDLE'|'GENERATING'|'FILE_GENERATED'|'SHARING'|'EXTERNAL_BACKUP_READY'|'SHARE_CANCELLED'|'SHARE_FAILED';
const ui=getUiContext();
const errorLabels={BUSY:'正在处理',UNSUPPORTED:'文件出口不可用',SOURCE:'正式数据读取失败',SERIALIZE:'CSV 生成失败',
  FILE_WRITE:'文件写入失败',FILE_READ:'文件回读失败',PARSE_BACK:'文件校验失败',FILE_CLEANUP:'本机导出文件清理失败',FILE_OUTLET:'文件转发失败'};
Page({
  data:{...initialFontData,...snapshotUiState(),recoveryStatus:"",canRestore:false,canRestoreLegacy:false,recoveryCandidates:[] as ReturnType<SnapshotRecoveryService["inspect"]>["candidates"],title:'备份与恢复',exportOnly:false,busy:false,error:'',sourceError:'',ready:false,
    summary:null as ReturnType<CsvExportService['preview']>|null,previous:{status:'MISSING'} as ReturnType<typeof previousSnapshotPreview>,
    recoveryUi:dataSafetyPresentation('', 'UNAVAILABLE'),previousExpanded:false,fileName:'',fileStatus:'',notice:'',externalReady:false,outletAvailable:false,
    exportState:'IDLE' as ExportState,lastShareOutcome:'' as ''|'EXTERNAL_BACKUP_READY'|'SHARE_CANCELLED'|'SHARE_FAILED',
    generatedSummary:null as ReturnType<CsvExportService['preview']>|null},
  recoveryView:undefined as ReturnType<SnapshotRecoveryService['inspect']>|undefined,
  exporter:undefined as CsvExportService|undefined,
  artifact:undefined as ExportArtifact|undefined,
  disposed:false,
  generatedAt:0,
  onLoad(options:{section?:string}={}) {
    this.disposed=false;syncFontPresentation(this);
    this.setData({exportOnly:options.section==='export',title:options.section==='export'?'导出 CSV':'备份与恢复'});
    try {const port=createNativeExportFilePort();this.exporter=new CsvExportService(()=>ui.repository.loadState(),port);this.setData({outletAvailable:port.available()});}
    catch{this.setData({error:'当前微信文件功能不可用，请更新微信后重试'});}
    this.reload();
  },
  onShow(){if(!this.disposed){syncFontPresentation(this);this.reload();}},
  onUnload(){this.disposed=true;this.artifact=undefined;ui.recovery?.discardExternal();},
  reload(){
    if(this.disposed)return;
    try {if(this.exporter)this.setData({summary:this.exporter.preview(),ready:true,sourceError:''});}
    catch{this.setData({summary:null,ready:false,sourceError:'正式数据暂时无法读取，请返回首页核对后重试。'});}
    const previous=previousSnapshotPreview(undefined,ui.snapshot);
    this.setData({previous});
    if(ui.recovery){this.recoveryView=ui.recovery.inspect();this.setData({...snapshotUiState(ui.snapshot),recoveryStatus:this.recoveryView.status,
      canRestore:!this.recoveryView.writeLocked&&!!this.recoveryView.previous,canRestoreLegacy:!!this.recoveryView.legacyPrevious,recoveryCandidates:this.recoveryView.candidates});}
    this.setData({recoveryUi:dataSafetyPresentation(this.recoveryView?.status || '',previous.status,
      this.recoveryView?.writeLocked,ui.snapshot?.gate.reason)});
  },
  async generate(){
    if(this.data.busy||!this.exporter||!this.data.ready)return;
    if(this.disposed)return;
    this.artifact=undefined;this.generatedAt=0;
    this.setData({busy:true,error:'',notice:'',externalReady:false,fileName:'',fileStatus:'',exportState:'GENERATING',lastShareOutcome:'',generatedSummary:null});
    try {
      const artifact=await this.exporter.generate();if(this.disposed)return;
      this.artifact=artifact;this.generatedAt=Date.now();
      this.setData({fileName:artifact.fileName,fileStatus:'文件已生成并校验',summary:artifact.summary,generatedSummary:artifact.summary,exportState:'FILE_GENERATED'});
    }catch(error){if(!this.disposed){this.setData({exportState:'IDLE'});this.showFileError(error);}}
    finally{if(!this.disposed)this.setData({busy:false});}
  },
  shareFile(){
    if(this.disposed||this.data.busy||!this.data.outletAvailable||!this.exporter||!this.artifact)return;
    const artifact=this.artifact;
    let release:(()=>void)|undefined,completed=false;
    const settle=(outcome:'EXTERNAL_BACKUP_READY'|'SHARE_CANCELLED'|'SHARE_FAILED',message='')=>{
      if(completed)return;completed=true;release?.();
      if(this.disposed)return;
      const shared=outcome==='EXTERNAL_BACKUP_READY',cancelled=outcome==='SHARE_CANCELLED';
      this.setData({busy:false,lastShareOutcome:outcome,exportState:cancelled?'FILE_GENERATED':outcome,externalReady:shared,
        fileStatus:shared?'外部备份已就绪':'文件已生成并校验',
        notice:shared?'CSV 已成功发送，请另存到微信之外长期保留。':'',
        error:outcome==='SHARE_FAILED'?'文件已生成，但发送失败：'+message:''});
    };
    try {
      release=this.exporter.reserveForSend(artifact);
      this.setData({busy:true,error:'',notice:'',externalReady:false,exportState:'SHARING',lastShareOutcome:''});
      // Direct native TAP invocation. All file preparation finished in Stage 1.
      wx.shareFileMessage({filePath:artifact.path,fileName:artifact.fileName,
        success:()=>settle('EXTERNAL_BACKUP_READY'),
        fail:error=>settle(isShareFileCancel(error)?'SHARE_CANCELLED':'SHARE_FAILED',error.errMsg)});
    }catch(error){settle('SHARE_FAILED',error instanceof Error?error.message:String(error));}
  },
  showFileError(error:unknown){
    const message=error instanceof CsvExportError?errorLabels[error.code]+'：'+error.message:'文件操作失败，请重试';
    this.setData({error:message});
  },
  previewPrevious(){if(this.data.previous.status==='VALID')this.setData({previousExpanded:!this.data.previousExpanded});},
  reconcileSnapshot(){
    if(this.data.busy||!ui.recovery)return;
    try{if(ui.snapshot?.state?.status==='MIGRATION_REQUIRED')ui.snapshot.start();ui.recovery.reconcile();this.reload();}
    catch(error){this.setData({error:error instanceof Error?error.message:String(error)});}
  },
  restorePrevious(){
    if(this.data.busy||!ui.recovery||!this.recoveryView?.previous||this.recoveryView.writeLocked)return;
    const expected=this.recoveryView.active?.token;if(!expected)return;
    wx.showModal({title:'恢复上一版本',content:'当前数据将被上一版本替换。建议先导出 CSV 备份当前数据。恢复成功后可立即反向恢复；若恢复失败，旧恢复点可能不再可用。',confirmText:'确认恢复',
      success:result=>{if(!result.confirm||this.disposed||this.data.busy)return;this.setData({busy:true,error:''});
        try{ui.recovery!.restore(expected,true);this.setData({notice:'上一版本已验证并发布。'});}
        catch(error){this.setData({error:error instanceof Error?error.message:String(error)});}
        finally{this.setData({busy:false});this.reload();}}});
  },
  selectRecovery(){
    if(this.data.busy||!ui.recovery||!this.recoveryView?.writeLocked)return;
    const preview=this.recoveryView,candidates=preview.candidates;
    if(!candidates.length)return;
    wx.showActionSheet({itemList:candidates.map(c=>'槽 '+c.name+' · 版本 '+c.generation+' · '+c.summary.counts.stock_overview+' 个资产'),
      success:choice=>{const selected=candidates[choice.tapIndex];if(!selected)return;
        wx.showModal({title:'确认恢复所选版本',content:'该合法内容不一定是最后发布的版本。确认后将其作为新版本发布，保留受保护的合法槽。',confirmText:'确认恢复',
          success:result=>{if(!result.confirm||this.disposed||this.data.busy)return;this.setData({busy:true,error:''});
            try{ui.recovery!.select(selected.name,preview.identity,true);this.setData({notice:'所选版本已验证并发布。'});}
            catch(error){this.setData({error:error instanceof Error?error.message:String(error)});}
            finally{this.setData({busy:false});this.reload();}}});}});
  },
  restoreLegacyPrevious(){
    if(this.data.busy||!ui.recovery||!this.recoveryView?.legacyPrevious)return;
    const preview=this.recoveryView;
    wx.showModal({title:'恢复旧版上一版本',content:'旧版 current 不可用；将已验证的旧版 previous 内容发布为新的 V2 正式版本。两个旧 key 保持原文。',confirmText:'确认恢复',
      success:result=>{if(!result.confirm||this.disposed||this.data.busy)return;this.setData({busy:true,error:''});
        try{ui.recovery!.restoreLegacyPrevious(preview.identity,true);}
        catch(error){this.setData({error:error instanceof Error?error.message:String(error)});}
        finally{this.setData({busy:false});this.reload();}}});
  },
  async chooseRecoveryCsv(){
    if(this.data.busy||!ui.recovery||!this.recoveryView?.writeLocked)return;
    this.setData({busy:true,error:''});let pending=false;
    const finish=()=>{ui.recovery?.discardExternal();if(!this.disposed){this.setData({busy:false});this.reload();}};
    try{
      const file=await chooseImportCsv();if(!file||this.disposed)return;
      const preview=ui.recovery.previewExternal(file.text),counts=preview.summary.counts;
      pending=true;
      wx.showModal({title:'从外部 CSV 恢复',confirmText:'确认恢复',
        content:'文件：'+file.name+'。资产 '+counts.stock_overview+'，买入 '+counts.buy_record+'，卖出 '+counts.sell_record+'，参数 '+counts.parameter_record+'。'+
          (preview.warnings.length?'警告：'+preview.warnings.join('；')+'。':'')+'确认后将整体恢复为新的正式版本，不追加或合并。缺失全部历史证据时无法证明历史最大版本号。',
        success:result=>{if(this.disposed){finish();return;}try{if(result.confirm){ui.recovery!.commitExternal(true);this.setData({notice:'外部 CSV 已校验并发布为新的正式版本。'});}}
          catch(error){this.setData({error:error instanceof Error?error.message:String(error)});}finally{finish();}},
        fail:error=>{if(!this.disposed&&!/cancel/i.test(error.errMsg))this.setData({error:error.errMsg});finish();}});
    }catch(error){if(!this.disposed)this.setData({error:error instanceof Error?error.message:String(error)});}
    finally{if(!pending)finish();}
  },
  back(){if(!this.data.busy)wx.navigateBack({fail:()=>wx.reLaunch({url:'/pages/home/index'})});}
});
