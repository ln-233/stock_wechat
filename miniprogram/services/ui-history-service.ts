import { AssetService } from './asset-service';
import { AppState } from '../models/state';
import { historyView, clearedView } from '../view-model/history';

export interface RollbackSelection { assetId:number; sellId:number; buyId:number; revision:number; }
export class UiHistoryService {
  constructor(private readonly assets: AssetService) {}
  read(id: number) { return historyView(this.assets.getState(),id); }
  cleared() { return clearedView(this.assets.getState()); }
  private ownedSell(state: AppState, assetId: number, sellId: number) {
    if (!state.stockOverviews.some(a => a.id === assetId && a.dr === 0 && a.archived === 0)) throw new Error('资产不存在或已隐藏，请刷新');
    const sell = state.sellRecords.find(r => r.id === sellId && r.dr === 0 && r.overviewId === assetId);
    if (!sell) throw new Error('卖出记录不存在、属于其他资产或已撤回，请刷新');
    if (!state.buyRecords.some(b => b.id === sell.buyRecordId && b.overviewId === assetId)) throw new Error('卖出/买入关系错误，请检查数据');
    return sell;
  }
  prepareRollback(assetId: number, sellId: number): RollbackSelection {
    const state = this.assets.getState(), sell = this.ownedSell(state,assetId,sellId);
    return {assetId,sellId,buyId:sell.buyRecordId,revision:state.metadata.revision};
  }
  rollback(selection: RollbackSelection) {
    const state = this.assets.getState();
    if (state.metadata.revision !== selection.revision) throw new Error('数据已变化，请刷新后重新选择撤回记录');
    const sell = this.ownedSell(state,selection.assetId,selection.sellId);
    if (sell.buyRecordId !== selection.buyId) throw new Error('卖出/买入关系已变化，请重新选择');
    this.assets.rollbackSell(sell.id);
  }
}
