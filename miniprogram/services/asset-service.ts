import { AssetRepository } from '../repositories/asset-repository';
import * as op from '../domain/operations';
import * as query from '../domain/queries';
export class AssetService {
  constructor(readonly repository:AssetRepository,private readonly clock:()=>Date=()=>new Date()){}
  getState(){return this.repository.loadState();}
  getAssets(){return query.assets(this.getState());}
  getAssetById(id:number){return this.getState().stockOverviews.find(a=>a.id===id);}
  getBuyRecords(id:number){return query.buyRecords(this.getState(),id);}
  getSellHistory(id:number){return query.sellHistory(this.getState(),id);}
  getClearedAssets(){return query.clearedAssets(this.getState());}
  createAsset(name:string){return this.repository.transaction(s=>op.createAsset(s,name,this.clock()));}
  renameAsset(id:number,name:string){this.repository.transaction(s=>op.renameAsset(s,id,name,this.clock()));}
  deleteAsset(id:number){this.repository.transaction(s=>op.deleteAsset(s,id,this.clock()));}
  deleteBuy(id:number){this.repository.transaction(s=>op.deleteBuy(s,id,this.clock()));}
  addBuy(id:number,date:string,price:number,qty:number){return this.repository.transaction(s=>op.addBuy(s,id,date,price,qty,this.clock()));}
  sell(id:number,date:string,price:number,qty:number){return this.repository.transaction(s=>op.sell(s,id,date,price,qty,this.clock()));}
  rollbackSell(id:number){this.repository.transaction(s=>op.rollbackSell(s,id,this.clock()));}
  updateParameters(id:number,annualPercent:number,dropPercent:number){this.repository.transaction(s=>op.updateParameters(s,id,annualPercent,dropPercent,this.clock()));}
  applyDividend(id:number,perTen:number){this.repository.transaction(s=>op.applyDividend(s,id,perTen,this.clock()));}
  openAsset(id:number){this.repository.transaction(s=>op.recalculate(s,id,this.clock(),true));}
}
