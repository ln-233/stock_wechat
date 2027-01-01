require('./storage-v2-legacy.cjs');
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.test-build'),file=p=>path.join(build,p+'.js'),load=p=>require(file(p));
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),results=[];
function fakeClock(){
 const original={set:global.setTimeout,clear:global.clearTimeout},timers=new Map();let time=0,id=0;
 global.setTimeout=(fn,delay)=>{timers.set(++id,{fn,at:time+delay});return id;};global.clearTimeout=id=>timers.delete(id);
 return{advance(ms){const target=time+ms;while(true){const next=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;time=next[1].at;timers.delete(next[0]);next[1].fn();}time=target;},
  get size(){return timers.size;},restore(){global.setTimeout=original.set;global.clearTimeout=original.clear;}};
}
function host(ready=false){return{data:{ready,loading:false,view:ready?{name:'existing'}:null,error:''},patches:[],setData(p){this.patches.push(p);Object.assign(this.data,p);}};}
function harness(route='home'){
 for(const k of Object.keys(require.cache))if(k.startsWith(build+path.sep))delete require.cache[k];
 const values=new Map(),calls={writes:[],routes:[],reads:0,stopped:0,modals:[]};
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:'develop'}}),getStorageSync:k=>{calls.reads++;return values.get(k)||'';},
  setStorageSync:(k,v)=>{calls.writes.push([k,v]);values.set(k,v);},navigateTo:o=>calls.routes.push(o),reLaunch:o=>calls.routes.push(o),
  navigateBack:()=>{},showModal:o=>calls.modals.push(o),showToast:()=>{},showActionSheet:()=>{},stopPullDownRefresh:()=>calls.stopped++};
 let c;global.Page=v=>c=v;load('services/import-debug').setImportDebugLogging(false);load('pages/'+route+'/index');
 const page={...c,data:JSON.parse(JSON.stringify(c.data)),patches:[],setData(p){this.patches.push(p);for(const [k,v] of Object.entries(p)){const parts=k.split('.');let target=this.data;for(const key of parts.slice(0,-1))target=target[key];target[parts.at(-1)]=v;}}};
 require('./native-drawer-page.cjs').bindNativePage(page);return{page,calls,values,context:load('services/ui-context').getUiContext()};
}
function drawer(open=false){let c;global.Component=v=>c=v;delete require.cache[file('components/flutter-drawer/index')];load('components/flutter-drawer/index');
 const events=[],i={data:{...c.data,open},setData(p){Object.assign(this.data,p);},triggerEvent:(...args)=>events.push(args)};return{c,i,events,setOpen(value){i.data.open=value;c.observers.open.call(i);}};
}
function policy(ready=false){const h=host(ready),clock=fakeClock(),{DelayedLoading}=load('ui-adapter/loading-presentation');return{h,clock,p:new DelayedLoading(h)};}
async function test(name,body){try{await body();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{delete global.wx;delete global.Page;delete global.Component;}}
(async()=>{
await test('Original 13 WXSS / 82 rules preserved; approved new Settings/Data Safety styles isolated',()=>{
 const before=JSON.parse(read('docs/ux-polish-typography-before.json')),after=require('../tools/ux-polish-inventory.cjs').inventory();
 const approved='miniprogram/components/cleared-asset-card/index.wxss';
 const project=r=>r.rules.filter(x=>x.path!==approved && x.path!=='miniprogram/pages/settings/index.wxss' && x.path!=='miniprogram/pages/data-safety/index.wxss').map(x=>({path:x.path,selector:x.selector,properties:Object.fromEntries(Object.entries(x.properties).map(([k,v])=>[k,v.resolved]))}));
 assert.equal(before.files.length,13);assert.equal(before.rules.length,82);assert.equal(after.files.length,15);assert.deepEqual(project(after),project(before));
 const cleared=after.rules.filter(x=>x.path===approved),size=selector=>cleared.find(r=>r.selector===selector).properties['font-size'].resolved;
 assert.equal(size('.asset-name'),'34rpx');assert.equal(size('.metric-label'),'24rpx');assert.equal(size('.metric-value'),'28rpx');
 assert.equal(size('.metric-profit .metric-value'),'32rpx');assert.equal(size('.metric-date .metric-value'),'24rpx');
});
await test('Ten semantic typography levels have active tokens; no raw font size/weight/line-height outside tokens',()=>{
 const s=read('miniprogram/styles/tokens.wxss');for(const name of ['display','navigation-title','section-title','card-title','body','primary-value','label','caption','button','chip'])assert(s.includes('--type-'+name+':'));
 const inv=require('../tools/ux-polish-inventory.cjs').inventory();for(const r of inv.rules)for(const p of Object.values(r.properties)){assert(p.value.startsWith('var(--type-'),r.path+' '+r.selector);assert(!p.resolved.includes('UNRESOLVED'));}
});
await test('System font fallback unchanged; no font files/downloads; no new numeric feature usage',()=>{
 const before=JSON.parse(read('docs/ux-polish-typography-before.json')),after=require('../tools/ux-polish-inventory.cjs').inventory();
 assert.deepEqual(after.frequencies['font-family'],before.frequencies['font-family']);
 const baseline=JSON.parse(read('docs/ux-polish-baseline.json'));for(const f of before.files){const source=read(f.path);assert(!/@font-face|https?:|url\(/.test(source));
 const old=baseline.projectFiles.find(x=>x.path===f.path);assert(old);}
 assert.equal(after.tokens['--type-family-system'],'-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif');
 assert.equal(before.tokens['--font-nav'],after.tokens['--font-nav']);assert.equal(after.tokens['--type-navigation-title'],'var(--font-nav)');
});
await test('Drawer stays mounted, opens by class and closes by transform/opacity with delayed visibility',()=>{
 const w=read('miniprogram/components/flutter-drawer/index.wxml'),s=read('miniprogram/components/flutter-drawer/index.wxss');
 assert(!w.includes('wx:if="{{open}}"'));assert(w.includes("open ? 'is-open'"));assert(w.includes('aria-hidden="{{!open}}"'));
 assert(s.includes('translate3d(-100%,0,0)'));assert(s.includes('translate3d(0,0,0)'));
 assert(s.includes('transition:transform 220ms'));assert(s.includes('transition:opacity 200ms'));
 assert(s.includes('visibility:hidden;pointer-events:none'));assert(s.includes('transition:visibility 0s linear 220ms'));
 assert(s.includes('visibility:visible;pointer-events:auto;transition-delay:0s'));
 assert(!/transition:\s*(?:all|width|left|margin)|scale\(|rotate|blur\(|setTimeout/.test(s));
});
await test('Drawer open/close property controls presentation with no timer or Storage write',()=>{
 const h=harness(),d=drawer(),clock=fakeClock();try{d.setOpen(true);assert(d.i.data.open);d.setOpen(false);assert(!d.i.data.open);assert.equal(clock.size,0);assert.equal(h.calls.writes.length,0);}finally{clock.restore();}
});
await test('Mask close emits once; repeated close is ignored until prop acknowledgement',()=>{
 harness();const d=drawer(true);d.c.methods.close.call(d.i);d.c.methods.close.call(d.i);assert.deepEqual(d.events,[['close']]);
 d.setOpen(false);d.c.methods.close.call(d.i);assert.equal(d.events.length,1);d.setOpen(true);d.c.methods.close.call(d.i);assert.equal(d.events.length,2);
});
await test('Menu emits once during animation and preserves action payload/native scroll-view',()=>{
 harness();const d=drawer(true),event={currentTarget:{dataset:{action:'import'}}};d.c.methods.action.call(d.i,event);d.c.methods.action.call(d.i,event);d.c.methods.close.call(d.i);
 assert.deepEqual(d.events,[['action',{action:'import'}]]);d.setOpen(false);d.c.methods.action.call(d.i,event);assert.equal(d.events.length,1);
 assert(read('miniprogram/components/flutter-drawer/index.wxml').includes('scroll-y="{{true}}"'));assert.equal(d.c.methods.preventScroll.call(d.i),undefined);
});
await test('Rapid reopening follows latest open prop; late repeated clicks do not corrupt state',()=>{
 harness();const d=drawer(true);for(let n=0;n<3;n++){d.c.methods.close.call(d.i);d.setOpen(false);d.setOpen(true);}
 assert(d.i.data.open);assert.equal(d.events.length,3);d.c.methods.action.call(d.i,{currentTarget:{dataset:{action:'import'}}});assert.equal(d.events.at(-1)[1].action,'import');
});
await test('Home repeated hamburger/mask requests do not issue duplicate setData or writes',()=>{
 const h=harness();h.page.openDrawer();h.page.openDrawer();assert.equal(h.page.patches.length,1);assert(h.page.data.drawerOpen);
 h.page.closeDrawer();h.page.closeDrawer();assert.equal(h.page.patches.length,2);assert(!h.page.data.drawerOpen);assert.equal(h.calls.writes.length,0);
});
await test('Drawer exact approved motions allowed; unrelated offsets still rejected',()=>{
 const {scan}=require('../tools/ui-system-rules.cjs'),config=require('../tools/ui-icon-config.cjs');
 assert.deepEqual(scan({'miniprogram/components/flutter-drawer/index.wxss':'.drawer{transform:translate3d(-100%,0,0)}'},config),[]);
 assert(scan({'miniprogram/components/flutter-drawer/index.wxss':'.icon{transform:translate3d(-100%,0,0)}'},config).length);
 assert(scan({'page.wxss':'.drawer{transform:translate3d(-100%,0,0)}'},config).length);
});
await test('Threshold is exactly one shared 150ms UI constant',()=>{assert.equal(load('ui-adapter/loading-presentation').FAST_LOAD_THRESHOLD_MS,150);for(const p of ['home','asset-detail','sell-history','cleared-assets','verify'])assert(read('miniprogram/pages/'+p+'/index.ts').includes('loading-presentation'));});
await test('<150ms completion never shows Loading; no artificial minimum duration',()=>{
 const {h,clock,p}=policy();try{const request=p.begin();clock.advance(149);assert(!h.data.loading);p.success(request,{view:{id:1}});clock.advance(1000);
 assert(h.data.ready);assert(!h.data.loading);assert(h.patches.every(v=>v.loading!==true));assert.equal(clock.size,0);}finally{clock.restore();}
});
await test('Pending first load shows existing loading state only at 150ms, then direct content',()=>{
 const {h,clock,p}=policy();try{const request=p.begin();clock.advance(149);assert(!h.data.loading);assert(!h.data.ready);clock.advance(1);assert(h.data.loading);assert(!h.data.ready);
 p.success(request,{view:{id:1}});assert(h.data.ready);assert(!h.data.loading);assert.equal(clock.size,0);}finally{clock.restore();}
});
await test('Existing data refresh remains visible even beyond threshold',()=>{
 const {h,clock,p}=policy(true);try{const view=h.data.view,request=p.begin();clock.advance(1000);assert(h.data.ready);assert.equal(h.data.view,view);assert(!h.data.loading);assert.equal(clock.size,0);
 p.success(request,{view:{name:'fresh'}});assert.equal(h.data.view.name,'fresh');assert(h.patches.every(v=>v.loading!==true));}finally{clock.restore();}
});
await test('Initial failure shows error, not fake empty; retry completes normally',()=>{
 const {h,clock,p}=policy();try{const request=p.begin();clock.advance(160);p.failure(request,{error:'读取失败'});assert(!h.data.ready);assert(!h.data.loading);assert.equal(h.data.view,null);assert.equal(h.data.error,'读取失败');
 const retry=p.begin();p.success(retry,{view:{empty:true}});assert(h.data.ready);assert.equal(h.data.error,'');assert(h.data.view.empty);assert.equal(clock.size,0);}finally{clock.restore();}
});
await test('Refresh failure preserves last valid data with visible error',()=>{
 const {h,clock,p}=policy(true);try{const view=h.data.view,request=p.begin();p.failure(request,{error:'读取失败'});assert(h.data.ready);assert.equal(h.data.view,view);assert.equal(h.data.error,'读取失败');assert(!h.data.loading);}finally{clock.restore();}
});
await test('New request invalidates stale completion and owns exactly one timer',()=>{
 const {h,clock,p}=policy();try{const old=p.begin(),current=p.begin();assert.equal(clock.size,1);assert(!p.success(old,{view:{id:'old'}}));assert(!p.failure(old,{error:'stale'}));
 clock.advance(150);assert(h.data.loading);p.success(current,{view:{id:'current'}});assert.equal(h.data.view.id,'current');assert.equal(clock.size,0);}finally{clock.restore();}
});
await test('Unload cancels timers and ignores late completion; cannot restart disposed instance',()=>{
 const {h,clock,p}=policy();try{const request=p.begin();p.dispose();clock.advance(1000);assert.equal(h.patches.length,0);assert.equal(clock.size,0);assert(!p.success(request,{view:{id:1}}));assert.equal(p.begin(),undefined);}finally{clock.restore();}
});
for(const route of ['home','asset-detail','sell-history','cleared-assets','verify'])await test(route+': initial shell then synchronous local content without loading flash/write',()=>{
 const h=harness(route),clock=fakeClock();try{
 assert(!h.page.data.loading);assert(!h.page.data.ready);assert(read('miniprogram/pages/'+route+'/index.wxml').includes('ready'));
 const id=h.context.assets.createAsset('示例');h.calls.writes=[];const before=JSON.stringify([...h.values]);h.page.onLoad({id:String(id),inspect:'1'});
 assert(h.page.data.ready);assert(h.page.patches.every(p=>p.loading!==true));assert(!h.page.data.loading);clock.advance(500);assert(!h.page.data.loading);assert.equal(clock.size,0);
 assert.equal(h.calls.writes.length,0);assert.equal(JSON.stringify([...h.values]),before);
 }finally{clock.restore();}
});
await test('Home onShow/pull down keep content ready and never toggle Loading',()=>{
 const h=harness(),id=h.context.assets.createAsset('示例');h.page.onLoad();h.page.setData({filter:'WATCHING'});h.page.patches=[];h.calls.writes=[];h.page.onShow();h.page.onPullDownRefresh();
 assert(h.page.data.ready);assert.equal(h.page.data.filter,'WATCHING');assert.equal(h.page.data.view.cards[0].id,id);assert(h.page.patches.every(p=>p.loading!==true&&p.ready!==false));assert.equal(h.calls.stopped,1);assert.equal(h.calls.writes.length,0);
});
await test('Page initial read failure never exposes seeded Home empty VM; retry recovers',()=>{
 const h=harness(),getter=global.wx.getStorageSync;global.wx.getStorageSync=()=>{throw Error('broken read');};h.page.onLoad();assert(!h.page.data.ready);assert(!h.page.data.loading);assert(h.page.data.error.includes('broken read'));
 global.wx.getStorageSync=getter;h.page.reload();assert(h.page.data.ready);assert(h.page.data.view.empty);assert.equal(h.page.data.error,'');assert.equal(h.calls.writes.length,0);
});
await test('Page refresh failure retains last valid Home view',()=>{
 const h=harness();h.context.assets.createAsset('示例');h.page.onLoad();const view=h.page.data.view;global.wx.getStorageSync=()=>{throw Error('refresh failed');};h.page.onShow();
 assert(h.page.data.ready);assert.equal(h.page.data.view,view);assert(h.page.data.error.includes('refresh failed'));assert(!h.page.data.loading);
});
await test('All reading pages stop UI reads/timers after unload',()=>{
 for(const route of ['home','asset-detail','sell-history','cleared-assets','verify']){
 const h=harness(route);h.page.onUnload();const before=h.calls.reads;h.page.reload();assert.equal(h.calls.reads,before);assert.equal(h.calls.writes.length,0);}
});
await test('Add has no content loader; operation button busy/duplicate guards and native navigation preserved',()=>{
 const add=harness('add-asset');assert(!Object.hasOwn(add.page.data,'loading'));assert(read('miniprogram/pages/add-asset/index.wxml').includes('loading="{{saving}}"'));
 const detail=read('miniprogram/pages/asset-detail/index.wxml');assert(detail.includes('loading="{{saving}}"'));assert(detail.includes('disabled="{{saving}}"'));
 assert(read('miniprogram/pages/asset-detail/index.ts').includes('if (!form || this.data.saving) return;'));
 const app=JSON.parse(read('miniprogram/app.json'));assert.equal(app.pages.length,8);assert(!app.pages.some(p=>/loading|skeleton/.test(p)));
});
await test('Static WXML/resource/events validation passes after readiness guards and mounted Drawer',()=>{
 const run=require('child_process').spawnSync('python',['tools/check-ui-resources.py'],{cwd:root,encoding:'utf8'});assert.equal(run.status,0,run.stdout+run.stderr);
 const report=JSON.parse(read('docs/phase2a-resource-check.json'));assert.equal(report.wxmlFiles,13);
});
await test('Frozen services/Domain/Repository/Storage/CSV/VM and approved images byte unchanged',()=>{
 const baseline=JSON.parse(read('docs/ux-polish-baseline.json'));for(const f of baseline.protectedFiles){const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.path))).digest('hex').toUpperCase();assert.equal(hash,f.hash,f.path);}
 const before=JSON.parse(read('docs/ux-polish-typography-before.json')),after=require('../tools/ux-polish-inventory.cjs').inventory();for(const [key,value] of Object.entries(before.tokens))assert.equal(after.tokens[key],value,key);
});
const report={suite:'UX Polish Addendum',total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/ux-polish-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({suite:report.suite,total:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
