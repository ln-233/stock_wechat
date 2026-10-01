import { AppState, cloneState } from '../models/state';
import { validateState } from '../models/validate';
import { SnapshotStorage } from '../storage/snapshot';
export class AssetRepository {
  constructor(readonly storage:SnapshotStorage){}
  loadState():AppState{return this.storage.loadState();}
  transaction<T>(change:(state:AppState)=>T):T {
    const current=this.storage.loadState(), next=cloneState(current);
    const result=change(next);next.metadata.revision=current.metadata.revision+1;
    validateState(next);this.storage.saveState(next,current.metadata.revision);return result;
  }
  replaceState(imported:AppState):void {validateState(imported);this.transaction(state=>{const revision=state.metadata.revision;Object.assign(state,cloneState(imported));state.metadata.revision=revision;});}
}
