import { AppState } from '../models/state';
import { WechatStorage } from './adapter';

export type PublishStatus = 'SUCCESS' | 'FAILED_BEFORE_PUBLISH' | 'PUBLISH_STATUS_UNKNOWN';
export interface PublishToken { generation:number; revision:number; stateChecksum:string; recordChecksum:string }
export interface PublishReceipt { status:'SUCCESS'; token:Readonly<PublishToken>; verifiedState:AppState }
export type CandidateValidator = (actual:AppState) => void;
export interface StateStore {
  readonly key:string;
  loadState():AppState;
  saveState(next:AppState,expectedRevision:number):void;
  exportJson():string;
  recoverBackup():AppState;
  transact?<T>(change:(state:AppState)=>T,verify?:CandidateValidator):{result:T;receipt:PublishReceipt};
}
export class SnapshotPublishError extends Error {
  constructor(readonly status:Exclude<PublishStatus,'SUCCESS'>|'WRITE_LOCKED',readonly diagnostic:string) {
    super(status==='PUBLISH_STATUS_UNKNOWN'?'数据保存状态需要重新确认，请重新核对本地数据。':
      status==='WRITE_LOCKED'?'当前处于只读模式，数据状态需要核对。':'发布前校验或写入失败：'+diagnostic);
    this.name='SnapshotPublishError';
  }
}
export class SnapshotWriteGate {
  locked=true;
  busy=false;
  reason='STARTUP_INSPECTION_REQUIRED';
  lock(reason:string):void {this.locked=true;this.reason=reason;}
  unlock():void {this.locked=false;this.reason='VALID_ACTIVE';}
  assertWritable():void {if(this.locked||this.busy)throw new SnapshotPublishError('WRITE_LOCKED',this.reason);}
}
const gates=new WeakMap<object,SnapshotWriteGate>();
// Different WechatStorage facades address the SAME formal physical keys.
const wechatGate=new SnapshotWriteGate();
export function sharedSnapshotGate(adapter:object):SnapshotWriteGate {
  if(adapter instanceof WechatStorage)return wechatGate;
  let gate=gates.get(adapter);if(!gate){gate=new SnapshotWriteGate();gates.set(adapter,gate);}return gate;
}
export function immutableReceipt(state:AppState,token:PublishToken):PublishReceipt {
  const copy=JSON.parse(JSON.stringify(state)) as AppState;
  function freeze(value:unknown):void {if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}}
  freeze(copy);return Object.freeze({status:'SUCCESS' as const,token:Object.freeze({...token}),verifiedState:copy});
}
