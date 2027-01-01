import { AppState, cloneState } from '../models/state';
import { validateState } from '../models/validate';
import { AssetRepository } from '../repositories/asset-repository';
import { VerificationService, tableCounts, verificationSummary } from './verification-service';
import { assertImportReadback } from './import-readback';
import { FORMAL_STORAGE_NAMESPACE } from './storage-namespaces';
import { importDebug, importCounts } from './import-debug';

export interface CsvFileInfo { name: string; size?: number; source?: string }
interface Candidate { state: AppState; targetText: string; revision: number }
export class FormalCsvImportService {
  private candidate: Candidate | undefined;
  private committing = false;
  constructor(private readonly target: AssetRepository) {
    if (target.storage.key !== FORMAL_STORAGE_NAMESPACE) throw new Error('正式 CSV 导入目标 namespace 配置错误');
  }
  discard(): void { if (!this.committing) this.candidate = undefined; }
  preview(csv: string, file: CsvFileInfo) {
    if (this.committing) throw new Error('正在导入，请稍后');
    this.discard();
    importDebug('file', { source: file.source || 'chooseMessageFile', fileName: file.name, fileSize: file.size,
      targetNamespace: this.target.storage.key });
    const prepared = new VerificationService(this.target).prepareCsv(csv, file.name);
    importDebug('parse', { parseStatus: prepared.report.csvValidated ? 'success' : 'failure',
      validationStatus: prepared.state ? 'success' : 'failure' });
    if (!prepared.state || prepared.expectedRevision === undefined) {
      throw new Error('导入失败：' + prepared.report.rejectionReasons.join('；'));
    }
    const state = cloneState(prepared.state), before = this.target.loadState();
    validateState(state);
    if (before.metadata.revision !== prepared.expectedRevision) throw new Error('正式数据已变化，请重新选择 CSV 预览');
    this.candidate = { state, targetText: JSON.stringify(before), revision: before.metadata.revision };
    importDebug('beforeImport', importCounts(before)); importDebug('parsed', importCounts(state));
    const view = verificationSummary(state);
    return { names: state.stockOverviews.map(a => ({ id: a.id, name: a.stockName, hidden: a.dr === 1 || a.archived === 1 })),
      counts: tableCounts(state), targetAssetCount: before.stockOverviews.length,
      targetHasData: Object.values(tableCounts(before)).some(count => count > 0),
      visibleAssetCount: view.visibleAssetCount, holdingAssetCount: view.holdingAssetCount,
      warnings: prepared.report.warnings, source: file.name, targetNamespace: this.target.storage.key };
  }
  async commit(confirmed: boolean): Promise<void> {
    const candidate = this.candidate;
    if (!confirmed || !candidate) throw new Error('请先预览、校验并确认导入正式区');
    if (this.committing) throw new Error('正在导入，请勿重复确认');
    this.committing = true;
    let committed = false;
    try {
      if(this.target.storage.transact){
        // All import readback conditions run on the inactive slot BEFORE head publication.
        const receipt=this.target.transactionValidated(state=>{
          if(JSON.stringify(state)!==candidate.targetText)throw new Error('正式数据已变化，请重新选择 CSV 预览');
          const revision=state.metadata.revision;Object.assign(state,cloneState(candidate.state));state.metadata.revision=revision;
        },actual=>assertImportReadback(candidate.state,actual,candidate.revision+1)).receipt;
        if(!receipt)throw new Error('缺少正式发布 receipt');
        committed=true;importDebug('commit',{success:true,generation:receipt.token.generation});return;
      }
      importDebug('commit', { started: true, targetNamespace: this.target.storage.key });
      // The production adapter is synchronous. Await also preserves ordering if this boundary becomes asynchronous.
      await this.target.transaction(state => {
        if (JSON.stringify(state) !== candidate.targetText) throw new Error('正式数据已变化，请重新选择 CSV 预览');
        const revision = state.metadata.revision;
        Object.assign(state, cloneState(candidate.state)); state.metadata.revision = revision;
      });
      committed = true;
      importDebug('commit', { success: true });
      const actual = await this.target.loadState();
      importDebug('readback', { namespace: this.target.storage.key, ...importCounts(actual) });
      assertImportReadback(candidate.state, actual, candidate.revision + 1);
      importDebug('readback', { validationStatus: 'success' });
    } catch (error) {
      if(this.target.storage.transact)throw error;
      importDebug(committed ? 'readback' : 'commit', { success: false });
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error('导入失败：' + (committed ? '已提交，但正式区回读未通过，请检查后重新预览。' : '') + reason);
    } finally {
      this.committing = false; this.candidate = undefined;
    }
  }
}
