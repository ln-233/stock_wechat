import { AppState, cloneState } from '../models/state';
import { StorageAdapter } from './adapter';
import { SNAPSHOT_KEY, utf8Bytes } from './snapshot';
import { CandidateValidator, StateStore, SnapshotPublishError, SnapshotWriteGate, PublishReceipt, PublishToken, immutableReceipt, sharedSnapshotGate } from './snapshot-state-store';
import { V2_KEYS, SlotName, SlotEnvelope, SnapshotPointer, MigrationProvenance, makeSlot, makePointer, encodeSlot, decodeSlot, encodePointer, decodePointer, token, digest, matches, safeSequence, validateExactState } from './snapshot-v2-codec';
import { inspectSnapshots, inventoryIdentity, reconcileInventory, Reconciliation, SnapshotInventory } from './snapshot-v2-reconcile';
import { migrationSeed, rawDigest } from './snapshot-v2-migration';

export interface QuotaInfo {currentSize:number;limitSize:number}
interface PublishPlan {
  name:SlotName;candidate:SlotEnvelope;anchor?:SnapshotPointer;head:SnapshotPointer;
  beforeCandidate:()=>void;beforeHead:()=>void;verify?:CandidateValidator;
  seedPrevious?:SlotEnvelope;
}
export class SnapshotV2Store implements StateStore {
  readonly key=SNAPSHOT_KEY;
  readonly gate:SnapshotWriteGate;
  private started=false;
  private unknownToken:PublishToken|undefined;
  private reconciliation:Reconciliation|undefined;
  constructor(private readonly adapter:StorageAdapter,private readonly quota:()=>QuotaInfo,gate=sharedSnapshotGate(adapter)){this.gate=gate;}
  get writeLocked():boolean{return this.gate.locked||this.gate.busy;}
  get state():Reconciliation|undefined{return this.reconciliation;}
  inspect():SnapshotInventory{return inspectSnapshots(this.adapter);}
  private remember(i:SnapshotInventory,unlock:boolean):Reconciliation {
    const result=reconcileInventory(i);
    if(unlock&&result.writable&&!this.gate.busy)this.gate.unlock();
    else if(!result.writable&&this.gate.reason!=='PUBLISH_STATUS_UNKNOWN')this.gate.lock(result.status);
    const view=!unlock&&result.writable&&this.gate.locked?{...result,writable:false,status:'WRITE_LOCKED' as const,reason:'数据保存状态需要重新确认，请点击重新核对本地数据。'}:result;
    this.reconciliation=view;return view;
  }
  start():Reconciliation {
    if(this.gate.busy)throw new SnapshotPublishError('WRITE_LOCKED','BUSY');
    if(this.gate.reason==='PUBLISH_STATUS_UNKNOWN'){this.started=true;return this.remember(this.inspect(),false);}
    this.started=true;const i=this.inspect(),result=this.remember(i,false);
    if(result.status==='MIGRATION_REQUIRED'){
      try{this.bootstrap(i);}catch(error){if(!(error instanceof SnapshotPublishError))throw error;}
      if(this.gate.reason==='PUBLISH_STATUS_UNKNOWN')return this.reconciliation!;
      return this.remember(this.inspect(),true);
    }
    return this.remember(i,true);
  }
  reconcile():{status:string;resolution?:string;state:Reconciliation} {
    if(this.gate.busy)throw new SnapshotPublishError('WRITE_LOCKED','BUSY');
    this.started=true;const previous=this.unknownToken,result=this.remember(this.inspect(),true);
    if(result.writable){this.unknownToken=undefined;return {status:'RECOVERED_FROM_INTERRUPTED_PUBLISH',resolution:previous?(result.active&&digest(token(result.active.slot))===digest(previous)?'NEW_ACTIVE_VERIFIED':'OLD_ACTIVE_VERIFIED'):'ACTIVE_VERIFIED',state:result};}
    return {status:result.status,state:result};
  }
  loadState():AppState {
    if(!this.started)this.start();
    const i=this.inspect(),result=this.remember(i,false);
    if(result.active)return cloneState(result.active.slot.payload);
    if(result.fallback)return cloneState(result.fallback.slot.payload);
    if(i.legacy.current.status==='VALID')return cloneState(i.legacy.current.value);
    throw new SnapshotPublishError('WRITE_LOCKED',result.reason);
  }
  private capacity(writes:[string,string][]):void {
    const info=this.quota();
    if(!Number.isFinite(info.currentSize)||!Number.isFinite(info.limitSize)||info.currentSize<0||info.limitSize<=0)throw new Error('Storage 容量无法确认');
    let growth=0;
    for(const [key,raw] of writes){const old=this.adapter.get(key);growth+=Math.max(0,utf8Bytes(raw)-(typeof old==='string'?utf8Bytes(old):0));}
    if(info.currentSize*1024+growth+512*1024>info.limitSize*1024)throw new Error('Storage 空间不足；保留原数据，请先导出外部备份');
  }
  private assertRaw(key:string,raw:unknown):void {if(rawDigest(this.adapter.get(key))!==rawDigest(raw))throw new Error('存储内容已变化，请重新预览');}
  private writeCandidate(name:SlotName,slot:SlotEnvelope,verify?:CandidateValidator):void {
    this.adapter.set(V2_KEYS[name],encodeSlot(slot));
    const actual=decodeSlot(this.adapter.get(V2_KEYS[name]));
    if(digest(token(actual))!==digest(token(slot))||digest(actual.payload)!==digest(slot.payload))throw new Error('候选回读内容不一致');
    verify?.(cloneState(actual.payload));
  }
  // The only authoritative slot/head writer. Normal, bootstrap and recovery use this same pipeline.
  private publish(plan:PublishPlan):PublishReceipt {
    let attempted=false;
    try {
      const encoded=encodeSlot(plan.candidate),headRaw=encodePointer(plan.head);
      const writes:[string,string][]=[[V2_KEYS[plan.name],encoded],[V2_KEYS.head,headRaw]];
      if(plan.anchor)writes.push([V2_KEYS.anchor,encodePointer(plan.anchor)]);
      if(plan.seedPrevious)writes.push([V2_KEYS.B,encodeSlot(plan.seedPrevious)]);
      this.capacity(writes);plan.beforeCandidate();
      if(plan.anchor&&!plan.seedPrevious&&plan.anchor.activeSlot!==plan.name){this.adapter.set(V2_KEYS.anchor,encodePointer(plan.anchor));
        if(digest(decodePointer(this.adapter.get(V2_KEYS.anchor)))!==digest(plan.anchor))throw new Error('恢复锚点回读不一致');}
      if(plan.seedPrevious)this.writeCandidate('B',plan.seedPrevious);
      this.writeCandidate(plan.name,plan.candidate,plan.verify);
      // Bootstrap anchor references the verified seed itself, so it is written only after seed validation.
      if(plan.anchor&&(plan.seedPrevious||plan.anchor.activeSlot===plan.name)){this.adapter.set(V2_KEYS.anchor,encodePointer(plan.anchor));
        if(digest(decodePointer(this.adapter.get(V2_KEYS.anchor)))!==digest(plan.anchor))throw new Error('恢复锚点回读不一致');}
      plan.beforeHead();
      attempted=true;this.unknownToken=token(plan.candidate);
      this.adapter.set(V2_KEYS.head,headRaw);
      const head=decodePointer(this.adapter.get(V2_KEYS.head)),active=decodeSlot(this.adapter.get(V2_KEYS[head.activeSlot]));
      if(digest(head)!==digest(plan.head)||!matches(head,active)||digest(token(active))!==digest(token(plan.candidate)))throw new Error('发布后 active 回读不一致');
      const receipt=immutableReceipt(active.payload,token(active));this.unknownToken=undefined;this.gate.unlock();
      return receipt;
    } catch(error){
      const status=attempted?'PUBLISH_STATUS_UNKNOWN':'FAILED_BEFORE_PUBLISH';this.gate.lock(status);
      if(attempted&&this.reconciliation)this.reconciliation={...this.reconciliation,writable:false,status:'WRITE_LOCKED',reason:'数据保存状态需要重新确认，请重新核对本地数据。'};
      throw new SnapshotPublishError(status,String(error));
    }finally{this.gate.busy=false;}
  }
  private bootstrap(i:SnapshotInventory):PublishReceipt {
    this.gate.busy=true;
    try {
      const source=migrationSeed(i.legacy),previous=source.previous?makeSlot(source.previous,0,null):undefined;
      const candidate=makeSlot(source.state,1,previous||null),head=makePointer(candidate,'A','PUBLISHED',1,source.state.metadata.revision,source.provenance);
      const assertSources=()=>{this.assertRaw(SNAPSHOT_KEY,i.legacy.current.raw);this.assertRaw(SNAPSHOT_KEY+'.backup',i.legacy.previous.raw);};
      return this.publish({name:'A',candidate,head,anchor:makePointer(candidate,'A','RECOVERY_BASE',1,source.state.metadata.revision,source.provenance),seedPrevious:previous,
        beforeCandidate:()=>{assertSources();this.assertRaw(V2_KEYS.head,i.head.raw);this.assertRaw(V2_KEYS.anchor,i.anchor.raw);this.assertRaw(V2_KEYS.A,i.slots.A.raw);this.assertRaw(V2_KEYS.B,i.slots.B.raw);},
        beforeHead:()=>{assertSources();this.assertRaw(V2_KEYS.head,i.head.raw);}});
    }catch(error){this.gate.busy=false;if(error instanceof SnapshotPublishError)throw error;this.gate.lock('FAILED_BEFORE_PUBLISH');throw new SnapshotPublishError('FAILED_BEFORE_PUBLISH',String(error));}
  }
  transact<T>(change:(state:AppState)=>T,verify?:CandidateValidator):{result:T;receipt:PublishReceipt} {
    if(!this.started)this.start();this.gate.assertWritable();this.gate.busy=true;
    try {
      const i=this.inspect(),r=this.remember(i,false);if(!r.active||!r.writable)throw new SnapshotPublishError('WRITE_LOCKED',r.reason);
      const active=r.active,expected=token(active.slot);
      if(expected.generation===Number.MAX_SAFE_INTEGER||expected.revision===Number.MAX_SAFE_INTEGER){this.gate.lock('SEQUENCE_EXHAUSTED');throw new SnapshotPublishError('FAILED_BEFORE_PUBLISH','序列已达安全整数上限，禁止回绕');}
      const next=cloneState(active.slot.payload),result=change(next);
      next.metadata.revision=expected.revision+1;safeSequence(next.metadata.revision);safeSequence(expected.generation+1);validateExactState(next);
      const candidate=makeSlot(next,expected.generation+1,active.slot),head=makePointer(candidate,active.name==='A'?'B':'A','PUBLISHED',candidate.generation,next.metadata.revision,active.pointer.migration);
      const checkActive=()=>{this.assertRaw(V2_KEYS.head,i.head.raw);const slot=decodeSlot(this.adapter.get(V2_KEYS[active.name]));if(digest(token(slot))!==digest(expected))throw new Error('active token 已变化');
        this.assertRaw(SNAPSHOT_KEY,i.legacy.current.raw);this.assertRaw(SNAPSHOT_KEY+'.backup',i.legacy.previous.raw);};
      const receipt=this.publish({name:head.activeSlot,candidate,head,anchor:active.pointer,beforeCandidate:()=>{checkActive();this.assertRaw(V2_KEYS.anchor,i.anchor.raw);this.assertRaw(V2_KEYS[head.activeSlot],i.slots[head.activeSlot].raw);},beforeHead:checkActive,verify});
      return {result,receipt};
    }finally{this.gate.busy=false;}
  }
  saveState(next:AppState,expectedRevision:number):void {
    this.transact(state=>{if(state.metadata.revision!==expectedRevision||next.metadata.revision!==expectedRevision+1)throw new Error('数据已变化或提交版本号无效');Object.assign(state,cloneState(next));});
  }
  exportJson():string{return JSON.stringify(this.loadState(),null,2);}
  previous():{name:SlotName;slot:SlotEnvelope}|undefined {
    const r=this.remember(this.inspect(),false);if(!r.active)return undefined;
    const parent=r.active.slot.parent;
    return parent?r.candidates.find(c=>c.name!==r.active!.name&&c.slot.generation===parent.generation&&c.slot.stateChecksum===parent.stateChecksum):undefined;
  }
  previousStatus():'VALID'|'MISSING'|'INVALID'|'UNAVAILABLE' {
    const i=this.inspect(),r=this.remember(i,false);
    if(r.status==='WRITE_LOCKED')return 'UNAVAILABLE';
    if(!r.active)return 'INVALID';
    const p=r.active.slot.parent;if(!p)return 'MISSING';
    const sibling=i.slots[r.active.name==='A'?'B':'A'];
    return sibling.status==='VALID'&&sibling.value.generation===p.generation&&sibling.value.stateChecksum===p.stateChecksum?'VALID':sibling.status==='MISSING'?'MISSING':'INVALID';
  }
  recoveryPreview(){const i=this.inspect(),r=this.remember(i,false);return {inventory:i,reconciliation:r,previous:this.previous()};}
  restorePrevious(expected:PublishToken):PublishReceipt {
    this.gate.assertWritable();const p=this.previous();if(!p)throw new Error('没有合法上一版本');const selected=cloneState(p.slot.payload);
    return this.transact(state=>{const r=this.reconciliation;if(!r?.active||digest(token(r.active.slot))!==digest(expected))throw new Error('恢复预览已过期');Object.assign(state,selected);}).receipt;
  }
  recoverBackup():AppState {const r=this.remember(this.inspect(),false);if(!r.active)throw new SnapshotPublishError('WRITE_LOCKED',r.reason);return cloneState(this.restorePrevious(token(r.active.slot)).verifiedState);}
  recoverSelected(name:SlotName,expectedIdentity:string):PublishReceipt {
    if(this.gate.busy)throw new SnapshotPublishError('WRITE_LOCKED','BUSY');
    const i=this.inspect(),r=this.remember(i,false);
    if(r.identity!==expectedIdentity||r.status==='WRITE_LOCKED')throw new SnapshotPublishError('WRITE_LOCKED','恢复库存已变化或未读完');
    if(r.writable)throw new Error('正式 active 正常，请使用恢复上一版本');
    const selected=r.candidates.find(c=>c.name===name);if(!selected)throw new Error('选择的槽不合法');
    return this.publishRecovery(selected.slot.payload,r.fallback||selected,i,r,expectedIdentity);
  }
  private publishRecovery(state:AppState,protectedSlot:{name:SlotName;slot:SlotEnvelope},i:SnapshotInventory,r:Reconciliation,expectedIdentity:string):PublishReceipt {
    validateExactState(state);const next=cloneState(state);
    next.metadata.revision=r.highWaterRevision+1;safeSequence(next.metadata.revision);safeSequence(r.highWaterGeneration+1);
    const candidate=makeSlot(next,r.highWaterGeneration+1,protectedSlot.slot),target:SlotName=protectedSlot.name==='A'?'B':'A';
    const provenance=i.head.status==='VALID'?i.head.value.migration:i.anchor.status==='VALID'?i.anchor.value.migration:undefined;
    const head=makePointer(candidate,target,'PUBLISHED',candidate.generation,next.metadata.revision,provenance);
    const hasPublishedProof=[i.head,i.anchor].some(p=>p.status==='VALID'&&p.value.referenceKind==='PUBLISHED'&&p.value.activeSlot===protectedSlot.name&&matches(p.value,protectedSlot.slot));
    const anchor=makePointer(protectedSlot.slot,protectedSlot.name,hasPublishedProof?'PUBLISHED':'RECOVERY_BASE',r.highWaterGeneration,r.highWaterRevision,provenance);
    this.gate.busy=true;
    return this.publish({name:target,candidate,head,anchor,beforeCandidate:()=>{if(inventoryIdentity(this.inspect())!==expectedIdentity)throw new Error('恢复预览已过期');},
      beforeHead:()=>{this.assertRaw(V2_KEYS.head,i.head.raw);this.assertRaw(V2_KEYS[protectedSlot.name],i.slots[protectedSlot.name].raw);this.assertRaw(SNAPSHOT_KEY,i.legacy.current.raw);this.assertRaw(SNAPSHOT_KEY+'.backup',i.legacy.previous.raw);}});
  }
  // Explicit CSV/legacy recovery without a valid V2 slot is never automatic.
  recoverExternal(state:AppState,expectedIdentity:string,provenance?:MigrationProvenance):PublishReceipt {
    const i=this.inspect(),r=this.remember(i,false);if(this.gate.busy||r.status==='WRITE_LOCKED'||r.writable||r.identity!==expectedIdentity)throw new SnapshotPublishError('WRITE_LOCKED','请重新核对恢复数据');
    if(r.candidates.length)return this.publishRecovery(state,r.fallback||r.candidates[0],i,r,expectedIdentity);
    validateExactState(state);const next=cloneState(state);next.metadata.revision=Math.max(r.highWaterRevision,next.metadata.revision)+1;safeSequence(next.metadata.revision);
    const generation=Math.max(1,r.highWaterGeneration+1);safeSequence(generation);
    // Explicit bootstrap recovery: seed B is a validated copy of the external source,
    // never publication proof. Both existing V2 slots were invalid/missing; legacy stays untouched.
    const seed=makeSlot(state,0,null),candidate=makeSlot(next,generation,seed),head=makePointer(candidate,'A','PUBLISHED',generation,next.metadata.revision,provenance);this.gate.busy=true;
    return this.publish({name:'A',candidate,head,seedPrevious:seed,anchor:makePointer(candidate,'A','RECOVERY_BASE',generation,next.metadata.revision,provenance),beforeCandidate:()=>{if(inventoryIdentity(this.inspect())!==expectedIdentity)throw new Error('恢复库存已变化');},beforeHead:()=>{this.assertRaw(V2_KEYS.head,i.head.raw);this.assertRaw(SNAPSHOT_KEY,i.legacy.current.raw);this.assertRaw(SNAPSHOT_KEY+'.backup',i.legacy.previous.raw);}});
  }
  recoverLegacyPrevious(expectedIdentity:string):PublishReceipt {
    const i=this.inspect(),r=this.remember(i,false);
    if(i.legacy.previous.status!=='VALID'||i.legacy.current.status==='VALID'||r.writable||r.candidates.length||r.identity!==expectedIdentity)throw new Error('Legacy 恢复预览已变化，请重新核对');
    const state=i.legacy.previous.value;
    return this.recoverExternal(state,expectedIdentity,{sourceCurrentRawDigest:rawDigest(i.legacy.current.raw),sourcePreviousRawDigest:rawDigest(i.legacy.previous.raw),sourceStateChecksum:digest(state),sourceRevision:state.metadata.revision,seedGeneration:Math.max(1,r.highWaterGeneration+1)});
  }
}
