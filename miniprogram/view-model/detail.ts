import { AppState } from '../models/state';
import { buyRecords } from '../domain/queries';
import { price, quantity, percent } from '../formatters/display';

export function detailView(state: AppState, id: number) {
  const asset = state.stockOverviews.find(a => a.id === id && a.dr === 0 && a.archived === 0);
  if (!asset) throw new Error('资产不存在或已隐藏');
  const parameter = state.parameterRecords.filter(p => p.overviewId === id && p.dr === 0).sort((a,b) => a.id-b.id)[0];
  const annual = parameter ? parameter.annualPercentageRate : .15;
  const drop = parameter ? parameter.dropStep : .97;
  const records = buyRecords(state, id).map(b => {
    const parts = b.buyDate.split(/[.-]/);
    return { id: b.id, year: parts[0], day: parts.slice(1).join('.'), date: b.buyDate,
      buyPrice: price(b.buyPrice), quantity: quantity(b.residualQuantity),
      sowingPrice: price(b.nextBuyPrice), harvestPrice: price(b.sellPrice) };
  });
  return { id, name: asset.stockName, annual: percent(annual), drop: percent(1-drop),
    annualInput: (annual*100).toFixed(1), dropInput: ((1-drop)*100).toFixed(1),
    count: records.length, empty: records.length === 0, records };
}
