import { AppState, BuyRecord, TableKey } from '../models/state';
import { calculatePrices } from './prices';
import { buyRecords } from './queries';
import { localIso, validateInputDate } from '../utils/date';
const id = (s: AppState, table: TableKey) => s.metadata.nextIds[table]++;
const stamp = (now: Date) => ({dr: 0 as const, createdAt: localIso(now), updatedAt: localIso(now)});
function asset(s: AppState, overviewId: number) { const a=s.stockOverviews.find(r=>r.id===overviewId); if (!a) throw new Error('资产不存在'); return a; }
function touch(s: AppState, overviewId: number, now: Date) { asset(s,overviewId).updatedAt=localIso(now); }
function positive(value: number) { if (!Number.isFinite(value) || value<=0) throw new Error('价格必须大于零'); }
function quantity(value: number) { if (!Number.isSafeInteger(value) || value<1) throw new Error('数量必须是正整数'); }
function parameters(s: AppState, overviewId: number) { const p=s.parameterRecords.filter(p=>p.overviewId===overviewId && p.dr===0).sort((a,b)=>a.id-b.id)[0]; return p || {annualPercentageRate:0.15,dropStep:0.97}; }
export function createAsset(s: AppState, name: string, now: Date): number {
  // add_stock.dart trims the input and rejects empty text; no uniqueness constraint.
  name=name.trim(); if (!name) throw new Error('资产名称不能为空');
  const overviewId=id(s,'stockOverviews'); s.stockOverviews.push({id:overviewId,stockName:name,archived:0,...stamp(now)});
  s.parameterRecords.push({id:id(s,'parameterRecords'),overviewId,annualPercentageRate:0.15,dropStep:0.97,...stamp(now)}); return overviewId;
}
export function renameAsset(s: AppState, overviewId: number, name: string, now: Date): void { name=name.trim(); if(!name)throw new Error('资产名称不能为空'); const a=asset(s,overviewId); a.stockName=name; touch(s,overviewId,now); }
export function deleteAsset(s: AppState, overviewId: number, now: Date): void {
  const a=asset(s,overviewId); a.dr=1; a.updatedAt=localIso(now);
  for(const r of [...s.buyRecords,...s.parameterRecords]) if(r.overviewId===overviewId){r.dr=1;r.updatedAt=localIso(now);}
  // Existing Flutter intentionally retains sell_record.dr.
}
export function addBuy(s: AppState, overviewId: number, date: string, price: number, qty: number, now: Date): number {
  const a=asset(s,overviewId); if(a.dr!==0)throw new Error('资产已删除'); positive(price);quantity(qty);validateInputDate(date,now);
  const p=parameters(s,overviewId), prices=calculatePrices(price,date,p.annualPercentageRate,p.dropStep,now);
  const buyId=id(s,'buyRecords'); s.buyRecords.push({id:buyId,overviewId,buyDate:date,buyPrice:price,sellPrice:prices[0],residualQuantity:qty,nextBuyPrice:prices[1],...stamp(now)}); touch(s,overviewId,now); return buyId;
}
function buy(s: AppState, buyId: number): BuyRecord {const r=s.buyRecords.find(r=>r.id===buyId);if(!r)throw new Error('买入记录不存在');return r;}
export function deleteBuy(s: AppState,buyId:number,now:Date):void {const b=buy(s,buyId);b.dr=1;b.updatedAt=localIso(now);touch(s,b.overviewId,now);}
export function sell(s: AppState, buyId: number, date: string, price: number, qty: number, now: Date): number {
  const b=buy(s,buyId);positive(price);quantity(qty);validateInputDate(date,now);
  if(b.dr!==0 || qty>b.residualQuantity)throw new Error('卖出数量超出有效持仓');
  const sellId=id(s,'sellRecords');s.sellRecords.push({id:sellId,overviewId:b.overviewId,buyRecordId:b.id,sellDate:date,buyPrice:b.buyPrice,sellPrice:price,sellQuantity:qty,...stamp(now)});
  b.residualQuantity-=qty;if(b.residualQuantity===0)b.dr=1;b.updatedAt=localIso(now);touch(s,b.overviewId,now);return sellId;
}
export function rollbackSell(s: AppState,sellId:number,now:Date):void {
  const r=s.sellRecords.find(r=>r.id===sellId);if(!r || r.dr!==0)throw new Error('卖出记录不存在或已撤回');
  const b=buy(s,r.buyRecordId);
  if(b.dr===1){b.dr=0;b.residualQuantity=r.sellQuantity;}else{b.residualQuantity+=r.sellQuantity;}
  b.updatedAt=localIso(now);r.dr=1;r.updatedAt=localIso(now);touch(s,b.overviewId,now);
  // Do not recompute stored prices or restore historical unit cost on rollback.
}
export function recalculate(s: AppState,overviewId:number,now:Date,onlyChanged=false, override?:{annualPercentageRate:number;dropStep:number}):void {
  const p=override || parameters(s,overviewId);
  for(const b of buyRecords(s,overviewId)){
    const [sellPrice,nextBuyPrice]=calculatePrices(b.buyPrice,b.buyDate,p.annualPercentageRate,p.dropStep,now);
    if(!onlyChanged || Math.abs(b.sellPrice-sellPrice)>0.000001 || Math.abs(b.nextBuyPrice-nextBuyPrice)>0.000001){b.sellPrice=sellPrice;b.nextBuyPrice=nextBuyPrice;b.updatedAt=localIso(now);touch(s,overviewId,now);}
  }
}
export function updateParameters(s:AppState,overviewId:number,annualPercent:number,dropPercent:number,now:Date):void {
  asset(s,overviewId);
  for(const p of [annualPercent,dropPercent])if(!Number.isFinite(p)||p<=0||p>100)throw new Error('参数百分比必须在 (0,100]');
  for(const p of s.parameterRecords)if(p.overviewId===overviewId){p.annualPercentageRate=annualPercent/100;p.dropStep=1-dropPercent/100;p.updatedAt=localIso(now);}
  touch(s,overviewId,now);recalculate(s,overviewId,now,false,{annualPercentageRate:annualPercent/100,dropStep:1-dropPercent/100});
}
export function applyDividend(s:AppState,overviewId:number,perTen:number,now:Date):void {
  asset(s,overviewId);if(!Number.isFinite(perTen)||perTen<0)throw new Error('分红金额不能为负数');
  for(const b of buyRecords(s,overviewId))b.buyPrice-=perTen/10;
  // Selected dividend date has no effect in Flutter; original buyDate is retained.
  recalculate(s,overviewId,now);
}
