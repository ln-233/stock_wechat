import { emptyState } from '../models/state';
import * as op from './operations';
import { assets, clearedAssets } from './queries';
export interface RegressionResult {name:string;passed:boolean;detail:string}
export function runBusinessRegression():RegressionResult[]{
 const now=new Date(2026,9,1,12),results:RegressionResult[]=[];
 const check=(name:string,body:()=>void)=>{try{body();results.push({name,passed:true,detail:'PASS'});}catch(error){results.push({name,passed:false,detail:String(error)});}};
 const equal=(actual:number,expected:number)=>{if(Math.abs(actual-expected)>1e-10)throw new Error(`${actual} != ${expected}`);};
 const state=emptyState(),a=op.createAsset(state,'资产A',now);
 check('新资产默认参数',()=>{equal(state.parameterRecords[0].annualPercentageRate,.15);equal(state.parameterRecords[0].dropStep,.97);});
 const b=op.addBuy(state,a,'2026.09.01',100,100,now);
 check('买入与收割播种价',()=>{equal(state.buyRecords[0].sellPrice,101.25);equal(state.buyRecords[0].nextBuyPrice,98.2125);});
 const sell=op.sell(state,b,'2026.10.01',110,40,now);
 check('部分卖出与收益',()=>{equal(assets(state)[0].holdingQuantity,60);equal(assets(state)[0].realizedProfit,400);});
 op.applyDividend(state,a,1,now);
 check('分红保持历史成本',()=>{equal(state.buyRecords[0].buyPrice,99.9);equal(assets(state)[0].realizedProfit,400);});
 op.updateParameters(state,a,12,5,now);
 check('参数重算',()=>{equal(state.buyRecords[0].sellPrice,100.899);equal(state.buyRecords[0].nextBuyPrice,95.85405);});
 const full=op.sell(state,b,'2026.10.01',120,60,now);
 check('全部卖出及清仓',()=>{equal(state.buyRecords[0].dr,1);equal(clearedAssets(state).length,1);});
 op.rollbackSell(state,full,now);op.rollbackSell(state,sell,now);
 check('撤回恢复与软删除',()=>{equal(state.buyRecords[0].residualQuantity,100);equal(state.sellRecords[0].dr,1);equal(state.sellRecords[1].dr,1);equal(assets(state)[0].realizedProfit,0);equal(clearedAssets(state).length,0);});
 return results;
}
