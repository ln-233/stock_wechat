// Offline analysis of logs saved through the actual DevTools Console UI.
// Never reads or writes the DevTools data directory or app Storage.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'docs/visual/wechat-actual/phase2c-round-01');
const {validateState}=require(path.join(root,'.test-build/models/validate.js'));
const {summarize,sellHistory,buyRecords,clearedAssets}=require(path.join(root,'.test-build/domain/queries.js'));
function read(which){
 const lines=fs.readFileSync(path.join(dir,'console-'+which+'.log'),'utf8').split(/\r?\n/);
 const raw=lines.filter(l=>l.startsWith('"{"namespace":"stock.wechat.v1"')).at(-1);
 if(!raw)throw Error('Missing GUI readback: '+which);
 const value=JSON.parse(raw.slice(1,-1));validateState(value.state);
 const a=value.state.stockOverviews[0],s=summarize(value.state,a);
 assert.equal(a.stockName,'UI_TEST_PHASE2C');assert.equal(a.id,5);
 assert.equal(s.holdingQuantity,500);assert.equal(s.activeBuyCount,1);
 assert.equal(s.sellCount,1);assert.equal(s.realizedProfit,1000);assert.equal(s.assetStatus,'holding');
 assert.deepEqual(sellHistory(value.state,a.id).map(r=>r.id),[28]);
 assert.deepEqual(buyRecords(value.state,a.id).map(r=>r.id),[46]);
 assert.equal(clearedAssets(value.state).length,0);
 assert.equal(value.state.sellRecords.filter(r=>r.dr===1).length,3);
 fs.writeFileSync(path.join(dir,'storage-'+which+'.json'),JSON.stringify(value,null,2)+'\n');
 return {value,summary:s};
}
const before=read('before');
if(fs.existsSync(path.join(dir,'console-after.log'))){
 const after=read('after');assert.deepEqual(after.value,before.value);
 const contextBefore=fs.readFileSync(path.join(dir,'context-before.txt'),'utf8').trim();
 const contextAfter=fs.readFileSync(path.join(dir,'context-after.txt'),'utf8').trim();
 const userDataRoot=p=>p.slice(0,p.indexOf('\\WeappSimulator\\'));
 assert.equal(userDataRoot(contextAfter),userDataRoot(contextBefore));
 assert(contextAfter.includes('4ee921e5245aefbf48d8a396294b8d7c'));
 assert(contextAfter.endsWith('wx97ea4f727c0f951e'));
 const report={status:'SIMULATOR GUI PERSISTENCE PASS',project:'G:/Project/stock_wechat',appId:after.value.appId,namespace:after.value.namespace,userDataRoot:userDataRoot(contextAfter),contextPathBefore:contextBefore,contextPathAfter:contextAfter,contextIdUnchanged:true,fileSystemSessionSubpathChanged:contextAfter!==contextBefore,revision:after.value.state.metadata.revision,checksum:after.value.checksum,exactSnapshotReadbackUnchanged:true,summary:after.summary,activeBuyIds:[46],activeSellIds:[28],rolledBackSellIds:[26,27,29],trueDeviceVerified:false};
 fs.writeFileSync(path.join(root,'docs/phase2c-persistence-results.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report));
}else console.log(JSON.stringify({status:'BEFORE VALIDATED',summary:before.summary}));
