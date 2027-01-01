require('./storage-v2-legacy.cjs');
const assert=require('assert/strict'),fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.test-build');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),file=p=>path.join(build,p+'.js'),load=p=>require(file(p));
const results=[],date='2026.09.01',intent=id=>({id:String(id),openBuy:'1',source:'reopen'});
function harness(route='asset-detail',values=new Map(),env='develop'){
 for(const k of Object.keys(require.cache))if(k.startsWith(build+path.sep))delete require.cache[k];
 const calls={routes:[],writes:[],reads:[],backs:0,toasts:[]};
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:env}}),getStorageSync:k=>{calls.reads.push(k);return values.get(k)||'';},
  setStorageSync:(k,v)=>{calls.writes.push([k,v]);values.set(k,v);},navigateTo:o=>calls.routes.push(o),reLaunch:o=>calls.routes.push(o),
  navigateBack:()=>calls.backs++,showToast:o=>calls.toasts.push(o),showActionSheet:()=>{},showModal:()=>{},stopPullDownRefresh:()=>{}};
 load('services/import-debug').setImportDebugLogging(false);let config;global.Page=c=>config=c;load('pages/'+route+'/index');
 const page={...config,data:JSON.parse(JSON.stringify(config.data)),patches:[],setData(p){this.patches.push(p);for(const [k,v]of Object.entries(p)){
  const keys=k.split('.');let target=this.data;for(const key of keys.slice(0,-1))target=target[key];target[keys.at(-1)]=v;}}};
 require('./native-drawer-page.cjs').bindNativePage(page);return{page,calls,values,context:load('services/ui-context').getUiContext()};
}
function cleared(h,name='清仓资产'){
 const id=h.context.assets.createAsset(name),buy=h.context.assets.addBuy(id,date,10,100),sell=h.context.assets.sell(buy,date,12,100);
 return{id,buy,sell};
}
const snapshot=h=>JSON.stringify([...h.values]);
const state=h=>h.context.assets.getState();
function begin(h,id){h.page.onLoad(intent(id));assert.equal(h.page.data.form?.kind,'buy');h.calls.writes=[];return h;}
function fill(h,v={}){for(const [key,value]of Object.entries({price:'8.25',quantity:'40',...v}))h.page.inputField({currentTarget:{dataset:{key}},detail:{value}});h.page.dateField({detail:{value:'2026-09-01'}});}
function reopened(){const h=harness(),a=cleared(h);begin(h,a.id);fill(h);return{h,a,before:state(h),json:snapshot(h)};}
function card(){let config;global.Component=c=>config=c;delete require.cache[file('components/cleared-asset-card/index')];load('components/cleared-asset-card/index');return config;}
function event(id){return{detail:{id}};}
function filter(h,f){h.page.selectFilter({currentTarget:{dataset:{filter:f}}});}
function cardToPage(h,id,action){const c=card();c.methods[action].call({data:{asset:{id}},triggerEvent:(name,detail)=>h.page[name==='reopen'?'reopenCleared':h.page.openClearedHistory?'openClearedHistory':'openHistory']({detail})});}
async function test(name,body){try{await body();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{delete global.wx;delete global.Page;delete global.Component;}}
(async()=>{
const overview=read('miniprogram/pages/home/index.wxml'),css=require('./overview-motion-compat.cjs').stripMotion('miniprogram/pages/home/index.wxss',read('miniprogram/pages/home/index.wxss'));
for(const f of ['CURRENT','HOLDING','WATCHING','CLEARED'])await test(f+' selection uses shared selected class and aria state; no navigation/write',()=>{
 const h=harness('home');cleared(h);h.page.onLoad();h.calls.writes=[];const before=snapshot(h);filter(h,f);
 assert.equal(h.page.data.filter,f);assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);assert.equal(snapshot(h),before);
 const cell=[...overview.matchAll(/<button class="overview-metric[^>]+>/g)].map(m=>m[0]).find(s=>s.includes(`data-filter="${f}"`));
 assert(cell.includes(`filter === '${f}' ? 'selected' : ''`));assert(cell.includes(`aria-pressed="{{filter === '${f}'}}"`));
 assert(css.includes('.overview-metric.selected{background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 2rpx rgba(255,255,255,.65)}'));
});
await test('All four overview cells have identical selected structure, icon/label/value and dividers preserved',()=>{
 const cells=[...overview.matchAll(/<button class="overview-metric[\s\S]*?<\/button>/g)].map(m=>m[0]);assert.equal(cells.length,4);
 for(const s of cells){assert.equal((s.match(/<image/g)||[]).length,1);assert.equal((s.match(/class="overview-label"/g)||[]).length,1);assert.equal((s.match(/class="overview-number"/g)||[]).length,1);}
 const normalize=s=>s.replace(/'CURRENT'|'HOLDING'|'WATCHING'|'CLEARED'/g,"'FILTER'").replace(/data-filter="[^"]+"/g,'data-filter="FILTER"').replace(/aria-label="[^"]+"/g,'aria-label="LABEL"').replace(/<image[^>]+>/g,'<image />').replace(/>[^<]*<\/text>/g,'>VALUE</text>');
 assert(cells.map(normalize).every(s=>s===normalize(cells[0])));assert.equal((overview.match(/class="overview-divider"/g)||[]).length,3);
});
await test('Selected outline has no border box/layout shift/scale; overview dimensions unchanged',()=>{
 const b=JSON.parse(read('docs/ui-optimization-batch-02-revision-01-baseline.json')),old=b.projectFiles.find(f=>f.path==='miniprogram/pages/home/index.wxss');assert(old);
 const selected=css.match(/\.overview-metric\.selected\{([^}]+)\}/)[1];assert(!/padding|margin|height|width|transform|font-size|border:/.test(selected));assert(selected.includes('inset 0 0 0 2rpx'));
 const original=css.replace(/\.overview-metric\.selected\{[^}]+\}/,'.overview-metric.selected{background:rgba(255,255,255,.16)}');
 // apply_patch may normalize the edited final line's LF to CRLF; no other bytes may differ.
 assert([original,original.replace(/\r\n$/,'\n')].some(s=>crypto.createHash('sha256').update(s).digest('hex').toUpperCase()===old.hash));assert(!/scale\(/.test(css));
});
await test('Overview remains one gradient four-column group, no second TabBar or new icons',()=>{
 assert.equal((overview.match(/class="overview-metrics"/g)||[]).length,1);assert(!/tab-bar|tabbar|tab-strip/.test(overview+css));
 assert(css.includes('background:var(--gradient-portfolio)'));for(const icon of ['layers','trend-white','star','archive'])assert(overview.includes(`/assets/icons/${icon}.svg`));
});
await test('Cleared component emits exact ID for reopen only; duplicate names irrelevant',()=>{
 harness();const c=card(),events=[];c.methods.reopen.call({data:{asset:{id:29,name:'同名'}},triggerEvent:(...a)=>events.push(a)});
 assert.deepEqual(events,[['reopen',{id:29}]]);c.methods.reopen.call({data:{asset:{id:0}},triggerEvent:(...a)=>events.push(a)});assert.equal(events.length,1);
});
await test('Native catchtap and hover-stop-propagation isolate reopen button; no footer CTA',()=>{
 const w=read('miniprogram/components/cleared-asset-card/index.wxml');assert(/<button[^>]+catchtap="reopen"[^>]+hover-stop-propagation="{{true}}"/.test(w));
 assert(!/<button[^>]*bindtap=/.test(w));assert(!/view-records|card-actions|semantic="history"/.test(w));assert(w.includes('hover-class="reopen-button-pressed"'));
 assert(w.includes('semantic="add" level="sm" tone="primary"'));const json=JSON.parse(read('miniprogram/components/cleared-asset-card/index.json'));assert.equal(json.usingComponents['app-icon'],'/components/app-icon/index');
});
await test('Card body still emits history only and preserves full root hit area/light feedback',()=>{
 harness();const c=card(),events=[];c.methods.openHistory.call({data:{asset:{id:5}},triggerEvent:(...a)=>events.push(a)});assert.deepEqual(events,[['history',{id:5}]]);
 const w=read('miniprogram/components/cleared-asset-card/index.wxml');assert(/^<view[^>]+bindtap="openHistory"[^>]+hover-class="cleared-card-pressed"/.test(w));
});
for(const route of ['home','cleared-assets'])await test(route+' cleared card → ID reopen route → existing form → one new buy → holding Detail and refreshed lists',()=>{
 const source=harness(route),a=cleared(source);source.page.onLoad();if(route==='home')filter(source,'CLEARED');const before=state(source),json=snapshot(source);source.calls.writes=[];
 cardToPage(source,a.id,'reopen');assert.equal(source.calls.routes.length,1);assert.equal(source.calls.routes[0].url,`/pages/asset-detail/index?id=${a.id}&openBuy=1&source=reopen`);assert.equal(source.calls.writes.length,0);
 const h=harness('asset-detail',source.values);begin(h,a.id);assert.equal(snapshot(h),json);assert.equal(h.page.data.form.title,'添加买入记录');fill(h);h.page.saveForm();
 const after=state(h);assert.equal(after.buyRecords.length,before.buyRecords.length+1);assert.equal(after.stockOverviews.length,before.stockOverviews.length);
 assert.equal(after.buyRecords.at(-1).overviewId,a.id);assert.equal(h.page.data.id,a.id);assert.equal(h.page.data.form,null);assert(h.page.data.view.records.some(b=>b.id===after.buyRecords.at(-1).id));
 assert.equal(h.calls.routes.length,0);assert.equal(h.context.assets.getAssets().find(v=>v.id===a.id).assetStatus,'holding');
 assert.equal(h.context.ui.home('CLEARED').clearedCards.length,0);assert(h.context.ui.home('CURRENT').cards.some(v=>v.id===a.id));assert(h.context.ui.home('HOLDING').cards.some(v=>v.id===a.id));
 assert.deepEqual(after.sellRecords,before.sellRecords);assert.deepEqual(after.parameterRecords,before.parameterRecords);assert.deepEqual(after.buyRecords.slice(0,-1),before.buyRecords);
 const refreshed=harness(route,source.values);refreshed.page.onLoad();if(route==='home')filter(refreshed,'CLEARED');refreshed.page.onShow();
 assert.equal((route==='home'?refreshed.page.data.view.clearedCards:refreshed.page.data.view.cards).length,0);assert.equal(refreshed.calls.writes.length,0);
});
await test('Detail consumes reopen once; cancel/onShow/pull/return never reopen the form',()=>{
 const h=harness(),a=cleared(h);let opens=0;const original=h.page.openForm;h.page.openForm=function(...args){opens++;return original.apply(this,args);};begin(h,a.id);
 assert.equal(opens,1);assert(!h.page.reopenIntent);h.page.closeForm();h.page.onShow();h.page.onPullDownRefresh();assert.equal(opens,1);assert.equal(h.page.data.form,null);
 const next=harness('asset-detail',h.values);next.page.onLoad({id:String(a.id)});assert.equal(next.page.data.form,null);
});
await test('Cancel and native back are zero writes even with a zero-residual active buy needing entry recalculate',()=>{
 const h=harness(),a=cleared(h);h.context.repository.transaction(s=>{const b=s.buyRecords[0];b.dr=0;b.residualQuantity=0;b.sellPrice=999;b.nextBuyPrice=999;});
 const before=snapshot(h),rows=state(h);h.context.detail.enter=()=>{throw Error('reopen must not call entry/recalculate');};begin(h,a.id);fill(h);h.page.closeForm();h.page.onShow();h.page.back();h.page.onUnload();
 assert.equal(snapshot(h),before);assert.equal(h.calls.writes.length,0);assert.equal(h.calls.backs,1);assert.deepEqual(state(h),rows);assert(h.context.history.cleared().cards.some(v=>v.id===a.id));
});
await test('Save delegates to existing Detail.save/addBuy exactly once; no rollback/second overview/parameters/old sells changes',()=>{
 const {h,a,before}=reopened();let buys=0,saves=0;const add=h.context.assets.addBuy.bind(h.context.assets),save=h.context.detail.save.bind(h.context.detail);
 h.context.assets.addBuy=(...args)=>{buys++;assert.equal(args[0],a.id);return add(...args);};h.context.detail.save=(...args)=>{saves++;assert.equal(args[1].kind,'buy');return save(...args);};
 h.context.assets.rollbackSell=()=>{throw Error('must not rollback');};h.context.history.rollback=()=>{throw Error('must not rollback');};
 h.page.saveForm();h.page.saveForm();h.page.onShow();assert.equal(buys,1);assert.equal(saves,1);assert.equal(state(h).metadata.revision,before.metadata.revision+1);
 assert.deepEqual(state(h).sellRecords,before.sellRecords);assert.deepEqual(state(h).parameterRecords,before.parameterRecords);assert.deepEqual(state(h).buyRecords.slice(0,-1),before.buyRecords);
 assert.equal(state(h).stockOverviews.length,before.stockOverviews.length);assert(!h.page.reopenForm);assert.equal(h.page.data.form,null);
});
await test('Reopen save uses current parameters and existing price calculation, no manual status/dr/archived patch',()=>{
 const h=harness(),a=cleared(h);h.context.assets.updateParameters(a.id,10,5);begin(h,a.id);fill(h);const before=state(h);h.page.saveForm();const after=state(h),b=after.buyRecords.at(-1);
 const expected=load('domain/prices').calculatePrices(8.25,date,.10,.95,new Date());assert(Math.abs(b.sellPrice-expected[0])<1e-10);assert(Math.abs(b.nextBuyPrice-expected[1])<1e-10);
 assert.equal(after.stockOverviews[0].dr,before.stockOverviews[0].dr);assert.equal(after.stockOverviews[0].archived,before.stockOverviews[0].archived);
 assert.deepEqual(Object.keys(after.stockOverviews[0]),Object.keys(before.stockOverviews[0]));assert.deepEqual(after.parameterRecords,before.parameterRecords);
 assert(!('status' in after.stockOverviews[0]));assert(!('cleared' in after.stockOverviews[0]));
});
await test('Missing active parameter uses frozen fallback; reopening does not insert a parameter',()=>{
 const h=harness(),a=cleared(h);h.context.repository.transaction(s=>s.parameterRecords.forEach(p=>p.dr=1));const params=state(h).parameterRecords;begin(h,a.id);fill(h);h.page.saveForm();
 assert.deepEqual(state(h).parameterRecords,params);assert.equal(h.page.data.view.annual,'15.0%');assert.equal(h.page.data.view.drop,'3.0%');
});
for(const target of [0,1])await test('Two historical duplicate-name assets reopen independently by overview ID, target '+target,()=>{
 const h=harness(),assets=[cleared(h,'同名资产'),cleared(h,'同名资产')],a=assets[target],other=assets[1-target],before=state(h);
 begin(h,a.id);fill(h);h.page.saveForm();assert.equal(state(h).buyRecords.at(-1).overviewId,a.id);assert.equal(state(h).stockOverviews.length,2);
 assert(h.context.history.cleared().cards.some(v=>v.id===other.id));assert(!h.context.history.cleared().cards.some(v=>v.id===a.id));
 assert.deepEqual(state(h).buyRecords.filter(v=>v.overviewId===other.id),before.buyRecords.filter(v=>v.overviewId===other.id));
 assert.deepEqual(state(h).sellRecords,before.sellRecords);assert.deepEqual(state(h).parameterRecords,before.parameterRecords);
});
for(const route of ['home','cleared-assets'])await test(route+' double-tap routes once; navigation success remains gated until onShow',()=>{
 const h=harness(route),a=cleared(h);h.page.onLoad();h.calls.writes=[];h.page.reopenCleared(event(a.id));h.page.reopenCleared(event(a.id));assert.equal(h.calls.routes.length,1);
 h.page.onShow();h.page.reopenCleared(event(a.id));assert.equal(h.calls.routes.length,2);assert.equal(h.calls.writes.length,0);
});
await test('Double/reentrant buy submit creates only one new lot; saving guard remains shared',()=>{
 const {h,before}=reopened();const original=h.context.detail.save.bind(h.context.detail);let called=0;
 h.context.detail.save=(...args)=>{called++;h.page.saveForm();h.page.closeForm();assert(h.page.data.form);return original(...args);};
 h.page.saveForm();h.page.saveForm();assert.equal(called,1);assert.equal(state(h).buyRecords.length,before.buyRecords.length+1);assert.equal(h.page.data.saving,false);
});
for(const route of ['home','cleared-assets'])for(const reason of ['holding','deleted','archived'])await test(route+' stale '+reason+' card refuses reopen, refreshes current query, zero writes',()=>{
 const h=harness(route),a=cleared(h);h.page.onLoad();if(route==='home')filter(h,'CLEARED');
 if(reason==='holding')h.context.assets.addBuy(a.id,date,3,10);else if(reason==='deleted')h.context.assets.deleteAsset(a.id);else h.context.repository.transaction(s=>s.stockOverviews[0].archived=1);
 const before=snapshot(h);h.calls.writes=[];h.page.reopenCleared(event(a.id));assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);
 assert(h.page.data.actionError.includes('状态已变化'));assert.equal((route==='home'?h.page.data.view.clearedCards:h.page.data.view.cards).length,0);assert.equal(snapshot(h),before);
});
await test('Race after tap/before Detail: now holding refuses auto buy and performs readonly load',()=>{
 const h=harness(),a=cleared(h);h.context.assets.addBuy(a.id,date,3,10);const before=snapshot(h);h.calls.writes=[];h.page.onLoad(intent(a.id));
 h.page.onShow();h.page.onPullDownRefresh();
 assert.equal(h.page.data.form,null);assert(h.page.data.actionError.includes('状态已变化'));assert.equal(h.calls.writes.length,0);assert.equal(snapshot(h),before);assert.equal(h.page.data.view.count,1);
});
await test('Race after form opens/before submit: now holding refuses second buy, no write',()=>{
 const {h,a}=reopened();h.context.assets.addBuy(a.id,date,3,10);const before=snapshot(h);h.calls.writes=[];h.page.saveForm();
 assert(h.page.data.formError.includes('状态已变化'));assert.equal(h.calls.writes.length,0);assert.equal(snapshot(h),before);assert(h.page.data.form);
});
await test('Storage failure keeps existing form input; retry adds exactly one lot with no partial commit',()=>{
 const {h,before,json}=reopened(),set=global.wx.setStorageSync;global.wx.setStorageSync=()=>{throw Error('容量不足');};h.page.saveForm();
 assert.equal(snapshot(h),json);assert(h.page.data.formError.includes('容量不足'));assert.equal(h.page.data.form.values.quantity,'40');assert.equal(h.page.data.saving,false);
 global.wx.setStorageSync=set;h.page.saveForm();h.page.saveForm();assert.equal(state(h).buyRecords.length,before.buyRecords.length+1);assert.equal(state(h).metadata.revision,before.metadata.revision+1);
});
await test('Successful save with failed readback consumes form, no second commit or intent reopen',()=>{
 const {h,before}=reopened(),save=h.context.detail.save.bind(h.context.detail);h.context.detail.save=(...args)=>{save(...args);h.context.detail.read=()=>{throw Error('回读失败');};};
 h.page.saveForm();assert.equal(h.page.data.form,null);assert(h.page.data.actionError.includes('已保存'));h.page.saveForm();h.page.onShow();assert.equal(state(h).buyRecords.length,before.buyRecords.length+1);assert.equal(state(h).metadata.revision,before.metadata.revision+1);
});
for(const route of ['home','cleared-assets'])await test(route+' navigation fail releases gate; callback after unload is ignored',()=>{
 const h=harness(route),a=cleared(h);h.page.onLoad();h.page.reopenCleared(event(a.id));h.calls.routes[0].fail({errMsg:'路由失败'});assert.equal(h.page.data.actionError,'路由失败');
 h.page.reopenCleared(event(a.id));assert.equal(h.calls.routes.length,2);const fail=h.calls.routes[1].fail;h.page.onUnload();const patches=h.page.patches.length;fail({errMsg:'迟到错误'});assert.equal(h.page.patches.length,patches);
});
await test('Read-only reopen propagates inspect and existing save guard rejects all writes',()=>{
 const source=harness('home'),a=cleared(source);source.page.onLoad({inspect:'1'});source.page.reopenCleared(event(a.id));assert(source.calls.routes[0].url.endsWith('&inspect=1'));
 const h=harness('asset-detail',source.values),before=snapshot(h);h.page.onLoad({...intent(a.id),inspect:'1'});fill(h);h.calls.writes=[];h.page.saveForm();
 assert(h.page.data.formError.includes('只读'));h.page.closeForm();assert.equal(snapshot(h),before);assert.equal(h.calls.writes.length,0);
});
await test('Ordinary release reopen works; forged readonly release deep link remains blocked',()=>{
 const h=harness('home',new Map(),'release'),a=cleared(h);h.page.onLoad();h.page.reopenCleared(event(a.id));assert(!h.calls.routes[0].url.includes('inspect'));
 const detail=harness('asset-detail',h.values,'release');begin(detail,a.id);assert.equal(detail.page.data.inspect,false);
 const blocked=harness('asset-detail',h.values,'release'),before=snapshot(blocked);blocked.page.onLoad({...intent(a.id),inspect:'1'});blocked.page.onShow();
 assert.equal(blocked.page.data.form,null);assert.equal(snapshot(blocked),before);assert.equal(blocked.calls.writes.length,0);assert.equal(blocked.calls.routes[0].url,'/pages/home/index');
});
for(const route of ['home','cleared-assets'])await test(route+' invalid overview IDs do not navigate or write',()=>{
 const h=harness(route);h.page.onLoad();h.calls.writes=[];const before=snapshot(h);for(const id of [0,-1,NaN,1.5,999])h.page.reopenCleared(event(id));
 assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);assert.equal(snapshot(h),before);
});
await test('Reopen intent opens only after ready; failed initial read can retry once, then no repeat',()=>{
 const h=harness(),a=cleared(h),getter=global.wx.getStorageSync;global.wx.getStorageSync=()=>{throw Error('读取故障');};h.calls.writes=[];
 h.page.onLoad(intent(a.id));assert(!h.page.data.ready);assert.equal(h.page.data.form,null);assert(h.page.reopenIntent);
 global.wx.getStorageSync=getter;h.page.reload();assert(h.page.data.ready);assert.equal(h.page.data.form.kind,'buy');assert(!h.page.reopenIntent);h.page.closeForm();h.page.reload();assert.equal(h.page.data.form,null);assert.equal(h.calls.writes.length,0);
});
await test('openBuy without source / source without openBuy does not auto-open; no intent persisted',()=>{
 for(const options of [{openBuy:'1'},{source:'reopen'},{openBuy:'0',source:'reopen'}]){const h=harness(),a=cleared(h);h.page.onLoad({id:String(a.id),...options});assert.equal(h.page.data.form,null);assert(!h.page.reopenIntent);assert([...h.values.keys()].every(k=>k.startsWith('stock.wechat.v1')));}
});
for(const [name,values]of [['invalid price',{price:'NaN'}],['zero quantity',{quantity:'0'}],['fraction quantity',{quantity:'1.5'}]])await test('Reopen reuses existing validation: '+name+' zero transaction',()=>{
 const h=harness(),a=cleared(h);begin(h,a.id);fill(h,values);const before=snapshot(h);h.page.saveForm();assert(h.page.data.formError);assert(h.page.data.form);assert.equal(h.calls.writes.length,0);assert.equal(snapshot(h),before);
});
await test('CSV/Storage schema/Frozen Core/all other production/evidence protected hashes unchanged',()=>{
 const baseline=JSON.parse(read('docs/ui-optimization-batch-02-revision-01-baseline.json'));for(const f of baseline.protectedFiles)require('./font-size-compat.cjs').assertHistorical(f,p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex').toUpperCase());
 const frozen=JSON.parse(read('docs/phase2a-core-frozen.json'));for(const f of frozen.files)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.path))).digest('hex').toUpperCase(),f.hash,f.path);
});
await test('No copied buy form, status persistence, rollback, new drawer/motion/loading/token changes',()=>{
 const detail=read('miniprogram/pages/asset-detail/index.ts'),nav=read('miniprogram/ui-adapter/reopen-navigation.ts'),component=read('miniprogram/components/cleared-asset-card/index.ts');
 assert(detail.includes("this.openForm('buy')"));assert(detail.includes('context.detail.save(this.data.id,form)'));
 assert(!/\.addBuy\(|\.rollback|stockName|\.transaction\(/.test(detail+nav+component));assert(!/setStorage|assetStatus\s*=|archived\s*=|\.dr\s*=/.test(detail+nav+component));
 const inv=require('../tools/ux-polish-inventory.cjs').inventory(),before=JSON.parse(read('docs/ux-polish-typography-before.json'));for(const [k,v]of Object.entries(before.tokens))assert.equal(inv.tokens[k],v,k);
});
const report={suite:'UI Optimization Batch02 Revision01',total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/ui-optimization-batch-02-revision-01-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({suite:report.suite,total:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
