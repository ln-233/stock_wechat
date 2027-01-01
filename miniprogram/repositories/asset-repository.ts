import { AppState, cloneState } from '../models/state';
import { validateState } from '../models/validate';
import { StateStore, CandidateValidator, PublishReceipt } from '../storage/snapshot-state-store';
export class AssetRepository {
  constructor(readonly storage:StateStore){}
  loadState():AppState{return this.storage.loadState();}
  transaction<T>(change:(state:AppState)=>T):T {
    if(this.storage.transact)return this.storage.transact(change).result;
    const current=this.storage.loadState(), next=cloneState(current);
    const result=change(next);next.metadata.revision=current.metadata.revision+1;
    validateState(next);this.storage.saveState(next,current.metadata.revision);return result;
  }
  transactionValidated<T>(change:(state:AppState)=>T,verify:CandidateValidator):{result:T;receipt?:PublishReceipt} {
    if(this.storage.transact)return this.storage.transact(change,verify);
    const result=this.transaction(change);verify(this.loadState());return {result};
  }
  replaceState(imported:AppState):void {validateState(imported);this.transaction(state=>{const revision=state.metadata.revision;Object.assign(state,cloneState(imported));state.metadata.revision=revision;});}
}
