import { StorageAdapter } from './adapter';
import { SlotEnvelope, SlotName, SnapshotPointer, V2_KEYS, decodeSlot, decodePointer, digest, matches } from './snapshot-v2-codec';
import { RecordRead, readRecord, readLegacy, rawDigest } from './snapshot-v2-migration';

export type RecoveryStatus='VALID_ACTIVE'|'LEGACY_MODE'|'MIGRATION_REQUIRED'|'MANIFEST_CORRUPTED'|'ACTIVE_CORRUPTED'|'RECOVERY_REQUIRED'|'NO_VALID_STATE'|'WRITE_LOCKED'|'MIGRATION_CONFLICT'|'CONFLICT';
export interface SnapshotInventory {
  head:RecordRead<SnapshotPointer>;anchor:RecordRead<SnapshotPointer>;
  slots:Record<SlotName,RecordRead<SlotEnvelope>>;legacy:ReturnType<typeof readLegacy>;
}
export function inspectSnapshots(adapter:StorageAdapter):SnapshotInventory {
  return {head:readRecord(adapter,V2_KEYS.head,decodePointer),anchor:readRecord(adapter,V2_KEYS.anchor,decodePointer),
    slots:{A:readRecord(adapter,V2_KEYS.A,decodeSlot),B:readRecord(adapter,V2_KEYS.B,decodeSlot)},legacy:readLegacy(adapter)};
}
export function inventoryIdentity(i:SnapshotInventory):string {
  return digest([i.head,i.anchor,i.slots.A,i.slots.B,i.legacy.current,i.legacy.previous].map(r=>({status:r.status,raw:rawDigest(r.raw)})));
}
export function referenced(i:SnapshotInventory,p:SnapshotPointer):{name:SlotName;slot:SlotEnvelope}|undefined {
  const record=i.slots[p.activeSlot];return record.status==='VALID'&&matches(p,record.value)?{name:p.activeSlot,slot:record.value}:undefined;
}
export interface Reconciliation {
  status:RecoveryStatus;writable:boolean;reason:string;identity:string;
  active?:{name:SlotName;slot:SlotEnvelope;pointer:SnapshotPointer};
  fallback?:{name:SlotName;slot:SlotEnvelope};
  candidates:{name:SlotName;slot:SlotEnvelope}[];highWaterGeneration:number;highWaterRevision:number;
}
export function reconcileInventory(i:SnapshotInventory):Reconciliation {
  const candidates=(['A','B'] as SlotName[]).flatMap(name=>{const r=i.slots[name];return r.status==='VALID'?[{name,slot:r.value}]:[];});
  let highWaterGeneration=0,highWaterRevision=0;
  for(const r of [i.head,i.anchor])if(r.status==='VALID'){highWaterGeneration=Math.max(highWaterGeneration,r.value.highWaterGeneration);highWaterRevision=Math.max(highWaterRevision,r.value.highWaterRevision);}
  const result:Reconciliation={status:'RECOVERY_REQUIRED',writable:false,reason:'发布证据不足，请明确选择合法版本后恢复。',identity:inventoryIdentity(i),candidates,highWaterGeneration,highWaterRevision};
  const all=[i.head,i.anchor,i.slots.A,i.slots.B,i.legacy.current,i.legacy.previous];
  if(all.some(r=>r.status==='UNAVAILABLE'))return {...result,status:'WRITE_LOCKED',reason:'本地数据暂时无法完整读取，请稍后重新核对。'};
  const head=i.head.status==='VALID'?i.head.value:undefined;
  const anchor=i.anchor.status==='VALID'?i.anchor.value:undefined;
  const current=head&&head.referenceKind==='PUBLISHED'?referenced(i,head):undefined;
  if([i.head,i.anchor,i.slots.A,i.slots.B].some(r=>r.status==='INVALID'&&/不支持|未支持/.test(r.error||''))){
    for(const c of candidates){result.highWaterGeneration=Math.max(result.highWaterGeneration,c.slot.generation);result.highWaterRevision=Math.max(result.highWaterRevision,c.slot.payload.metadata.revision);}
    return {...result,status:'RECOVERY_REQUIRED',fallback:current,reason:'发现未支持的存储版本或字段，保留原文并保持只读；需要明确恢复决策。'};
  }
  if(current&&head){
    if(head.generation<head.highWaterGeneration||head.stateRevision<head.highWaterRevision)return {...result,status:'CONFLICT',reason:'正式 Manifest 低于自身可信高水位。'};
    if(anchor?.referenceKind==='PUBLISHED'&&(head.generation<anchor.highWaterGeneration||head.stateRevision<anchor.highWaterRevision))return {...result,status:'CONFLICT',reason:'Manifest 落后于已校验高水位，保持只读。'};
    if(candidates.some(c=>c.name!==current.name&&c.slot.generation===current.slot.generation&&c.slot.recordChecksum!==current.slot.recordChecksum))return {...result,status:'CONFLICT',reason:'相同 generation 存在不同内容。'};
    // A lower sibling must match parent when it is still offered as the previous version.
    const sibling=candidates.find(c=>c.name!==current.name);
    if(sibling&&current.slot.parent&&sibling.slot.generation===current.slot.parent.generation&&sibling.slot.stateChecksum!==current.slot.parent.stateChecksum)return {...result,status:'CONFLICT',reason:'parent token 与恢复点冲突。'};
    if(head.migration&&(rawDigest(i.legacy.current.raw)!==head.migration.sourceCurrentRawDigest||rawDigest(i.legacy.previous.raw)!==head.migration.sourcePreviousRawDigest))return {...result,status:'MIGRATION_CONFLICT',reason:'Legacy 来源发生变化，请核对版本；禁止自动合并。',fallback:current};
    return {...result,status:'VALID_ACTIVE',reason:'正式版本已完整核对',writable:true,active:{...current,pointer:head},highWaterGeneration:head.highWaterGeneration,highWaterRevision:head.highWaterRevision};
  }
  // Without a usable head, valid slot sequences are possible published upper bounds, never publication proof.
  for(const c of candidates){result.highWaterGeneration=Math.max(result.highWaterGeneration,c.slot.generation);result.highWaterRevision=Math.max(result.highWaterRevision,c.slot.payload.metadata.revision);}
  if(anchor?.referenceKind==='PUBLISHED')result.fallback=referenced(i,anchor);
  if(!result.fallback&&candidates.length===1)result.fallback=candidates[0];
  if(candidates.length===2&&candidates[0].slot.generation===candidates[1].slot.generation&&candidates[0].slot.recordChecksum!==candidates[1].slot.recordChecksum)return {...result,status:'CONFLICT',reason:'相同 generation 存在不同内容，需明确选择版本。'};
  if(head?.referenceKind==='PUBLISHED')return {...result,status:'ACTIVE_CORRUPTED',reason:'正式 active 不可用，仅允许读取合法恢复版本。'};
  if(i.head.status==='INVALID'||head)return {...result,status:'MANIFEST_CORRUPTED',reason:'Manifest 无效，保持只读并保留两个槽。'};
  if(!anchor||anchor.referenceKind==='RECOVERY_BASE'){
    if(i.legacy.current.status==='VALID')return {...result,status:'MIGRATION_REQUIRED',reason:'Legacy 数据可读，等待完整迁移。'};
    if(all.every(r=>r.status==='MISSING'))return {...result,status:'MIGRATION_REQUIRED',reason:'首次安装，等待初始化。'};
  }
  if(!candidates.length&&!result.fallback)return {...result,status:i.legacy.current.status==='VALID'?'LEGACY_MODE':'NO_VALID_STATE',reason:'没有可确认的 V2 active；保留 Legacy / 外部 CSV 恢复路径。'};
  return result;
}
