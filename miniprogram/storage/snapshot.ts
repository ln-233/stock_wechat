import { AppState, emptyState, cloneState } from '../models/state';
import { validateState } from '../models/validate';
import { StorageAdapter } from './adapter';
import { upgradeState } from './migrations';
export const SNAPSHOT_KEY='stock.wechat.v1';
// A conservative application policy; actual WeChat quota errors are also surfaced.
export const MAX_SNAPSHOT_BYTES=900*1024;
function checksum(text:string):string { let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0'); }
export function utf8Bytes(text:string):number {let n=0;for(const c of text){const v=c.codePointAt(0)!;n+=v<=127?1:v<=2047?2:v<=65535?3:4;}return n;}
function encode(state:AppState):string {const payload=JSON.stringify(state);const result=JSON.stringify({format:'stock-snapshot-1',checksum:checksum(payload),payload});if(utf8Bytes(result)>MAX_SNAPSHOT_BYTES)throw new Error('快照超过本工具单 key 安全容量；请先导出备份');return result;}
function decode(raw:unknown):AppState {
  if(typeof raw!=='string')throw new Error('Storage 快照类型错误');
  const envelope:unknown=JSON.parse(raw);
  if(!envelope || typeof envelope!=='object')throw new Error('Storage 快照损坏');
  const e=envelope as {format?:unknown;checksum?:unknown;payload?:unknown};
  if(e.format!=='stock-snapshot-1'||typeof e.payload!=='string'||e.checksum!==checksum(e.payload))throw new Error('Storage 快照校验失败');
  return upgradeState(JSON.parse(e.payload) as unknown);
}
const missing=(raw:unknown)=>raw===undefined||raw===null||raw==='';
export class SnapshotStorage {
  constructor(private readonly adapter:StorageAdapter,readonly key=SNAPSHOT_KEY){}
  loadState():AppState {
    const raw=this.adapter.get(this.key);
    if(missing(raw)){if(!missing(this.adapter.get(this.key+'.backup')))throw new Error('主快照缺失，请显式恢复上一版备份');return emptyState();}
    try{return decode(raw);}catch(error){throw new Error(`主快照不可读取，禁止覆盖；可显式恢复上一版备份。${String(error)}`);}
  }
  saveState(next:AppState,expectedRevision:number):void {
    validateState(next);const current=this.loadState();
    if(current.metadata.revision!==expectedRevision)throw new Error('数据已变化，请重新读取后重试');
    if(next.metadata.revision!==expectedRevision+1)throw new Error('提交版本号无效');
    const encoded=encode(next), old=this.adapter.get(this.key);
    // The complete next state is committed by one active-key write. Backup failure aborts it.
    if(!missing(old))this.adapter.set(this.key+'.backup',String(old));
    this.adapter.set(this.key,encoded);
  }
  exportJson():string{return JSON.stringify(this.loadState(),null,2);}
  recoverBackup():AppState {const backup=decode(this.adapter.get(this.key+'.backup'));this.adapter.set(this.key,encode(backup));return cloneState(backup);}
}
export function parseJsonBackup(text:string):AppState {return upgradeState(JSON.parse(text) as unknown);}
