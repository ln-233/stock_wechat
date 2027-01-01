import { AppState, emptyState } from '../models/state';
import { StorageAdapter } from './adapter';
import { SnapshotStorage, SNAPSHOT_KEY } from './snapshot';
import { MigrationProvenance, digest, validateExactState } from './snapshot-v2-codec';

export type RecordRead<T>={status:'VALID';value:T;raw:unknown}|{status:'MISSING'|'INVALID'|'UNAVAILABLE';raw:unknown;error?:string};
export const isMissing=(raw:unknown)=>raw===undefined||raw===null||raw==='';
export function readRecord<T>(adapter:StorageAdapter,key:string,decode:(raw:unknown)=>T):RecordRead<T> {
  let raw:unknown;try{raw=adapter.get(key);}catch(error){return {status:'UNAVAILABLE',raw:undefined,error:String(error)};}
  if(isMissing(raw))return {status:'MISSING',raw};
  try{rawDigest(raw);}catch(error){return {status:'UNAVAILABLE',raw:undefined,error:'原始记录无法稳定识别：'+String(error)};}
  try{return {status:'VALID',raw,value:decode(raw)};}catch(error){return {status:'INVALID',raw,error:String(error)};}
}
export function rawDigest(raw:unknown):string {return digest(isMissing(raw)?{missing:true}:{raw});}
function legacyDecode(raw:unknown):AppState {
  const cached:StorageAdapter={get:()=>raw,set:()=>{throw new Error('Legacy decoder 禁止写入');}};
  const state=new SnapshotStorage(cached).loadState();validateExactState(state);return state;
}
export function readLegacy(adapter:StorageAdapter) {
  return {current:readRecord(adapter,SNAPSHOT_KEY,legacyDecode),previous:readRecord(adapter,SNAPSHOT_KEY+'.backup',legacyDecode)};
}
export type LegacyInventory=ReturnType<typeof readLegacy>;
export function migrationSeed(legacy:LegacyInventory):{state:AppState;previous?:AppState;provenance?:MigrationProvenance} {
  if(legacy.current.status==='UNAVAILABLE'||legacy.previous.status==='UNAVAILABLE')throw new Error('Legacy 读取未完成');
  if(legacy.current.status==='MISSING'&&legacy.previous.status==='MISSING')return {state:emptyState()};
  if(legacy.current.status!=='VALID')throw new Error('Legacy current 无效，需要明确选择恢复版本');
  const state=legacy.current.value,previous=legacy.previous.status==='VALID'?legacy.previous.value:undefined;
  if(previous&&previous.metadata.revision>state.metadata.revision)throw new Error('Legacy previous revision 高于 current');
  return {state,previous,provenance:{sourceCurrentRawDigest:rawDigest(legacy.current.raw),sourcePreviousRawDigest:rawDigest(legacy.previous.raw),sourceStateChecksum:digest(state),sourceRevision:state.metadata.revision,seedGeneration:1}};
}
