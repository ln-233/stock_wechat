import { AppState, cloneState } from '../models/state';
import { validateState, tables } from '../models/validate';
import { MAX_SNAPSHOT_BYTES, utf8Bytes } from './snapshot';
import { PublishToken } from './snapshot-state-store';

export type SlotName='A'|'B';
export const V2_KEYS={A:'stock.wechat.state.slotA',B:'stock.wechat.state.slotB',head:'stock.wechat.state.manifest',anchor:'stock.wechat.state.manifest.previous'} as const;
export interface SlotEnvelope {
  format:'stock-state-slot-2';codecVersion:1;generation:number;
  parent:{generation:number;stateChecksum:string}|null;
  stateChecksum:string;recordChecksum:string;payload:AppState;
}
export interface MigrationProvenance {sourceCurrentRawDigest:string;sourcePreviousRawDigest:string;sourceStateChecksum:string;sourceRevision:number;seedGeneration:number}
export interface SnapshotPointer {
  version:1;referenceKind:'PUBLISHED'|'RECOVERY_BASE';activeSlot:SlotName;generation:number;
  activeChecksum:string;activeRecordChecksum:string;stateRevision:number;
  highWaterGeneration:number;highWaterRevision:number;integrity:string;migration?:MigrationProvenance;
}
export function canonical(value:unknown):string {
  if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
  if(typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)
    return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical((value as Record<string,unknown>)[k])).join(',')+'}';
  throw new Error('非 JSON 值不能进入快照');
}
// Portable SHA-256; no wx/Node dependency. Standard-vector and UTF-8 tests guard this implementation.
export function sha256(text:string):string {
  const bytes:number[]=[];
  for(const char of text){let c=char.codePointAt(0)!;if(c>=0xd800&&c<=0xdfff)c=0xfffd;
    if(c<128)bytes.push(c);else if(c<2048)bytes.push(192|(c>>6),128|(c&63));
    else if(c<65536)bytes.push(224|(c>>12),128|((c>>6)&63),128|(c&63));
    else bytes.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63));}
  const length=bytes.length;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);
  const high=Math.floor(length/0x20000000),low=(length*8)>>>0;
  for(const word of [high,low])for(let i=3;i>=0;i--)bytes.push((word>>>(i*8))&255);
  const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotate=(n:number,b:number)=>(n>>>b)|(n<<(32-b));
  for(let offset=0;offset<bytes.length;offset+=64){const w:number[]=[];
    for(let i=0;i<16;i++)w[i]=(bytes[offset+4*i]<<24)|(bytes[offset+4*i+1]<<16)|(bytes[offset+4*i+2]<<8)|bytes[offset+4*i+3];
    for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=((rotate(x,7)^rotate(x,18)^(x>>>3))+w[i-16]+(rotate(y,17)^rotate(y,19)^(y>>>10))+w[i-7])|0;}
    let [a,b,c,d,e,f,g,z]=h;
    for(let i=0;i<64;i++){const t1=(z+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+k[i]+w[i])|0;
      const t2=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))|0;
      z=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;}
    [a,b,c,d,e,f,g,z].forEach((v,i)=>h[i]=(h[i]+v)|0);
  }
  return 'sha256:'+h.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');
}
export const digest=(value:unknown)=>sha256(canonical(value));
export function safeSequence(value:unknown):asserts value is number {
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw new Error('快照序列无效');
}
const hashPattern=/^sha256:[a-f0-9]{64}$/;
function hash(value:unknown):asserts value is string {if(typeof value!=='string'||!hashPattern.test(value))throw new Error('摘要格式无效');}
function object(value:unknown):asserts value is Record<string,unknown> {if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('快照结构无效');}
function keys(value:Record<string,unknown>,allowed:string[]):void {if(Object.keys(value).some(k=>!allowed.includes(k)))throw new Error('快照含未支持的字段');}
export function validateExactState(value:unknown):asserts value is AppState {
  canonical(value);validateState(value);
  keys(value as unknown as Record<string,unknown>,['schemaVersion','metadata',...tables]);
  keys(value.metadata,['revision','nextIds']);keys(value.metadata.nextIds,tables);
  const fields={stockOverviews:['stockName','archived'],buyRecords:['overviewId','buyDate','buyPrice','sellPrice','residualQuantity','nextBuyPrice'],sellRecords:['overviewId','buyRecordId','sellDate','buyPrice','sellPrice','sellQuantity'],parameterRecords:['overviewId','annualPercentageRate','dropStep']};
  for(const table of tables)for(const row of value[table])keys(row as unknown as Record<string,unknown>,['id','dr','createdAt','updatedAt',...fields[table]]);
}
export function makeSlot(state:AppState,generation:number,parent:SlotEnvelope|null):SlotEnvelope {
  validateExactState(state);safeSequence(generation);
  const base={format:'stock-state-slot-2' as const,codecVersion:1 as const,generation,parent:parent?{generation:parent.generation,stateChecksum:parent.stateChecksum}:null,stateChecksum:digest(state),payload:cloneState(state)};
  return {...base,recordChecksum:digest(base)};
}
export function encodeSlot(slot:SlotEnvelope):string {
  const raw=JSON.stringify(slot);if(utf8Bytes(raw)>MAX_SNAPSHOT_BYTES)throw new Error('快照超过单 key 安全容量，请先导出备份');return raw;
}
export function decodeSlot(raw:unknown):SlotEnvelope {
  if(typeof raw!=='string'||utf8Bytes(raw)>MAX_SNAPSHOT_BYTES)throw new Error('快照类型或容量错误');
  const value:unknown=JSON.parse(raw);object(value);keys(value,['format','codecVersion','generation','parent','stateChecksum','recordChecksum','payload']);
  if(value.format!=='stock-state-slot-2'||value.codecVersion!==1)throw new Error('不支持的快照格式');
  safeSequence(value.generation);hash(value.stateChecksum);hash(value.recordChecksum);validateExactState(value.payload);
  if(value.parent!==null){object(value.parent);keys(value.parent,['generation','stateChecksum']);safeSequence(value.parent.generation);hash(value.parent.stateChecksum);
    if(value.parent.generation>=value.generation)throw new Error('parent generation 无效');}
  else if(value.generation>1)throw new Error('缺少 parent token');
  const {recordChecksum,...base}=value;if(digest(value.payload)!==value.stateChecksum||digest(base)!==recordChecksum)throw new Error('快照 checksum 不一致');
  return value as unknown as SlotEnvelope;
}
export function token(slot:SlotEnvelope):PublishToken {return {generation:slot.generation,revision:slot.payload.metadata.revision,stateChecksum:slot.stateChecksum,recordChecksum:slot.recordChecksum};}
export function makePointer(slot:SlotEnvelope,name:SlotName,kind:SnapshotPointer['referenceKind'],highG=slot.generation,highR=slot.payload.metadata.revision,migration?:MigrationProvenance):SnapshotPointer {
  const base={version:1 as const,referenceKind:kind,activeSlot:name,generation:slot.generation,activeChecksum:slot.stateChecksum,activeRecordChecksum:slot.recordChecksum,stateRevision:slot.payload.metadata.revision,highWaterGeneration:highG,highWaterRevision:highR,...(migration?{migration}: {})};
  return {...base,integrity:digest(base)};
}
export function encodePointer(pointer:SnapshotPointer):string {const raw=JSON.stringify(pointer);if(utf8Bytes(raw)>4096)throw new Error('Manifest 过大');return raw;}
export function decodePointer(raw:unknown):SnapshotPointer {
  if(typeof raw!=='string'||utf8Bytes(raw)>4096)throw new Error('Manifest 类型或容量错误');
  const value:unknown=JSON.parse(raw);object(value);keys(value,['version','referenceKind','activeSlot','generation','activeChecksum','activeRecordChecksum','stateRevision','highWaterGeneration','highWaterRevision','integrity','migration']);
  if(value.version!==1)throw new Error('不支持的 Manifest version');
  if(!['PUBLISHED','RECOVERY_BASE'].includes(String(value.referenceKind))||!['A','B'].includes(String(value.activeSlot)))throw new Error('Manifest 格式无效');
  for(const k of ['generation','stateRevision','highWaterGeneration','highWaterRevision'])safeSequence(value[k]);
  if(Number(value.highWaterGeneration)<Number(value.generation)||Number(value.highWaterRevision)<Number(value.stateRevision))throw new Error('高水位无效');
  hash(value.activeChecksum);hash(value.activeRecordChecksum);hash(value.integrity);
  if(value.migration!==undefined){object(value.migration);keys(value.migration,['sourceCurrentRawDigest','sourcePreviousRawDigest','sourceStateChecksum','sourceRevision','seedGeneration']);
    for(const k of ['sourceCurrentRawDigest','sourcePreviousRawDigest','sourceStateChecksum'])hash(value.migration[k]);
    safeSequence(value.migration.sourceRevision);safeSequence(value.migration.seedGeneration);}
  const {integrity,...base}=value;if(digest(base)!==integrity)throw new Error('Manifest integrity 无效');return value as unknown as SnapshotPointer;
}
export function matches(pointer:SnapshotPointer,slot:SlotEnvelope):boolean {
  return pointer.generation===slot.generation&&pointer.stateRevision===slot.payload.metadata.revision&&pointer.activeChecksum===slot.stateChecksum&&pointer.activeRecordChecksum===slot.recordChecksum;
}
