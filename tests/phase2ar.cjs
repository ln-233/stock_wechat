require('./storage-v2-legacy.cjs');
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),file=p=>path.join(root,'.test-build',p+'.js');
const {navigationLayout,readNavigationLayout}=require(file('ui-adapter/navigation-layout'));
const results=[];
async function test(name,body){try{await body();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{delete global.wx;delete global.Page;delete global.Component;}}
function component(name){let config;global.Component=c=>config=c;delete require.cache[file(name)];require(file(name));return config;}
function home(){
 const values=new Map(),routes=[],toasts=[];
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),getStorageSync:k=>values.get(k),setStorageSync:(k,v)=>values.set(k,v),navigateTo:o=>routes.push(o),showToast:o=>toasts.push(o)};
 let config;global.Page=c=>config=c;delete require.cache[file('services/ui-context')];delete require.cache[file('pages/home/index')];require(file('pages/home/index'));
 return {page:require('./native-drawer-page.cjs').bindNativePage({...config,data:JSON.parse(JSON.stringify(config.data)),setData(v){Object.assign(this.data,v);}}),values,routes,toasts};
}
(async()=>{
await test('320/375/430 宽度导航避让胶囊，保留安全区和可见标题',()=>{
 for(const width of [320,375,430]){
  const capsule={left:width-87,right:width-7,top:52,bottom:84,height:32,width:80};
  const l=navigationLayout(width,44,capsule,true);
  assert.equal(l.statusHeight,44);assert(l.totalHeight>=100);
  assert(l.actionLeft+44<capsule.left);
  assert(l.titleCenter-width*38/750*2>52);
  assert(l.titleCenter+width*38/750*2<=l.actionLeft-8+1e-9);
  assert.equal(navigationLayout(width,44,capsule,false).titleCenter,width/2);
 }
});
await test('导航 API 缺失/胶囊零值/异常位置时有限尺寸回退',()=>{
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),};const fallback=readNavigationLayout();assert.equal(fallback.totalHeight,80);
 for(const bad of [{left:0,right:0,top:0,height:0},{left:288,right:368,top:Infinity,height:32},{left:288,right:368,top:2000,height:32}]){
  const l=navigationLayout(375,24,bad);assert.deepEqual(l,fallback);
 }
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),getWindowInfo:()=>({windowWidth:NaN,statusBarHeight:-1}),getMenuButtonBoundingClientRect:()=>{throw Error('not ready');}};
 assert.deepEqual(readNavigationLayout(),fallback);
});
await test('原生导航事件与 busy 防重复，首次/窗口变化仅更新布局',()=>{
 const c=component('components/flutter-nav/index'),events=[],patches=[];
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),getWindowInfo:()=>({windowWidth:375,statusBarHeight:44}),getMenuButtonBoundingClientRect:()=>({left:288,right:368,top:52,bottom:84,height:32,width:80})};
 const i={data:{refresh:true,back:false,busy:false},setData(v){patches.push(v);Object.assign(this.data,v);},triggerEvent:(name)=>events.push(name)};
 c.lifetimes.attached.call(i);assert.deepEqual(Object.keys(patches[0]),['layout']);assert.equal(i.data.layout.statusHeight,44);
 c.methods.leftTap.call(i);c.methods.refreshTap.call(i);i.data.back=true;c.methods.leftTap.call(i);
 assert.deepEqual(events,['menu','refresh','back']);i.data.busy=true;c.methods.leftTap.call(i);c.methods.refreshTap.call(i);assert.equal(events.length,3);
 c.pageLifetimes.resize.call(i);assert.equal(patches.length,2);
});
await test('侧栏关闭/选择触发独立事件，不写 Storage',()=>{
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:'develop'}})};
 const c=component('components/flutter-drawer/index'),events=[];
 const i={data:{...c.data,open:true},setData(p){Object.assign(this.data,p);},triggerEvent:(name,detail)=>events.push({name,detail})};
 c.methods.close.call(i);c.observers.open.call(i);c.methods.action.call(i,{currentTarget:{dataset:{action:'transfer'}}});
 assert.deepEqual(events,[{name:'close',detail:undefined},{name:'action',detail:{action:'transfer'}}]);
 assert.equal(c.methods.preventScroll.call(i),undefined);
});
await test('汉堡侧栏开关及 CSV 验收/导出入口保持原接线',()=>{
 const h=home();h.page.onShow();const before=[...h.values];
 h.page.openDrawer();assert(h.page.data.drawerOpen);h.page.closeDrawer();assert(!h.page.data.drawerOpen);
 h.page.setData({busy:true});h.page.openDrawer();assert(!h.page.data.drawerOpen);h.page.setData({busy:false});
 h.page.openDrawer();h.page.drawerAction({detail:{action:'verify'}});assert(!h.page.data.drawerOpen);assert.equal(h.routes[0].url,'/pages/verify/index');
 h.page.drawerAction({detail:{action:'export'}});assert.equal(h.routes[1].url,'/pages/data-safety/index?section=export');assert.equal(h.toasts.length,0);assert.deepEqual([...h.values],before);
});
await test('侧栏数据迁移仍只预览，关闭预览不写正式区',()=>{
 const h=home();
 const {AssetRepository}=require(file('repositories/asset-repository')),{SnapshotStorage}=require(file('storage/snapshot')),{AssetService}=require(file('services/asset-service'));
 const source=new AssetService(new AssetRepository(new SnapshotStorage({get:k=>h.values.get(k),set:(k,v)=>h.values.set(k,v)},'stock.wechat.phase1.verify')));
 source.createAsset('已验证数据');const before=[...h.values];
 h.page.openDrawer();h.page.drawerAction({detail:{action:'transfer'}});assert(!h.page.data.drawerOpen);assert(h.page.data.transferPreview);
 assert.deepEqual([...h.values],before);h.page.cancelTransfer();assert.equal(h.page.data.transferPreview,null);assert.deepEqual([...h.values],before);
});
const report={total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/phase2ar-ui-test-results.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({phase:'2A-R',total:report.total,passed:report.passed,failed:report.failed}));
if(report.failed)process.exitCode=1;
})();
