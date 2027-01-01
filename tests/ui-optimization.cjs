require('./storage-v2-legacy.cjs');
const assert=require('assert/strict'),fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.test-build');
const file=p=>path.join(build,p+'.js'),load=p=>require(file(p));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function assertTypographyUnchanged(p){
 const before=JSON.parse(read('docs/ux-polish-typography-before.json')).rules.filter(r=>r.path===p);
 const current=require('../tools/ux-polish-inventory.cjs').inventory().rules.filter(r=>r.path===p);
 assert.deepEqual(current.map(r=>({selector:r.selector,properties:Object.fromEntries(Object.entries(r.properties).map(([k,v])=>[k,v.resolved]))})),before.map(r=>({selector:r.selector,properties:Object.fromEntries(Object.entries(r.properties).map(([k,v])=>[k,v.resolved]))})),p);
}
const results=[],date='2026.10.01',clock=()=>new Date(2026,9,1,12);
function setup(){
 const {MemoryStorage}=load('storage/adapter'),{createUiContext}=load('services/ui-context');
 const adapter=new MemoryStorage(),e={adapter,...createUiContext(adapter,clock)};
 e.writes=[];const set=adapter.set.bind(adapter);adapter.set=(k,v)=>{e.writes.push([k,v]);set(k,v);};return e;
}
function mixed(e=setup()){
 e.hold=e.assets.createAsset('持仓');e.buy=e.assets.addBuy(e.hold,date,10,100);
 e.watch=e.assets.createAsset('关注');e.clear=e.assets.createAsset('清仓');
 const buy=e.assets.addBuy(e.clear,date,5,30);e.assets.sell(buy,date,7,30);
 const hidden=e.assets.createAsset('隐藏');e.assets.deleteAsset(hidden);
 const archived=e.assets.createAsset('归档');e.repository.transaction(s=>{s.stockOverviews.find(a=>a.id===archived).archived=1;});
 return e;
}
const capture=e=>JSON.stringify([...e.adapter.values]);
function harness(route='home',env='develop',values=new Map()){
 for(const k of Object.keys(require.cache))if(k.startsWith(build+path.sep))delete require.cache[k];
 const calls={routes:[],modals:[],sheets:[],toasts:[],writes:[],reads:[],stopped:0};
 const version={value:env};
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:version.value}}),
  getStorageSync:k=>{calls.reads.push(k);return values.get(k)||'';},
  setStorageSync:(k,v)=>{calls.writes.push([k,v]);values.set(k,v);},
  navigateTo:o=>calls.routes.push(o),reLaunch:o=>calls.routes.push(o),navigateBack:()=>{},
  showModal:o=>calls.modals.push(o),showActionSheet:o=>calls.sheets.push(o),showToast:o=>calls.toasts.push(o),
  stopPullDownRefresh:()=>calls.stopped++};
 load('services/import-debug').setImportDebugLogging(false);
 let config;global.Page=c=>config=c;load('pages/'+route+'/index');
 const page={...config,data:JSON.parse(JSON.stringify(config.data)),setData(p){
  for(const [k,v] of Object.entries(p)){const parts=k.split('.');let target=this.data;
   for(const key of parts.slice(0,-1))target=target[key];target[parts.at(-1)]=v;}
 }};
 require('./native-drawer-page.cjs').bindNativePage(page);return{page,calls,values,version,context:load('services/ui-context').getUiContext()};
}
function component(name){let c;global.Component=v=>c=v;delete require.cache[file('components/'+name+'/index')];load('components/'+name+'/index');return c;}
function select(h,filter){h.page.selectFilter({currentTarget:{dataset:{filter}}});}
function duplicatePage(){const h=harness('add-asset');h.id=h.context.assets.createAsset('中证红利ETF');
 h.buy=h.context.assets.addBuy(h.id,'2026.09.01',1.2,100);h.page.onLoad();h.calls.writes=[];
 h.page.onNameInput({detail:{value:' 中证红利ETF '}});return h;}
