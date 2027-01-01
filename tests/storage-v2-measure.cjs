// Desktop cost observation only. Never uses wx, files exported by users or real Storage.
const fs=require('fs'),path=require('path'),os=require('os'),{performance}=require('perf_hooks');
const root=path.resolve(__dirname,'..'),load=p=>require(path.join(root,'.test-build',p+'.js'));
const codec=load('storage/snapshot-v2-codec'),{emptyState,cloneState}=load('models/state');
const {SnapshotStorage,SNAPSHOT_KEY}=load('storage/snapshot'),{SnapshotV2Store}=load('storage/snapshot-v2-store');
const {FaultStorage}=require('./storage-v2-fault.cjs');
function sample(count,padding=0){const s=emptyState();
 s.stockOverviews.push({id:1,dr:0,createdAt:'2026.10.04',updatedAt:'2026.10.04',stockName:'测量样本'+'a'.repeat(padding),archived:0});
 for(let i=1;i<=count;i++)s.buyRecords.push({id:i,dr:0,createdAt:'2026.10.04',updatedAt:'2026.10.04',overviewId:1,buyDate:'2026.10.04',buyPrice:10.123456789,sellPrice:10.5,residualQuantity:100,nextBuyPrice:9.7});
 s.metadata.nextIds.stockOverviews=2;s.metadata.nextIds.buyRecords=count+1;return s;
}
const near=sample(1),base=Buffer.byteLength(codec.encodeSlot(codec.makeSlot(near,1,null)));
near.stockOverviews[0].stockName+='a'.repeat(895*1024-base);
const result={date:'2026-10-04',environment:{node:process.version,platform:process.platform,architecture:process.arch,cpu:os.cpus()[0].model},
 scope:'Node + Map/fault adapter desktop observation; not wx latency, physical durability or a true-device performance PASS',
 memory:'heap/RSS sampled after phases; these are observed samples, NOT a measured peak or a hard bound',samples:[]};
for(const [name,state,rounds] of [['small',sample(2),7],['synthetic-typical-400-buys',sample(400),5],['synthetic-near-cap-895KiB',near,3]]){
 const times={encodeHash:[],decodeValidateHash:[],migration:[],publish:[],restore:[]},heaps=[],rss=[];let bytes,totalStorageKiB;
 const measure=(phase,fn)=>{const t=performance.now(),value=fn();times[phase].push(performance.now()-t);const memory=process.memoryUsage();heaps.push(memory.heapUsed);rss.push(memory.rss);return value;};
 for(let n=0;n<rounds;n++){
  const slot=measure('encodeHash',()=>codec.encodeSlot(codec.makeSlot(state,1,null)));bytes=Buffer.byteLength(slot);
  measure('decodeValidateHash',()=>codec.decodeSlot(slot));
  const adapter=new FaultStorage(),legacy=new SnapshotStorage(adapter),source=cloneState(state);source.metadata.revision=1;legacy.saveState(source,0);
  const store=new SnapshotV2Store(adapter,()=>adapter.info());measure('migration',()=>store.start());
  measure('publish',()=>store.transact(s=>{s.metadata.nextIds.buyRecords+=1;}));
  measure('restore',()=>store.restorePrevious(codec.token(codec.decodeSlot(adapter.values.get(codec.V2_KEYS[codec.decodePointer(adapter.values.get(codec.V2_KEYS.head)).activeSlot])))));
  totalStorageKiB=adapter.info().currentSize;
 }
 const timings={};for(const [phase,values] of Object.entries(times)){values.sort((a,b)=>a-b);const at=p=>Math.round(values[Math.ceil(values.length*p)-1]*100)/100;timings[phase]={p50_ms:at(.5),p95_ms:at(.95),rounds};}
 result.samples.push({name,envelopeBytes:bytes,slotCapBytes:900*1024,totalStorageKiB,remainingQuotaKiB:10240-totalStorageKiB,safetyReserveKiB:512,timings,observedHeapMaxMiB:Math.max(...heaps)/1048576,observedRssMaxMiB:Math.max(...rss)/1048576});
}
fs.writeFileSync(path.join(root,'docs/snapshot-v2-desktop-measurement.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
