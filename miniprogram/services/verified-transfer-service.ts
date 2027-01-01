import { AppState, cloneState } from '../models/state';
import { validateState } from '../models/validate';
import { AssetRepository } from '../repositories/asset-repository';
import { homeView } from '../view-model/home';
import { tableCounts } from './verification-service';
import { assertImportReadback } from './import-readback';
import { importDebug, importCounts } from './import-debug';

export class StaleTransferPreviewError extends Error {}

interface Candidate { state: AppState; sourceText: string; targetText: string }
export class VerifiedTransferService {
  private candidate: Candidate | undefined;
  constructor(private readonly source: AssetRepository, private readonly target: AssetRepository) {}
  discard(): void { this.candidate = undefined; }
  preview() {
    this.discard();
    const state = this.source.loadState();
    validateState(state);
    if (!state.stockOverviews.length) throw new Error('验证区没有资产，请先在验证页导入真实 Flutter CSV');
    const target = this.target.loadState();
    validateState(target);
    this.candidate = { state: cloneState(state), sourceText: JSON.stringify(state), targetText: JSON.stringify(target) };
    const view = homeView(state);
    return {
      names: state.stockOverviews.map(a => ({ id: a.id, name: a.stockName, hidden: a.dr === 1 || a.archived === 1 })),
      counts: tableCounts(state), targetAssetCount: target.stockOverviews.length,
      targetHasData: target.stockOverviews.length + target.buyRecords.length + target.sellRecords.length + target.parameterRecords.length > 0,
      visibleAssetCount: view.assetCount, holdingQuantity: view.holdingQuantity,
      holdingCost: view.holdingCost, realizedProfit: view.realizedProfit
    };
  }
  commit(confirmed: boolean): void {
    const candidate = this.candidate;
    if (!confirmed || !candidate) throw new Error('请先预览、校验并确认导入');
    if (JSON.stringify(this.source.loadState()) !== candidate.sourceText) {
      this.discard(); throw new StaleTransferPreviewError('验证数据已变化，请重新预览');
    }
    const revision = JSON.parse(candidate.targetText).metadata.revision as number;
    importDebug('transfer commit', { started: true, targetNamespace: this.target.storage.key });
    if(this.target.storage.transact){
      try{this.target.transactionValidated(state=>{
        if(JSON.stringify(state)!==candidate.targetText)throw new StaleTransferPreviewError('正式数据已变化，请重新预览');
        const currentRevision=state.metadata.revision;Object.assign(state,cloneState(candidate.state));state.metadata.revision=currentRevision;
      },actual=>assertImportReadback(candidate.state,actual,revision+1));}
      finally{this.discard();}
      return;
    }
    this.target.transaction(state => {
      if (JSON.stringify(state) !== candidate.targetText) {
        this.discard(); throw new StaleTransferPreviewError('正式数据已变化，请重新预览');
      }
      const revision = state.metadata.revision;
      Object.assign(state, cloneState(candidate.state));
      state.metadata.revision = revision;
    });
    try {
      const actual = this.target.loadState();
      importDebug('transfer readback', { namespace: this.target.storage.key, ...importCounts(actual) });
      assertImportReadback(candidate.state, actual, revision + 1);
    } catch (error) {
      throw new Error('导入失败：正式区已提交，但回读验证未通过。' + String(error));
    } finally { this.discard(); }
  }
}

