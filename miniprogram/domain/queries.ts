import { AppState, AssetSummary, BuyRecord, SellRecord, StockOverview } from '../models/state';
const compareText=(a:string,b:string)=>a<b?-1:a>b?1:0;
export function buyRecords(state: AppState, id: number): BuyRecord[] { return state.buyRecords.filter(b => b.overviewId === id && b.dr === 0).sort((a,b) => a.nextBuyPrice - b.nextBuyPrice || a.id - b.id); }
export function sellHistory(state: AppState, id: number): SellRecord[] { return state.sellRecords.filter(s => s.overviewId === id && s.dr === 0).sort((a,b) => compareText(b.sellDate,a.sellDate) || a.id - b.id); }
export function summarize(state: AppState, asset: StockOverview): AssetSummary {
  const buys = state.buyRecords.filter(b => b.overviewId === asset.id && b.dr === 0);
  const sells = state.sellRecords.filter(s => s.overviewId === asset.id && s.dr === 0);
  const holdingQuantity = buys.reduce((n,b) => n + b.residualQuantity, 0);
  const holdingCost = buys.reduce((n,b) => n + b.buyPrice * b.residualQuantity, 0);
  const status = asset.archived === 1 ? 'archived' : holdingQuantity > 0 ? 'holding' : sells.length > 0 ? 'cleared' : 'watching';
  return { id: asset.id, stockName: asset.stockName, archived: asset.archived, activeBuyCount: buys.length, recordCount: buys.length, holdingQuantity, holdingCost, averageCost: holdingQuantity === 0 ? 0 : holdingCost / holdingQuantity, lowestSellPrice: buys.length ? Math.min(...buys.map(b => b.sellPrice)) : null, lowestNextBuyPrice: buys.length ? Math.min(...buys.map(b => b.nextBuyPrice)) : null, sellCount: sells.length, totalSellQuantity: sells.reduce((n,s) => n+s.sellQuantity,0), realizedProfit: sells.reduce((n,s) => n+(s.sellPrice-s.buyPrice)*s.sellQuantity,0), latestSellDate: sells.length ? sells.map(s=>s.sellDate).sort().reverse()[0] : null, assetStatus: status, hasRecords: status === 'holding' };
}
export function assets(state: AppState): AssetSummary[] { return state.stockOverviews.filter(a=>a.dr===0 && a.archived===0).sort((a,b)=>a.id-b.id).map(a=>summarize(state,a)); }
export function clearedAssets(state: AppState): AssetSummary[] { return assets(state).filter(a=>a.sellCount>0 && a.holdingQuantity===0).sort((a,b)=>compareText(b.latestSellDate || '',a.latestSellDate || '') || a.id-b.id); }
