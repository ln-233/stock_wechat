import { AppState } from '../models/state';
import { assets } from '../domain/queries';
import * as display from '../formatters/display';
import { clearedView } from './history';

export type HomeFilter = 'CURRENT' | 'HOLDING' | 'WATCHING' | 'CLEARED';

export interface AssetCard {
  id: number; name: string; status: 'holding' | 'watching'; statusText: string;
  recordCount: string; holdingQuantity: string; averageCost: string;
  harvestPrice: string; sowingPrice: string;
}
export interface HomeView {
  currentCount: number; filter: HomeFilter; filteredEmpty: boolean; emptyTitle: string;
  clearedCards: ReturnType<typeof clearedView>['cards'];
  assetCount: number; holdingCount: number; watchingCount: number; clearedCount: number;
  cards: AssetCard[]; empty: boolean; currentEmpty: boolean;
  holdingQuantity: string; holdingCost: string; realizedProfit: string;
  buyCount: number; activeBuyCount: number; sellCount: number; activeSellCount: number;
}
export function homeView(state: AppState, filter: HomeFilter = 'CURRENT'): HomeView {
  const summaries = assets(state);
  const current = summaries.filter(a => a.assetStatus === 'holding' || a.assetStatus === 'watching');
  const cleared = clearedView(state).cards;
  const selected = current.filter(a => filter === 'CURRENT' ||
    (filter === 'HOLDING' && a.assetStatus === 'holding') || (filter === 'WATCHING' && a.assetStatus === 'watching'));
  const filteredEmpty = filter === 'CLEARED' ? cleared.length === 0 : selected.length === 0;
  return {
    filter, currentCount: current.length, filteredEmpty,
    clearedCards: filter === 'CLEARED' ? cleared : [],
    emptyTitle: filter === 'HOLDING' ? '暂无持仓资产' : filter === 'WATCHING' ? '暂无关注资产' :
      filter === 'CLEARED' ? '暂无已清仓资产' : summaries.length ? '暂无当前资产' : '暂无资产',
    assetCount: summaries.length,
    holdingCount: summaries.filter(a => a.assetStatus === 'holding').length,
    watchingCount: summaries.filter(a => a.assetStatus === 'watching').length,
    clearedCount: cleared.length,
    cards: selected.map(a => ({
      id: a.id, name: a.stockName, status: a.assetStatus as 'holding' | 'watching',
      statusText: a.assetStatus === 'holding' ? '持仓中' : '关注中',
      recordCount: display.quantity(a.recordCount), holdingQuantity: display.quantity(a.holdingQuantity),
      averageCost: display.homePrice(a.averageCost), harvestPrice: display.homePrice(a.lowestSellPrice),
      sowingPrice: display.homePrice(a.lowestNextBuyPrice)
    })),
    empty: summaries.length === 0, currentEmpty: summaries.length > 0 && current.length === 0,
    holdingQuantity: display.quantity(summaries.reduce((sum, a) => sum + a.holdingQuantity, 0)),
    holdingCost: display.money(summaries.reduce((sum, a) => sum + a.holdingCost, 0)),
    realizedProfit: display.profit(summaries.reduce((sum, a) => sum + a.realizedProfit, 0)),
    buyCount: state.buyRecords.length, activeBuyCount: state.buyRecords.filter(r => r.dr === 0).length,
    sellCount: state.sellRecords.length, activeSellCount: state.sellRecords.filter(r => r.dr === 0).length
  };
}
