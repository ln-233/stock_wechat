const {utf8Bytes}=require('../.test-build/storage/snapshot');
class FaultStorage {
 constructor(values=new Map()){this.values=values;this.ops=[];this.fault=null;this.removals=[];this.limitSize=10240;}
 step(kind,key,value){const op={i:this.ops.length+1,kind,key};this.ops.push(op);
  const f=this.fault&&this.fault(op,value);if(f?.type==='before')throw Error('FAULT before '+kind+' '+key);
  if(kind==='get'){
   if(f?.type==='replace')return f.value;
   if(f?.type==='kill')throw Error('KILL '+key);
   return this.values.get(key);
  }
  if(kind==='info'){if(f?.type==='kill')throw Error('KILL info');return {currentSize:[...this.values.values()].reduce((n,v)=>n+utf8Bytes(typeof v==='string'?v:JSON.stringify(v)),0)/1024,limitSize:this.limitSize};}
  if(kind==='remove'){this.removals.push(key);this.values.delete(key);if(f?.type==='after')throw Error('FAULT after remove');return;}
  if(f?.type==='torn'){this.values.set(key,value.slice(0,Math.max(1,Math.floor(value.length/2))));throw Error('FAULT torn '+key);}
  this.values.set(key,value);
  if(f?.type==='after'||f?.type==='kill')throw Error('FAULT persisted '+key);
 }
 get(key){return this.step('get',key);}
 set(key,value){return this.step('set',key,value);}
 remove(key){return this.step('remove',key);}
 info(){return this.step('info','quota');}
 reset(fault=null){this.ops=[];this.fault=fault;}
 restart(){return new FaultStorage(new Map(this.values));}
}
module.exports={FaultStorage};