function csvFor(state){const {fieldMap}=load('utils/flutter-csv');const tables={stock_overview:'stockOverviews',buy_record:'buyRecords',sell_record:'sellRecords',parameter_record:'parameterRecords'};
 const quote=v=>/[",\r\n]/.test(String(v))?'"'+String(v).replaceAll('"','""')+'"':String(v);
 return Object.entries(tables).map(([name,key])=>'Table: '+name+'\n'+Object.keys(fieldMap[key]).join(',')+'\n'+state[key].map(row=>Object.values(fieldMap[key]).map(k=>quote(row[k])).join(',')).join('\n')+'\n').join('');}
async function test(name,body){try{await body();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{delete global.wx;delete global.Page;delete global.Component;delete global.App;}}
(async()=>{
await test('CURRENT: holding + watching, first count excludes cleared/hidden/archived',()=>{
 const e=mixed(),v=e.ui.home();assert.equal(v.filter,'CURRENT');assert.equal(v.currentCount,2);
 assert.deepEqual(v.cards.map(a=>a.id),[e.hold,e.watch]);assert.deepEqual(v.clearedCards,[]);
 assert.deepEqual([v.holdingCount,v.watchingCount,v.clearedCount],[1,1,1]);
});
await test('HOLDING uses existing derived status',()=>{const e=mixed();assert.deepEqual(e.ui.home('HOLDING').cards.map(a=>a.id),[e.hold]);});
await test('WATCHING uses derived status, without any favorite field',()=>{const e=mixed();assert.deepEqual(e.ui.home('WATCHING').cards.map(a=>a.id),[e.watch]);});
await test('CLEARED matches authoritative history VM byte for byte',()=>{
 const e=mixed(),v=e.ui.home('CLEARED');assert.deepEqual(v.clearedCards,e.history.cleared().cards);assert.equal(v.cards.length,0);
 assert.equal(v.clearedCards[0].soldQuantity,'30');assert.equal(v.clearedCards[0].profit,'+60.000');
 assert.equal(v.clearedCards[0].latestSellDate,date);
});
await test('All four filtered empty results are valid, explicit and read only',()=>{
 const e=setup();for(const [filter,title] of [['CURRENT','暂无资产'],['HOLDING','暂无持仓资产'],['WATCHING','暂无关注资产'],['CLEARED','暂无已清仓资产']]){
 const v=e.ui.home(filter);assert(v.filteredEmpty);assert.equal(v.emptyTitle,title);assert.equal(v.cards.length+v.clearedCards.length,0);}
 assert.equal(e.writes.length,0);assert.equal(e.adapter.values.size,0);
});
await test('Only cleared data retains current empty semantics',()=>{
 const e=setup(),id=e.assets.createAsset('清仓'),buy=e.assets.addBuy(id,date,1,1);e.assets.sell(buy,date,2,1);
 const v=e.ui.home();assert(v.currentEmpty);assert(!v.empty);assert.equal(v.currentCount,0);assert.equal(v.emptyTitle,'暂无当前资产');
});
await test('Filter tap changes Home list only, never navigates or writes',()=>{
 const h=harness(),e=mixed(h.context);h.page.onLoad();h.calls.writes=[];const before=JSON.stringify([...h.values]);
 for(const f of ['CURRENT','HOLDING','WATCHING','CLEARED'])select(h,f);
 assert.equal(h.page.data.filter,'CLEARED');assert.equal(h.page.data.view.clearedCards[0].id,e.clear);
 assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);assert.equal(JSON.stringify([...h.values]),before);
});
await test('onShow preserves filter and reapplies it to latest business state',()=>{
 const h=harness();mixed(h.context);h.page.onLoad();select(h,'HOLDING');
 const id=h.context.assets.createAsset('新持仓');h.context.assets.addBuy(id,date,1,5);h.calls.writes=[];h.page.onShow();
 assert.equal(h.page.data.filter,'HOLDING');assert.equal(h.page.data.view.cards.length,2);assert.equal(h.calls.writes.length,0);
});
await test('Recreated Home defaults CURRENT; no filter persisted',()=>{
 const h=harness();mixed(h.context);h.page.onLoad();select(h,'CLEARED');
 const next=harness('home','develop',h.values);next.page.onLoad();assert.equal(next.page.data.filter,'CURRENT');
 assert.equal(next.page.data.view.cards.length,2);assert([...h.values.keys()].every(k=>k.startsWith('stock.wechat.v1')));
});
await test('Zero result remains selected after onShow and pull down',()=>{
 const h=harness();h.page.onLoad();select(h,'HOLDING');h.page.onShow();h.page.onPullDownRefresh();
 assert.equal(h.page.data.filter,'HOLDING');assert.equal(h.page.data.view.emptyTitle,'暂无持仓资产');assert.equal(h.calls.stopped,1);assert(!h.page.data.error);
});
await test('Malformed filter is ignored without read/write/navigation',()=>{const h=harness();h.page.onLoad();const reads=h.calls.reads.length;select(h,'ALL');assert.equal(h.page.data.filter,'CURRENT');assert.equal(h.calls.reads.length,reads);});
await test('Rollback removes cleared Home result through existing query',()=>{
 const e=mixed(),sell=e.assets.getState().sellRecords[0].id;e.assets.rollbackSell(sell);
 assert.deepEqual(e.ui.home('CLEARED').clearedCards,e.history.cleared().cards);assert.equal(e.ui.home('CLEARED').clearedCards.length,0);
 assert(e.ui.home('HOLDING').cards.some(a=>a.id===e.clear));
});
await test('Cleared history event navigates existing record route, stale group rejected',()=>{
 const h=harness(),e=mixed(h.context);h.page.onLoad();select(h,'CLEARED');h.calls.writes=[];
 h.page.openClearedHistory({detail:{id:e.clear}});assert.equal(h.calls.routes[0].url,'/pages/sell-history/index?id='+e.clear);
 h.context.assets.rollbackSell(h.context.assets.getState().sellRecords[0].id);const routes=h.calls.routes.length;
 h.calls.writes=[];h.page.openClearedHistory({detail:{id:e.clear}});assert.equal(h.calls.routes.length,routes);assert(h.page.data.actionError.includes('变化'));assert.equal(h.calls.writes.length,0);
});
await test('Shared cleared component emits only ID; both pages use identical native component',()=>{
 const h=harness(),c=component('cleared-asset-card'),events=[];const i={data:{asset:{id:7,name:'示例'}},triggerEvent:(...args)=>events.push(args)};
 c.methods.openHistory.call(i);assert.deepEqual(events,[['history',{id:7}]]);assert.equal(h.calls.reads.length,0);assert.equal(h.calls.writes.length,0);
 for(const page of ['home','cleared-assets']){assert(read('miniprogram/pages/'+page+'/index.wxml').includes('<cleared-asset-card'));
 assert.equal(JSON.parse(read('miniprogram/pages/'+page+'/index.json')).usingComponents['cleared-asset-card'],'/components/cleared-asset-card/index');}
 const source=read('miniprogram/components/cleared-asset-card/index.ts');assert(!/Repository|AssetService|domain\//.test(source));
});
await test('Duplicate UI create rejects trim exact match before any write',()=>{
 const e=setup(),id=e.ui.create('同名'),before=capture(e);e.writes=[];
 assert.throws(()=>e.ui.create(' 同名 '),/已存在同名资产/);assert.equal(capture(e),before);assert.equal(e.writes.length,0);
 assert.equal(e.ui.duplicateName('同名').id,id);
});
await test('Native duplicate Modal cancel does zero writes and navigation',()=>{
 const h=duplicatePage(),before=JSON.stringify([...h.values]);h.page.save();const modal=h.calls.modals[0];
 assert.equal(modal.title,'资产已存在');assert.equal(modal.cancelText,'取消');assert.equal(modal.confirmText,'进入资产');
 assert(modal.content.includes('中证红利ETF'));modal.success({confirm:false});
 assert.equal(h.calls.writes.length,0);assert.equal(h.calls.routes.length,0);assert(!h.page.data.duplicatePending);assert.equal(JSON.stringify([...h.values]),before);
});
await test('Duplicate confirm + actual Detail onLoad/onShow performs zero writes, no new rows/parameters',()=>{
 const h=duplicatePage(),before=JSON.stringify([...h.values]);h.page.save();h.calls.modals[0].success({confirm:true});
 assert.equal(h.calls.routes[0].url,'/pages/asset-detail/index?id='+h.id+'&fromDuplicate=1');assert.equal(h.calls.writes.length,0);
 const detail=harness('asset-detail','develop',h.values);detail.page.onLoad({id:String(h.id),fromDuplicate:'1'});detail.page.onShow();
 assert(!detail.page.data.error);assert.equal(detail.page.data.view.id,h.id);assert(!detail.page.data.inspect);assert.equal(detail.calls.writes.length,0);
 assert.equal(JSON.stringify([...detail.values]),before);
 assert.equal(detail.context.assets.getState().stockOverviews.length,1);assert.equal(detail.context.assets.getState().parameterRecords.length,1);
});
await test('Duplicate read-only initial entry keeps normal business operations available',()=>{
 const h=duplicatePage(),detail=harness('asset-detail','develop',h.values);detail.page.onLoad({id:String(h.id),fromDuplicate:'1'});
 assert(!detail.page.data.inspect);detail.page.openOperations();assert(detail.page.data.sheetOpen);
 const form=detail.context.detail.form(h.id,'buy');form.values.price='1';form.values.quantity='10';detail.page.setData({form});
 detail.page.saveForm();assert.equal(detail.context.assets.getState().buyRecords.length,2);assert(!detail.page.data.formError);
});
await test('Duplicate saving while modal pending and replayed callback cannot duplicate navigation/write',()=>{
 const h=duplicatePage();h.page.save();h.page.save();h.page.onNameInput({detail:{value:'新名称'}});
 assert.equal(h.calls.modals.length,1);assert.equal(h.page.data.name,' 中证红利ETF ');
 const cb=h.calls.modals[0].success;cb({confirm:true});cb({confirm:true});assert.equal(h.calls.routes.length,1);assert.equal(h.calls.writes.length,0);
});
await test('Duplicate modal callback after unload is ignored',()=>{const h=duplicatePage();h.page.save();h.page.onUnload();h.calls.modals[0].success({confirm:true});assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);});
await test('Duplicate target renamed while modal pending refuses stale navigation',()=>{
 const h=duplicatePage();h.page.save();h.context.assets.renameAsset(h.id,'别名');h.calls.writes=[];h.calls.modals[0].success({confirm:true});
 assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);assert(h.page.data.error.includes('变化'));
});
await test('Duplicate target deleted while modal pending refuses navigation',()=>{
 const h=duplicatePage();h.page.save();h.context.assets.deleteAsset(h.id);h.calls.writes=[];h.calls.modals[0].success({confirm:true});
 assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);assert(h.page.data.error.includes('隐藏'));
});
await test('Duplicate Modal failure displays error, does not write',()=>{const h=duplicatePage();h.page.save();h.calls.modals[0].fail({errMsg:'API unavailable'});assert(!h.page.data.duplicatePending);assert(h.page.data.error.includes('API unavailable'));assert.equal(h.calls.writes.length,0);});
await test('Duplicate navigation failure remains zero write and shows failure',()=>{
 const h=duplicatePage();h.page.save();h.calls.modals[0].success({confirm:true});h.calls.routes[0].fail({errMsg:'route fail'});
 assert(h.page.data.error.includes('route fail'));assert.equal(h.calls.writes.length,0);
});
await test('Rename duplicate rejected, original name/relationships/metadata unchanged',()=>{
 const e=setup(),a=e.ui.create('A');e.ui.create('B');const before=capture(e);e.writes=[];
 assert.throws(()=>e.ui.rename(a,' B '),/已存在同名资产/);assert.equal(capture(e),before);assert.equal(e.writes.length,0);
});
await test('Home rename exposes duplicate error without committing or closing form',()=>{
 const h=harness(),a=h.context.ui.create('A');h.context.ui.create('B');h.page.setData({renameId:a,renameName:'B'});h.calls.writes=[];h.page.saveRename();
 assert.equal(h.page.data.renameError,'已存在同名资产');assert.equal(h.page.data.renameId,a);assert.equal(h.calls.writes.length,0);
});
await test('Rename excludes self; unique trimmed name uses existing service',()=>{
 const e=setup(),id=e.ui.create('A');e.ui.rename(id,' A ');assert.equal(e.assets.getState().stockOverviews[0].stockName,'A');
 e.ui.rename(id,' C ');assert.equal(e.assets.getState().stockOverviews[0].stockName,'C');
});
await test('Guard excludes dr=1 and archived=1 but includes active cleared assets',()=>{
 const e=mixed();e.ui.create('隐藏');e.ui.create('归档');e.writes=[];
 assert.throws(()=>e.ui.create('清仓'),/已存在同名资产/);assert.equal(e.writes.length,0);
});
await test('Guard is exact: no case folding, code matching or Unicode normalization',()=>{
 const e=setup();for(const name of ['ABC','abc','中证红利ETF','中证红利ＥＴＦ','é','e\u0301'])e.ui.create(name);
 assert.equal(e.assets.getState().stockOverviews.length,6);
});
await test('Existing duplicate group is kept separate; lowest ID chosen without merge',()=>{
 const e=setup(),a=e.assets.createAsset('同名'),b=e.assets.createAsset('同名'),before=capture(e);e.writes=[];
 assert.equal(e.ui.duplicateName(' 同名 ').id,a);assert.deepEqual(e.ui.home().cards.map(a=>a.id),[a,b]);
 assert.throws(()=>e.ui.create('同名'),/已存在同名资产/);assert.equal(e.writes.length,0);assert.equal(capture(e),before);
});
await test('CSV parser and formal import preserve duplicate names and independent ID relations',async()=>{
 const source=setup(),a=source.assets.createAsset('同名'),b=source.assets.createAsset('同名');
 source.assets.addBuy(a,date,10,100);const buy=source.assets.addBuy(b,date,3,5);source.assets.sell(buy,date,4,5);
 const state=source.assets.getState(),csv=csvFor(state),parsed=load('utils/flutter-csv').importFlutterCsv(csv).state;
 assert.deepEqual(parsed.stockOverviews,state.stockOverviews);assert.deepEqual(parsed.parameterRecords,state.parameterRecords);
 const target=setup();target.csvImport.preview(csv,{source:'synthetic test',name:'duplicates.csv'});await target.csvImport.commit(true);
 const actual=target.assets.getState();for(const key of ['stockOverviews','buyRecords','sellRecords','parameterRecords'])assert.deepEqual(actual[key],state[key]);
 assert.equal(target.ui.home().currentCount,1);assert.equal(target.ui.home('CLEARED').clearedCards[0].id,b);
});
await test('Repository/Domain still express duplicate names; historical data remains recoverable',()=>{
 const e=setup(),a=e.assets.createAsset('同名'),b=e.assets.createAsset('同名');assert.notEqual(a,b);
 const {AssetRepository}=load('repositories/asset-repository'),{SnapshotStorage}=load('storage/snapshot');
 const state=new AssetRepository(new SnapshotStorage(e.adapter)).loadState();assert.equal(state.stockOverviews.length,2);
 assert.deepEqual(state.parameterRecords.map(p=>p.overviewId),[a,b]);
});
for(const env of ['trial','release'])await test(env+': developer Drawer actions hidden/blocked, import/export retained, obsolete cleared ignored',()=>{
 const h=harness('home',env);h.page.onLoad();assert(!h.page.data.development);h.calls.reads=[];
 for(const action of ['verify','transfer'])h.page.drawerAction({detail:{action}});h.page.previewTransfer();h.page.confirmTransfer();
 assert.equal(h.calls.routes.length,0);assert.equal(h.calls.reads.length,0);assert.equal(h.calls.modals.length,0);assert.equal(h.calls.writes.length,0);
 const c=component('flutter-drawer'),events=[],i={data:{...c.data,open:true},setData(p){Object.assign(this.data,p);},triggerEvent:(...args)=>events.push(args)};
 for(const action of ['verify','transfer','import','export','cleared']){c.observers.open.call(i);c.methods.action.call(i,{currentTarget:{dataset:{action}}});}
 assert.deepEqual(events.map(x=>x[1].action),['import','export']);
 const wxml=read('miniprogram/components/flutter-drawer/index.wxml');assert(/<block wx:if="{{development}}">[\s\S]*开发验收/.test(wxml));
 for(const label of ['检查更新','关于我们','>应用<'])assert(!wxml.includes(label));
});
await test('Development retains Verify, transfer, inspect and empty preview',()=>{
 const h=harness();h.page.onLoad({inspect:'1'});assert(h.page.data.development);assert(h.page.data.inspect);
 h.page.drawerAction({detail:{action:'verify'}});assert.equal(h.calls.routes[0].url,'/pages/verify/index');
 const e=mixed(h.context);const clear=harness('cleared-assets','develop',h.values);clear.page.onLoad({inspect:'1',preview:'empty'});
 assert(clear.page.data.visualEmpty);assert(clear.page.data.view.empty);assert.equal(clear.calls.writes.length,0);assert(e.clear>0);
 const verify=harness('verify');verify.page.onLoad();verify.page.initialize();assert(verify.calls.writes.length>0);
 assert([...verify.values.keys()].every(k=>k.startsWith('stock.wechat.phase1.verify')));
});
await test('Development transfer preview preserved without formal writes',()=>{
 const h=harness(),{AssetRepository}=load('repositories/asset-repository'),{SnapshotStorage}=load('storage/snapshot'),{AssetService}=load('services/asset-service');
 new AssetService(new AssetRepository(new SnapshotStorage({get:k=>h.values.get(k),set:(k,v)=>h.values.set(k,v)},'stock.wechat.phase1.verify'))).createAsset('开发数据');
 h.page.onLoad();h.calls.writes=[];h.page.previewTransfer();assert(h.page.data.transferPreview);assert.equal(h.calls.writes.length,0);
});
await test('Ordinary-user mode in develop hides/blocks all developer entry points and persists in session',()=>{
 const h=harness();h.page.onLoad({userMode:'1'});assert(!h.page.data.development);
 load('services/app-environment').configureUserMode({userMode:'0',inspect:'1'});assert(!load('services/app-environment').isDevelopment());
 for(const action of ['verify','transfer'])h.page.drawerAction({detail:{action}});assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);
});
await test('App launch ordinary-user flag applies before direct developer deep link',()=>{
 const h=harness('verify');let app;global.App=c=>app=c;load('app');app.onLaunch({query:{userMode:'1'}});h.page.onLoad();
 assert.equal(h.calls.routes[0].url,'/pages/home/index');assert.deepEqual(h.calls.reads,['stock.wechat.ui.preferences.v1']);assert.equal(h.calls.writes.length,0);
});
await test('Unknown/unsupported env cannot enable development by query',()=>{
 const h=harness();delete global.wx.getAccountInfoSync;h.page.onLoad({userMode:'0'});assert(!h.page.data.development);
 h.page.previewTransfer();assert.equal(h.calls.writes.length,0);assert.equal(h.page.data.transferPreview,null);
});
for(const route of ['home','asset-detail','sell-history','cleared-assets'])await test(route+': release inspect/empty deep link exits safely with zero reads/writes',()=>{
 const h=harness(route,'release');h.page.onLoad({id:'1',inspect:'1',preview:'empty'});h.page.onShow();
 assert.equal(h.calls.routes[0].url,'/pages/home/index');assert(!h.page.data.inspect);assert(!h.page.data.visualEmpty);
 assert.equal(h.calls.writes.length,0);assert.equal(h.calls.reads.length,0);
});
await test('Verify deep link and every public action blocked in trial/release/ordinary mode',async()=>{
 for(const env of ['trial','release','develop']){
 const h=harness('verify',env);if(env==='develop')load('services/app-environment').configureUserMode({userMode:'1'});
 h.page.onLoad();h.page.onShow();for(const name of ['reload','initialize','runTests','clearTestData','recover','previewCsv','importCsv'])h.page[name]();
 h.page.onCsvInput({detail:{value:'CSV'}});await h.page.chooseCsv();assert(!h.page.data.canImport);
 assert.equal(h.calls.reads.length,0);assert.equal(h.calls.writes.length,0);assert.equal(h.calls.modals.length,0);assert(h.calls.routes.every(o=>o.url==='/pages/home/index'));
 }});
