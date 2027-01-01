require('./storage-v2-legacy.cjs');
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),file=p=>path.join(root,'.test-build',p+'.js'),load=p=>require(file(p));
const {createUiContext}=load('services/ui-context'),{MemoryStorage}=load('storage/adapter');
const {AssetRepository}=load('repositories/asset-repository'),{SnapshotStorage}=load('storage/snapshot');
const {AssetService}=load('services/asset-service'),{FormalCsvImportService}=load('services/formal-csv-import-service');
const {VerificationService,tableCounts}=load('services/verification-service');
const {FORMAL_STORAGE_NAMESPACE:F,VERIFY_STORAGE_NAMESPACE:V}=load('services/storage-namespaces');
const {setImportDebugLogging}=load('services/import-debug');
const {fieldMap,importFlutterCsv}=load('utils/flutter-csv');
const oracle=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/flutter-expected.json'),'utf8'));
const quote=v=>/[",\r\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':String(v);
const tables={stock_overview:'stockOverviews',buy_record:'buyRecords',sell_record:'sellRecords',parameter_record:'parameterRecords'};
const csv=Object.entries(tables).map(([name,key])=>'Table: '+name+'\n'+Object.keys(fieldMap[key]).join(',')+'\n'+oracle.snapshots.dividend[name].map(row=>Object.keys(fieldMap[key]).map(k=>quote(row[k])).join(',')).join('\n')+'\n').join('');
const imported=importFlutterCsv(csv).state,results=[];
setImportDebugLogging(false);
function setup(){const adapter=new MemoryStorage(),context=createUiContext(adapter);return {adapter,...context,verifyRepo:new AssetRepository(new SnapshotStorage(adapter,V))};}
function preview(e){return e.csvImport.preview(csv,{name:'database_data.csv',size:csv.length});}
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{delete global.wx;delete global.Page;}}
function harness(){
 const values=new Map(),toasts=[],modals=[];let config;
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),getStorageSync:k=>values.get(k),setStorageSync:(k,v)=>values.set(k,v),showToast:o=>toasts.push(o),showModal:o=>modals.push(o),stopPullDownRefresh:()=>{},
   chooseMessageFile:o=>o.success({tempFiles:[{name:'database_data.csv',path:'/temp/csv',size:csv.length}]}),
   getFileSystemManager:()=>({readFile:o=>{assert.equal(o.encoding,'utf8');assert.equal(o.filePath,'/temp/csv');o.success({data:csv});}})};
 global.Page=c=>config=c;delete require.cache[file('services/ui-context')];delete require.cache[file('pages/home/index')];require(file('pages/home/index'));
 return {page:require('./native-drawer-page.cjs').bindNativePage({...config,data:JSON.parse(JSON.stringify(config.data)),setData(v){Object.assign(this.data,v);}}),values,toasts,modals,context:load('services/ui-context').getUiContext()};
}
(async()=>{
await test('正式区空库：CSV预览不写入，确认后正式Repository回读2资产',async()=>{
 const e=setup(),p=preview(e);assert.equal(p.counts.stock_overview,2);assert.equal(e.adapter.values.size,0);
 await e.csvImport.commit(true);const state=e.repository.loadState();assert.equal(state.stockOverviews.length,2);
 assert.deepEqual(tableCounts(state),tableCounts(imported));assert.equal(e.ui.home().assetCount,2);
 assert.deepEqual(state.buyRecords,imported.buyRecords);assert(!e.adapter.values.has(V));
});
await test('验证区有数据、正式区空：正式文件导入不修改验证区',async()=>{
 const e=setup();new AssetService(e.verifyRepo).createAsset('独立验证数据');const original=e.adapter.get(V);
 preview(e);await e.csvImport.commit(true);assert.equal(e.adapter.get(V),original);assert.equal(e.repository.loadState().stockOverviews.length,2);
});
await test('只写验证区：首页仍为空，namespace绝不合并',()=>{
 const e=setup(),verify=new VerificationService(e.verifyRepo);assert.equal(verify.importPrepared(verify.prepareCsv(csv)).rejectionReasons.length,0);
 assert.equal(e.verifyRepo.loadState().stockOverviews.length,2);assert(e.ui.home().empty);assert(!e.adapter.values.has(F));
 assert.throws(()=>new FormalCsvImportService(e.verifyRepo),/namespace/);
});
await test('Storage静默丢写：commit无throw但正式readback为空必须失败',async()=>{
 const e=setup();preview(e);e.adapter.set=()=>{};await assert.rejects(e.csvImport.commit(true),/回读/);assert(e.ui.home().empty);
});
await test('异步Storage提交桥：完成写入前不得resolve或触发成功',async()=>{
 const e=setup();preview(e);const transaction=e.repository.transaction.bind(e.repository);let release,success=false;
 const gate=new Promise(resolve=>release=resolve);e.repository.transaction=async change=>{await gate;return transaction(change);};
 const pending=e.csvImport.commit(true).then(()=>success=true);await Promise.resolve();assert(!success);assert(!e.adapter.values.has(F));
 await assert.rejects(e.csvImport.commit(true),/重复/);release();await pending;assert(success);assert.equal(e.ui.home().assetCount,2);
});
await test('首页曾读取空状态：正式导入后reload立即读取2资产',async()=>{
 const h=harness();h.page.onLoad();h.page.onShow();assert(h.page.data.view.empty);
 await h.page.chooseFormalCsv();assert(h.page.data.csvImportPreview);assert(!h.values.has(F));
 await h.page.commitCsvImport();assert.equal(h.page.data.view.assetCount,2);assert.equal(h.toasts.length,1);assert.equal(h.toasts[0].title,'导入成功');
 h.page.onShow();h.page.onPullDownRefresh();assert.equal(h.page.data.view.cards.length,2);
});
await test('正式Repository回读抛异常：FAIL且页面不显示成功',async()=>{
 const h=harness();await h.page.chooseFormalCsv();const original=h.context.repository.loadState.bind(h.context.repository);
 h.context.repository.loadState=()=>{if(h.values.has(F))throw Error('回读 API 错误');return original();};
 await h.page.commitCsvImport();assert.equal(h.toasts.length,0);assert(h.page.data.actionError.includes('回读'));assert(!h.page.data.busy);
});
await test('Storage主key写入异常：旧正式数据保持、没有成功',async()=>{
 const e=setup();e.ui.create('旧正式资产');const old=e.adapter.get(F);preview(e);e.adapter.failKey=F;
 await assert.rejects(e.csvImport.commit(true),/导入失败/);assert.equal(e.adapter.get(F),old);assert.equal(e.ui.home().cards[0].name,'旧正式资产');
});
await test('重复导入仍为明确确认后的四表替换，无追加重复',async()=>{
 const e=setup();e.ui.create('待替换');preview(e);await assert.rejects(e.csvImport.commit(false),/确认/);assert.equal(e.ui.home().assetCount,1);
 await e.csvImport.commit(true);const first=e.repository.loadState();await assert.rejects(e.csvImport.commit(true),/预览/);
 preview(e);await e.csvImport.commit(true);const second=e.repository.loadState();assert.deepEqual(tableCounts(first),tableCounts(second));
 assert.equal(second.metadata.revision,first.metadata.revision+1);assert.deepEqual(second.stockOverviews,first.stockOverviews);assert(e.adapter.get(F+'.backup'));
});
await test('相同数量但ID/内容不同的合法回读不能通过',async()=>{
 const e=setup();preview(e);const transaction=e.repository.transaction.bind(e.repository);
 e.repository.transaction=fn=>transaction(state=>{fn(state);state.stockOverviews[0].stockName='被改写';});
 await assert.rejects(e.csvImport.commit(true),/回读校验失败/);
});
await test('预览后正式区发生变化：拒绝覆盖并保留现状',async()=>{
 const e=setup();preview(e);e.ui.create('预览后的新资产');const before=e.adapter.get(F);
 await assert.rejects(e.csvImport.commit(true),/重新选择/);assert.equal(e.adapter.get(F),before);
});
await test('验证区转正式区也必须强制回读，丢写不能成功',()=>{
 const e=setup();new AssetService(e.verifyRepo).createAsset('源');e.transfer.preview();e.adapter.set=(k,v)=>{if(k!==F)e.adapter.values.set(k,v);};
 assert.throws(()=>e.transfer.commit(true),/回读/);assert(e.ui.home().empty);
});
await test('验证页自身丢写不再报告验证区导入成功',()=>{
 const e=setup(),verify=new VerificationService(e.verifyRepo),prepared=verify.prepareCsv(csv);e.adapter.set=()=>{};
 const report=verify.importPrepared(prepared);assert(report.rejectionReasons.length);assert(report.result.includes('失败'));assert(!report.result.includes('成功'));
});
await test('文件异步读取未完成：没有预览/写入/成功，UTF8完成后才能预览',async()=>{
 const h=harness();let reader;global.wx.getFileSystemManager=()=>({readFile:o=>reader=o});
 const pending=h.page.chooseFormalCsv();await Promise.resolve();assert(h.page.data.busy);assert.equal(h.page.data.csvImportPreview,null);assert.equal(h.toasts.length,0);assert.equal(h.values.size,0);
 reader.success({data:csv});await pending;assert(h.page.data.csvImportPreview);assert.equal(h.values.size,0);
});
await test('正式入口确认取消：两区不变；非法CSV有拒绝原因不写入',async()=>{
 const h=harness();await h.page.chooseFormalCsv();h.page.confirmCsvImport();assert(h.modals[0].content.includes(F));h.modals[0].success({confirm:false});
 assert.equal(h.values.size,0);h.page.cancelTransfer();assert.equal(h.page.data.csvImportPreview,null);
 global.wx.getFileSystemManager=()=>({readFile:o=>o.success({data:'broken CSV'})});await h.page.chooseFormalCsv();
 assert(h.page.data.actionError.includes('失败'));assert.equal(h.values.size,0);assert.equal(h.toasts.length,0);
});
await test('Drawer正式导入接线：实际菜单import事件选择文件，不进入验证页',async()=>{
 const xml=fs.readFileSync(path.join(root,'miniprogram/components/flutter-drawer/index.wxml'),'utf8');assert(/data-action="import"[^\n]*导入数据库/.test(xml));
 const h=harness();let navigation=false;global.wx.navigateTo=()=>navigation=true;
 h.page.openDrawer();h.page.drawerAction({detail:{action:'import'}});await new Promise(resolve=>setImmediate(resolve));
 assert(!navigation);assert(!h.page.data.drawerOpen);assert(h.page.data.csvImportPreview);assert.equal(h.values.size,0);
});
await test('首页刷新错误：已提交仍不得显示导入成功',async()=>{
 const h=harness();await h.page.chooseFormalCsv();h.context.ui.home=()=>{throw Error('首页读失败');};await h.page.commitCsvImport();
 assert.equal(h.toasts.length,0);assert(h.page.data.error.includes('首页读失败'));assert(h.page.data.actionError.includes('首页读取失败'));
});
await test('日志可关闭且只含元信息/数量，禁止输出CSV或资产内容',async()=>{
 const original=console.info,logs=[];console.info=(...args)=>logs.push(args);
 try{setImportDebugLogging(false);const e=setup();preview(e);await e.csvImport.commit(true);assert.equal(logs.length,0);
 setImportDebugLogging(true);const h=harness();await h.page.chooseFormalCsv();await h.page.commitCsvImport();
 assert(logs.some(row=>row[0]==='[HOME_LOAD]'));assert(logs.some(row=>row[1]==='readback'&&row[2].namespace===F));
 for(const row of logs){const text=JSON.stringify(row);assert(!text.includes(csv));assert(!text.includes('stockName'));assert(!text.includes('buyPrice'));}
 }finally{console.info=original;setImportDebugLogging(false);}
});
const report={total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/csv-import-bugfix-tests.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({bugfix:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
