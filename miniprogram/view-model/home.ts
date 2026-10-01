import { AppState } from '../models/state';
import { assets } from '../domain/queries';
import * as display from '../formatters/display';

export interface AssetCard {
  id: number; name: string; status: 'holding' | 'watching'; statusText: string;
  recordCount: string; holdingQuantity: string; averageCost: string;
  harvestPrice: string; sowingPrice: string;
}
export interface HomeView {
  assetCount: number; holdingCount: number; watchingCount: number; clearedCount: number;
  cards: AssetCard[]; empty: boolean; currentEmpty: boolean;
  holdingQuantity: string; holdingCost: string; realizedProfit: string;
  buyCount: number; activeBuyCount: number; sellCount: number; activeSellCount: number;
}
export function homeView(state: AppState): HomeView {
  const summaries = assets(state);
  const current = summaries.filter(a => a.assetStatus === 'holding' || a.assetStatus === 'watching');
  return {
    assetCount: summaries.length,
    holdingCount: summaries.filter(a => a.assetStatus === 'holding').length,
    watchingCount: summaries.filter(a => a.assetStatus === 'watching').length,
    clearedCount: summaries.filter(a => a.assetStatus === 'cleared').length,
    cards: current.map(a => ({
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