await test('Developer transfer callback cannot commit after environment changes',()=>{
 const h=harness(),{AssetRepository}=load('repositories/asset-repository'),{SnapshotStorage}=load('storage/snapshot'),{AssetService}=load('services/asset-service');
 new AssetService(new AssetRepository(new SnapshotStorage({get:k=>h.values.get(k),set:(k,v)=>h.values.set(k,v)},'stock.wechat.phase1.verify'))).createAsset('开发数据');
 h.page.previewTransfer();h.page.confirmTransfer();h.version.value='release';h.calls.modals[0].success({confirm:true});assert.equal(h.calls.writes.length,0);
});
await test('Diagnostics log only in development; explicit switch cannot bypass release or ordinary mode',()=>{
 const h=harness(),d=load('services/import-debug'),logs=[],original=console.info;console.info=(...args)=>logs.push(args);
 try{d.setImportDebugLogging(true);d.homeLoadDebug('synthetic',1);assert.equal(logs.length,1);
 for(const env of ['trial','release']){h.version.value=env;d.homeLoadDebug('synthetic',1);d.importDebug('test',{count:1});}
 h.version.value='develop';load('services/app-environment').configureUserMode({userMode:'1'});d.homeLoadDebug('synthetic',1);assert.equal(logs.length,1);
 }finally{console.info=original;d.setImportDebugLogging(false);}
});
await test('Release retains formal CSV Import with duplicate names',async()=>{
 const e=setup();e.assets.createAsset('同名');e.assets.createAsset('同名');const csv=csvFor(e.assets.getState());
 const h=harness('home','release');global.wx.chooseMessageFile=o=>o.success({tempFiles:[{name:'synthetic.csv',path:'/synthetic'}]});
 global.wx.getFileSystemManager=()=>({readFile:o=>o.success({data:csv})});h.page.onLoad();await h.page.chooseFormalCsv();
 assert(h.page.data.csvImportPreview);h.page.confirmCsvImport();assert.equal(h.calls.modals[0].title,'确认导入正式区');
 await h.page.commitCsvImport();assert.equal(h.context.assets.getState().stockOverviews.length,2);assert.equal(h.page.data.view.currentCount,2);assert.equal(h.calls.toasts[0].title,'导入成功');
});
await test('Home nav Refresh absent, onShow/pull-down/error Retry retained',()=>{
 const s=read('miniprogram/pages/home/index.wxml');assert(!/<flutter-nav[^>]*refresh/.test(s));assert(s.includes('bindtap="reload"'));
 const h=harness();h.page.onLoad();h.page.onPullDownRefresh();assert.equal(h.calls.stopped,1);
 global.wx.getStorageSync=()=>{throw Error('read failed');};h.page.onShow();assert(h.page.data.error.includes('read failed'));
 global.wx.getStorageSync=k=>h.values.get(k);h.page.reload();assert.equal(h.page.data.error,'');assert.equal(h.calls.writes.length,0);
});
await test('Detail Star absent, sell-history wording exists; buy count only in holding header',()=>{
 const s=read('miniprogram/pages/asset-detail/index.wxml');assert(!/<flutter-nav[^>]*star=/.test(s));assert(s.includes('查看卖出记录'));
 assert.equal((s.match(/view\.count/g)||[]).length,1);assert(/holding-heading[\s\S]*?view\.count/.test(s));
 assert(s.includes('<view wx:if="{{view.empty}}" class="empty-card">暂无持仓记录</view>'));
 assert(fs.existsSync(path.join(root,'miniprogram/assets/tdesign/star--text.png')));
});
await test('Long navigation names centered and capsule-safe at 320/375/430 widths',()=>{
 const {navigationLayout}=load('ui-adapter/navigation-layout');for(const width of [320,375,430]){
 const capsule={left:width-87,right:width-7,top:52,bottom:84,height:32,width:80};const l=navigationLayout(width,44,capsule,false);
 assert.equal(l.titleCenter,width/2);assert(l.titleMaxWidth>0);assert(l.titleCenter-l.titleMaxWidth/2>=56);
 assert(l.titleCenter+l.titleMaxWidth/2<=capsule.left-8);}
 assert(/overflow:hidden;text-overflow:ellipsis/.test(read('miniprogram/components/flutter-nav/index.wxss')));
});
await test('Batch02 Revision01 Cleared keeps whole-card history and metrics; only header reopen action added',()=>{
 const s=read('miniprogram/components/cleared-asset-card/index.wxml'),page=read('miniprogram/pages/cleared-assets/index.wxml');
 assert(!/semantic="forward"|record-arrow|asset-subtitle|已清仓资产/.test(s));
 for(const label of ['卖出次数','累计卖出数量','累计盈亏','最近卖出日期'])assert(s.includes(label));
 assert(/<view class="cleared-card"[^>]*bindtap="openHistory"/.test(s));assert(s.includes('hover-class="cleared-card-pressed"'));
 assert(!/card-actions|view-records|semantic="history"/.test(s));assert(s.includes('catchtap="reopen"'));assert(page.includes('cleared-notice'));
 assert(page.includes('当前无持仓但存在历史卖出记录的股票'));assert(page.includes('title="已清仓资产"'));
});
await test('Add search removed; approved large visual, label/input, bottom Save retained',()=>{
 const s=read('miniprogram/pages/add-asset/index.wxml');assert(!/semantic="search"|icon-leading/.test(s));
 for(const token of ['trend-primary.svg','股票名称','请输入股票名称','<input','save-area','bindtap="save"'])assert(s.includes(token));
 const baseline=JSON.parse(read('docs/ui-optimization-batch-01-baseline.json'));const f=baseline.projectFiles.find(f=>f.path==='miniprogram/pages/add-asset/index.wxss');
 assert(f.hash);assertTypographyUnchanged(f.path); // OPT-017 approved token consolidation, equal computed typography.
});
await test('Overview preserves approved gradient/tokens, four illustrations/columns, lightweight selected state only',()=>{
 const s=read('miniprogram/pages/home/index.wxml'),css=read('miniprogram/pages/home/index.wxss');
 assert.equal((s.match(/data-filter=/g)||[]).length,4);assert.equal((s.match(/class="overview-divider"/g)||[]).length,3);
 for(const name of ['layers','trend-white','star','archive'])assert(s.includes('/assets/icons/'+name+'.svg'));
 assert(css.includes('background:var(--gradient-portfolio)'));const selected=css.match(/\.selection-indicator\{([^}]+)\}/)[1];assert(selected.includes('background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 2rpx rgba(255,255,255,.65)'));
});
await test('Every WXML document is well formed; event handlers, components, resources and tokens resolve',()=>{
 const result=require('child_process').spawnSync('python',['tools/check-ui-resources.py'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 const report=JSON.parse(read('docs/phase2a-resource-check.json'));assert.equal(report.status,'PASS');assert.equal(report.wxmlFiles,13);
 assert(report.results.some(r=>r.file==='miniprogram/components/flutter-drawer/index.wxml'));
 assert(report.results.some(r=>r.file==='miniprogram/components/cleared-asset-card/index.wxml'));
});
await test('Frozen core, CSV/transfer services, approved evidence and global tokens unchanged',()=>{
 const crypto=require('crypto'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex').toUpperCase();
 const baseline=JSON.parse(read('docs/ui-optimization-batch-01-baseline.json'));
 for(const f of baseline.protectedFiles)require('./font-size-compat.cjs').assertHistorical(f,hash);
 for(const p of ['miniprogram/app.wxss','miniprogram/pages/sell-history/index.wxss','miniprogram/pages/add-asset/index.wxss'])assertTypographyUnchanged(p);
 const before=JSON.parse(read('docs/ux-polish-typography-before.json')),after=require('../tools/ux-polish-inventory.cjs').inventory();
 for(const [key,value] of Object.entries(before.tokens))assert.equal(after.tokens[key],value,key);
 const history=require('./font-size-compat.cjs').stripPresentation('miniprogram/pages/sell-history/index.wxml',read('miniprogram/pages/sell-history/index.wxml')).replace('{{ready && view}}','{{view}}');
 assert.equal(require('crypto').createHash('sha256').update(history.replace(/\n/g,'\r\n')).digest('hex').toUpperCase(),baseline.projectFiles.find(f=>f.path==='miniprogram/pages/sell-history/index.wxml').hash);
});
for(const route of ['home','cleared-assets'])for(const inspect of [false,true])await test(`Batch02 ${route} card event → matching Sell History, inspect=${inspect}, zero writes`,()=>{
 const h=harness(route),e=mixed(h.context);h.page.onLoad(inspect?{inspect:'1'}:{});
 if(route==='home')select(h,'CLEARED');
 const displayed=route==='home'?h.page.data.view.clearedCards:h.page.data.view.cards;
 const card=displayed.find(a=>a.id===e.clear),c=component('cleared-asset-card');assert(card);
 const snapshot=JSON.stringify([...h.values]);h.calls.writes=[];
 c.methods.openHistory.call({data:{asset:card},triggerEvent:(name,detail)=>{
  assert.equal(name,'history');h.page[route==='home'?'openClearedHistory':'openHistory']({detail});
 }});
 assert.equal(h.calls.routes.length,1);assert.equal(h.calls.routes[0].url,`/pages/sell-history/index?id=${e.clear}${inspect?'&inspect=1':''}`);
 assert.equal(h.calls.writes.length,0);assert.equal(JSON.stringify([...h.values]),snapshot);
 const history=harness('sell-history','develop',h.values);history.page.onLoad({id:String(e.clear),...(inspect?{inspect:'1'}:{})});
 assert.equal(history.page.data.id,e.clear);assert.equal(history.page.data.view.records.length,1);
 assert.equal(history.page.data.inspect,inspect);assert.equal(history.calls.writes.length,0);assert.equal(JSON.stringify([...history.values]),snapshot);
});
for(const route of ['home','cleared-assets'])await test(`Batch02 ${route} whole-card stale event after rollback refuses navigation and refreshes`,()=>{
 const h=harness(route),e=mixed(h.context);h.page.onLoad();if(route==='home')select(h,'CLEARED');
 const card=(route==='home'?h.page.data.view.clearedCards:h.page.data.view.cards)[0],c=component('cleared-asset-card');
 h.context.assets.rollbackSell(h.context.assets.getState().sellRecords[0].id);const snapshot=JSON.stringify([...h.values]);h.calls.writes=[];
 c.methods.openHistory.call({data:{asset:card},triggerEvent:(name,detail)=>h.page[route==='home'?'openClearedHistory':'openHistory']({detail})});
 assert.equal(h.calls.routes.length,0);assert(h.page.data.actionError.includes('变化'));assert.equal(h.calls.writes.length,0);
 assert.equal((route==='home'?h.page.data.view.clearedCards:h.page.data.view.cards).length,0);assert.equal(JSON.stringify([...h.values]),snapshot);
});
await test('Batch02 Drawer obsolete cleared action does not emit or consume next valid action',()=>{
 const h=harness(),c=component('flutter-drawer'),events=[],i={data:{open:true},triggerEvent:(...args)=>events.push(args)};
 c.methods.action.call(i,{currentTarget:{dataset:{action:'cleared'}}});assert.equal(events.length,0);
 c.methods.action.call(i,{currentTarget:{dataset:{action:'export'}}});assert.deepEqual(events,[['action',{action:'export'}]]);
 assert.equal(h.calls.writes.length,0);assert(!read('miniprogram/components/flutter-drawer/index.wxml').includes('data-action="cleared"'));
});
const report={suite:'UI Optimization Batch 01 + Batch 02 regression',total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/ui-optimization-batch-01-test-results.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({suite:report.suite,total:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
