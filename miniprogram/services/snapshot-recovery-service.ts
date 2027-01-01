import { SnapshotV2Store } from '../storage/snapshot-v2-store';
import { SlotName, token } from '../storage/snapshot-v2-codec';
import { PublishToken } from '../storage/snapshot-state-store';
import { backupSummary } from './data-safety-service';
import { AppState, cloneState } from '../models/state';
import { importFlutterCsv } from '../utils/flutter-csv';
import { validateExactState } from '../storage/snapshot-v2-codec';

export class SnapshotRecoveryService {
  private external: {state:AppState;identity:string}|undefined;
  constructor(readonly store:SnapshotV2Store){}
  inspect(){const preview=this.store.recoveryPreview(),r=preview.reconciliation;
    return {status:r.status,writeLocked:this.store.writeLocked,reason:r.reason,identity:r.identity,
      active:r.active?{token:token(r.active.slot),summary:backupSummary(r.active.slot.payload)}:undefined,
      previous:preview.previous?{token:token(preview.previous.slot),summary:backupSummary(preview.previous.slot.payload)}:undefined,
      legacyPrevious:!r.writable&&!r.candidates.length&&preview.inventory.legacy.current.status!=='VALID'&&preview.inventory.legacy.previous.status==='VALID'?{summary:backupSummary(preview.inventory.legacy.previous.value)}:undefined,
      candidates:r.candidates.map(c=>({name:c.name,generation:c.slot.generation,revision:c.slot.payload.metadata.revision,summary:backupSummary(c.slot.payload)}))};}
  reconcile(){return this.store.reconcile();}
  restore(expected:PublishToken,confirmed:boolean){if(!confirmed)return undefined;return this.store.restorePrevious(expected);}
  select(name:SlotName,identity:string,confirmed:boolean){if(!confirmed)return undefined;return this.store.recoverSelected(name,identity);}
  restoreLegacyPrevious(identity:string,confirmed:boolean){if(!confirmed)return undefined;return this.store.recoverLegacyPrevious(identity);}
  discardExternal():void {this.external=undefined;}
  previewExternal(csv:string){
    this.discardExternal();const parsed=importFlutterCsv(csv);
    validateExactState(parsed.state);const i=this.store.recoveryPreview().reconciliation;
    if(i.writable||i.status==='WRITE_LOCKED')throw new Error('请先完整核对存储；正常数据使用首页正式导入');
    this.external={state:cloneState(parsed.state),identity:i.identity};
    return {summary:backupSummary(parsed.state),warnings:parsed.warnings,identity:i.identity};
  }
  commitExternal(confirmed:boolean){
    const candidate=this.external;this.discardExternal();if(!confirmed)return undefined;
    if(!candidate)throw new Error('请先校验外部 CSV');return this.store.recoverExternal(candidate.state,candidate.identity);
  }
}
export function snapshotUiState(store?:SnapshotV2Store){
  return {snapshotLocked:!!store?.writeLocked,snapshotMessage:store?.writeLocked?'当前处于只读模式，数据状态需要核对。'+(store.state?.reason||''):''};
}
