import { AppState } from '../models/state';
import { validateState } from '../models/validate';
import { StorageAdapter, WechatStorage } from '../storage/adapter';
import { SnapshotStorage, SNAPSHOT_KEY } from '../storage/snapshot';
import { tableCounts } from './verification-service';

export function backupSummary(state: AppState) {
  validateState(state);
  const names=new Map<string,number>();
  for(const row of state.stockOverviews)names.set(row.stockName,(names.get(row.stockName)||0)+1);
  return {counts:tableCounts(state),drRecordCount:[...state.stockOverviews,...state.buyRecords,...state.parameterRecords,...state.sellRecords].filter(row=>row.dr===1).length,
    archivedAssetCount:state.stockOverviews.filter(row=>row.archived===1).length,
    duplicateNameGroupCount:[...names.values()].filter(count=>count>1).length};
}
export type PreviousPreview = {status:'VALID';summary:ReturnType<typeof backupSummary>} | {status:'MISSING'|'INVALID'|'UNAVAILABLE'};
export function previousSnapshotPreview(adapter: StorageAdapter = new WechatStorage(),backend?:{previous():{slot:{payload:AppState}}|undefined;previousStatus?():PreviousPreview['status']}): PreviousPreview {
  if(backend){try{const status=backend.previousStatus?.();if(status&&status!=='VALID')return {status};const previous=backend.previous();return previous?{status:'VALID',summary:backupSummary(previous.slot.payload)}:{status:'MISSING'};}catch{return {status:'UNAVAILABLE'};}}
  const key=SNAPSHOT_KEY+'.backup';let raw:unknown;
  try {raw=adapter.get(key);}catch{return {status:'UNAVAILABLE'};}
  if(raw===undefined||raw===null||raw==='')return {status:'MISSING'};
  try {
    // Reuse frozen envelope/checksum/schema/relationship validation, with a cached,
    // read-only adapter. Never call recoverBackup or repair a missing/damaged key.
    const readonly:StorageAdapter={get:k=>k===key?raw:undefined,set:()=>{throw new Error('恢复点预览禁止写入');}};
    const state=new SnapshotStorage(readonly,key).loadState();
    return {status:'VALID',summary:backupSummary(state)};
  }catch{return {status:'INVALID'};}
}
