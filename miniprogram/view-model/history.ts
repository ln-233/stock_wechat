import { AppState } from '../models/state';
import { sellHistory, summarize, clearedAssets } from '../domain/queries';
import { price, quantity } from '../formatters/display';

function visibleAsset(state: AppState, id: number) {
  const asset = state.stockOverviews.find(a => a.id === id && a.dr === 0 && a.archived === 0);
  if (!asset) throw new Error('资产不存在或已隐藏，请刷新');
  return asset;
}
// Flutter history/cleared formatting includes a plus sign for zero.
function historyProfit(value: number) { return (value >= 0 ? '+' : '') + value.toFixed(3); }
export function historyView(state: AppState, id: number) {
  const asset = visibleAsset(state,id);
  const records = sellHistory(state,id).map(record => {
    // Obtain a single-record result from the frozen authoritative query.
    // This projection never changes state or introduces a second profit formula.
    const profit = summarize({...state,sellRecords:[record]},asset).realizedProfit;
    const parts = record.sellDate.split('.');
    return { id:record.id, year:parts.length === 3 ? parts[0] : '--',
      day:parts.length === 3 ? parts.slice(1).join('.') : record.sellDate, date:record.sellDate,
      buyPrice:price(record.buyPrice), sellPrice:price(record.sellPrice), quantity:quantity(record.sellQuantity),
      profit:historyProfit(profit), profitClass:profit >= 0 ? 'positive' : 'negative' };
  });
  return {id,name:asset.stockName,count:records.length,empty:records.length === 0,records};
}
export function clearedView(state: AppState) {
  const cards = clearedAssets(state).map(asset => ({id:asset.id,name:asset.stockName,
    sellCount:quantity(asset.sellCount), soldQuantity:quantity(asset.totalSellQuantity),
    profit:historyProfit(asset.realizedProfit), profitClass:asset.realizedProfit >= 0 ? 'positive' : 'negative',
    latestSellDate:asset.latestSellDate || '--'}));
  return {empty:cards.length === 0,cards};
}
