require('./storage-v2-legacy.cjs');
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.test-build'),results=[];
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),load=p=>require(path.join(build,p+'.js'));
// Parse actual WXML as a tree, rather than exercising unmounted WXS handlers.
const parsed=cp.spawnSync('python',['-c',String.raw`
import json,re,xml.etree.ElementTree as ET
from pathlib import Path
def tree(file):
 s=Path(file).read_text(encoding='utf8'); prefixes=set(re.findall(r'([\w-]+):[\w-]+\s*=',s))
 if 'wx:else' in s: prefixes.add('wx')
 s=re.sub(r'wx:else(?=\s|>)','wx:else=""',s)
 ns=' '.join('xmlns:%s="urn:wxml:%s"'%(p,p) for p in prefixes)
 s=re.sub(r'&(?!amp;|lt;|gt;|apos;|quot;)','&amp;',s)
 def node(e):
  attrs={re.sub(r'^\{urn:wxml:([^}]+)\}',r'\1:',k):v for k,v in e.attrib.items()}
  return dict(tag=e.tag,attrs=attrs,children=[node(c) for c in e])
 return node(ET.fromstring('<root '+ns+'>'+s+'</root>'))
print(json.dumps({k:tree('miniprogram/'+v+'/index.wxml') for k,v in {'home':'pages/home','drawer':'components/flutter-drawer'}.items()}))
`],{cwd:root,encoding:'utf8'});
assert.equal(parsed.status,0,parsed.stderr);const trees=JSON.parse(parsed.stdout);
const flatten=n=>[n,...n.children.flatMap(flatten)],nodes=flatten(trees.drawer);
const byClass=c=>nodes.find(n=>(n.attrs.class||'').split(' ').includes(c));
const buttons=nodes.filter(n=>n.tag==='button'&&n.attrs['data-action']);
const mount=flatten(trees.home).find(n=>n.tag==='flutter-drawer');
function liveContract(t){
 const all=flatten(t.drawer),menus=all.filter(n=>n.tag==='button'&&n.attrs['data-action']);
 assert.equal(menus.length,6);for(const b of menus)assert.equal(b.attrs.bindtap,'action');
 assert(!all.some(n=>n.tag==='wxs'));assert(!JSON.stringify(t.drawer).includes('drawerSwipe.'));
 const shell=all.find(n=>n.attrs.class==='drawer'),mask=all.find(n=>n.attrs.class==='drawer-mask');
 assert.equal(shell.children[0].tag,'scroll-view');assert.equal(shell.children[0].attrs['scroll-y'],'{{true}}');
 assert(!Object.keys(shell.attrs).some(k=>/touchmove/.test(k)));
 assert.equal(mask.attrs.catchtouchmove,'preventScroll');for(const e of ['touchstart','touchend','touchcancel'])assert.equal(mask.attrs['catch'+e],undefined);assert.equal(shell.attrs.catchtap,'preventScroll');
 assert.equal(mask.attrs.catchtap,'close');assert.equal(t.home.children[0].tag,'page-meta');
 assert.equal(t.home.children[0].attrs['page-style'],"{{pageScrollLocked ? 'overflow:hidden;position:fixed;top:0;left:0;width:100%;height:100%;' : 'overflow:auto;'}}");
 assert.equal(flatten(t.home).filter(n=>n.tag==='page-meta').length,1);
}
function harness(env='develop',userMode=false,debug=true){
 for(const k of Object.keys(require.cache))if(k.startsWith(build+path.sep))delete require.cache[k];
 const calls={writes:[],reads:[],routes:[],toasts:[],files:[],debug:[],events:[],patches:[],stopped:0};
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:env}}),getWindowInfo:()=>({windowWidth:375,statusBarHeight:24}),
  getStorageSync:k=>{calls.reads.push(k);return '';},setStorageSync:(...a)=>calls.writes.push(a),
  navigateTo:o=>calls.routes.push(o),reLaunch:o=>calls.routes.push(o),showToast:o=>calls.toasts.push(o),stopPullDownRefresh:()=>calls.stopped++,
  chooseMessageFile:o=>{calls.files.push(o);o.fail({errMsg:'cancel'});}};
 console.info=(...a)=>calls.debug.push(a);
 load('services/import-debug').setImportDebugLogging(false);load('services/app-environment').configureUserMode(userMode?{userMode:'1'}:{});
 let pc,dc;global.Page=c=>pc=c;load('pages/home/index');global.Component=c=>dc=c;load('components/flutter-drawer/index');
 let drawer;
 const page={...pc,data:JSON.parse(JSON.stringify(pc.data)),setData(p){
  const old=this.data.drawerOpen;Object.assign(this.data,p);calls.patches.push(p);
  if(drawer&&old!==this.data.drawerOpen){drawer.data.open=this.data.drawerOpen;dc.observers.open.call(drawer);}
 }};
 drawer={...dc.methods,data:{...dc.data,open:false,development:debug},setData(p){Object.assign(this.data,p);},triggerEvent(name,detail){
  calls.events.push({name,detail});const handler=mount.attrs['bind:'+name];assert.equal(typeof page[handler],'function');page[handler]({detail});
 }};
 dc.lifetimes.attached.call(drawer);
 const tap=action=>{const button=buttons.find(b=>b.attrs['data-action']===action);assert(button);drawer[button.attrs.bindtap]({currentTarget:{dataset:{action:button.attrs['data-action']}}});};
 require('./native-drawer-page.cjs').bindNativePage(page);return{page,drawer,dc,calls,tap,maskTap:()=>drawer[byClass('drawer-mask').attrs.catchtap](),touchMask:event=>drawer[byClass('drawer-mask').attrs['catch'+event]]()};
}
const originalInfo=console.info;
const clone=value=>JSON.parse(JSON.stringify(value));
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{console.info=originalInfo;delete global.wx;delete global.Page;delete global.Component;}}
(async()=>{
await test('REAL WXML contract: direct native menu binding, shell/scroll ownership, mask and page-meta',()=>liveContract(trees));
await test('Contract rejects a menu routed through WXS',()=>{const t=clone(trees);flatten(t.drawer).find(n=>n.attrs['data-action']==='settings').attrs.bindtap='{{drawerSwipe.menuTap}}';assert.throws(()=>liveContract(t));});
await test('Contract rejects missing mask touch isolation',()=>{const t=clone(trees);delete flatten(t.drawer).find(n=>n.attrs.class==='drawer-mask').attrs.catchtouchmove;assert.throws(()=>liveContract(t));});
await test('Contract rejects page-meta outside first root node',()=>{const t=clone(trees);t.home.children.reverse();assert.throws(()=>liveContract(t));});
await test('Hamburger uses live Home binding and atomically locks page',()=>{const h=harness();const nav=flatten(trees.home).find(n=>n.tag==='flutter-nav');h.page[nav.attrs['bind:menu']]();assert(h.page.data.drawerOpen);assert(h.page.data.pageScrollLocked);assert.equal(h.calls.patches.length,1);assert.equal(h.calls.patches[0].homeFreezeStyle,'position:fixed;left:0;right:0;width:100%;top:-0px;');});
await test('Mask native tap closes and atomically restores root scrolling',()=>{const h=harness();h.page.openDrawer();h.maskTap();assert(!h.page.data.drawerOpen);assert(!h.page.data.pageScrollLocked);assert.equal(h.calls.events[0].name,'close');});
await test('Settings native menu -> Component -> real Home route, lock restored',()=>{const h=harness();h.page.openDrawer();h.tap('settings');assert.equal(h.calls.routes[0].url,'/pages/settings/index');assert(!h.page.data.drawerOpen);assert(!h.page.data.pageScrollLocked);});
await test('Import native menu reaches existing native chooser, cancel writes nothing',async()=>{const h=harness();h.page.openDrawer();h.tap('import');await new Promise(resolve=>setImmediate(resolve));assert.equal(h.calls.files.length,1);assert.equal(h.calls.files[0].type,'file');assert(!h.page.data.pageScrollLocked);assert(!h.page.data.busy);assert.equal(h.calls.writes.length,0);});
await test('Export native menu closes and routes to read-only Export, zero writes',()=>{const h=harness();h.page.openDrawer();h.tap('export');assert.equal(h.calls.routes[0].url,'/pages/data-safety/index?section=export');assert(!h.page.data.pageScrollLocked);assert.equal(h.calls.writes.length,0);});
await test('Developer Verify menu retains native route and closes',()=>{const h=harness();h.page.openDrawer();h.tap('verify');assert.equal(h.calls.routes[0].url,'/pages/verify/index');assert(!h.page.data.pageScrollLocked);});
await test('Developer transfer menu invokes existing read-only preview',()=>{const h=harness();let preview=0;h.page.previewTransfer=()=>preview++;h.page.openDrawer();h.tap('transfer');assert.equal(preview,1);assert(!h.page.data.pageScrollLocked);assert.equal(h.calls.writes.length,0);});
await test('Release and userMode cannot activate developer menus',()=>{for(const [env,userMode] of [['release',false],['trial',false],['develop',true]]){const h=harness(env,userMode);h.page.openDrawer();h.tap('verify');h.tap('transfer');assert.equal(h.calls.events.length,0);assert.equal(h.calls.routes.length,0);h.tap('settings');assert.equal(h.calls.routes[0].url,'/pages/settings/index');}});
await test('Closing lock is acknowledged on prop change; repeated independent menus work',()=>{const h=harness();for(let n=0;n<12;n++){h.page.openDrawer();h.tap('export');assert(!h.drawer.data.open);assert(!h.page.data.pageScrollLocked);}assert.equal(h.calls.routes.length,12);});
await test('Repeated same tap after close cannot dispatch another action',()=>{const h=harness();h.page.openDrawer();h.tap('export');h.tap('export');assert.equal(h.calls.events.length,1);assert.equal(h.calls.routes.length,1);});
await test('Busy Home cannot open or acquire scroll lock',()=>{const h=harness();h.page.data.busy=true;h.page.openDrawer();assert(!h.page.data.drawerOpen);assert(!h.page.data.pageScrollLocked);assert.equal(h.calls.patches.length,0);});
await test('Home becoming busy after open still acknowledges close, avoiding a stuck pending menu lock',()=>{const h=harness();h.page.openDrawer();h.page.data.busy=true;h.tap('export');assert(!h.page.data.drawerOpen);assert(!h.page.data.pageScrollLocked);assert.equal(h.calls.routes.length,0);h.page.data.busy=false;h.page.openDrawer();h.tap('export');assert.equal(h.calls.routes.length,1);});
await test('Idempotent close also repairs stale scroll-lock state',()=>{const h=harness();h.page.data.pageScrollLocked=true;h.page.closeDrawer();h.page.closeDrawer();assert(!h.page.data.pageScrollLocked);assert.equal(h.calls.patches.length,1);});
await test('Open Drawer prevents pull-down business reload and stops native indicator',()=>{const h=harness();let reloads=0;h.page.reload=()=>reloads++;h.page.openDrawer();h.page.onPullDownRefresh();assert.equal(reloads,0);assert.equal(h.calls.stopped,1);assert(h.page.data.pageScrollLocked);});
await test('Closed Drawer restores original pull-down reload',()=>{const h=harness();let reloads=0;h.page.reload=()=>reloads++;h.page.openDrawer();h.maskTap();h.page.onPullDownRefresh();assert.equal(reloads,1);assert.equal(h.calls.stopped,1);});
await test('Root freeze wiring uses one captured offset, closed pull-down and page-meta remain native',()=>{const h=harness();h.page.data.scrollTop=420;h.page.openDrawer();h.maskTap();assert.equal(h.page.data.scrollTop,420);const meta=trees.home.children[0];assert.deepEqual(Object.keys(meta.attrs),['page-style']);const source=read('miniprogram/pages/home/index.ts');assert(!/pageScrollTo|scrollTop\s*:|onPageScroll/.test(source));assert(!/disableScroll/.test(read('miniprogram/pages/home/index.json')+read('miniprogram/app.json')));assert.equal(JSON.parse(read('miniprogram/pages/home/index.json')).enablePullDownRefresh,true);});
await test('Mask has only tap/move responsibilities; move remains no-op without page writes',()=>{const h=harness();h.page.openDrawer();const patches=h.calls.patches.length;assert.equal(h.touchMask('touchmove'),undefined);assert.equal(h.calls.patches.length,patches);assert.equal(h.calls.events.length,0);assert.equal(h.calls.writes.length,0);});
await test('Native vertical scroll-view has no unconditional touch interceptor',()=>{const scroll=byClass('drawer-scroll');assert.equal(scroll.tag,'scroll-view');assert.equal(scroll.attrs['scroll-y'],'{{true}}');assert(!Object.keys(scroll.attrs).some(k=>/touch/.test(k)));assert(!Object.keys(byClass('drawer').attrs).some(k=>/touch/.test(k)));});
await test('Left/right/cancel cannot interfere with taps while Swipe is disconnected',()=>{assert(!nodes.some(n=>Object.entries(n.attrs).some(([k,v])=>/touch/.test(k)&&v.includes('drawerSwipe'))));const h=harness();h.page.openDrawer();h.tap('settings');assert.equal(h.calls.events.length,1);});
await test('No active touchmove bridge, setData loop, timer or new gesture library',()=>{const source=read('miniprogram/components/flutter-drawer/index.ts');assert(!/touchMove\s*\(|setTimeout|setInterval/.test(source));assert.equal(nodes.filter(n=>/touchmove/.test(JSON.stringify(n.attrs))).length,1);assert.equal(byClass('drawer-mask').attrs.catchtouchmove,'preventScroll');});
await test('Temporary diagnostic records menu/close state only in development',()=>{for(const [env,userMode,prop,enabled] of [['develop',false,true,true],['develop',false,false,false],['develop',true,true,false],['release',false,true,false],['trial',false,true,false],['unknown',false,true,false]]){const h=harness(env,userMode,prop);h.page.openDrawer();h.tap('export');assert.equal(h.calls.debug.length,enabled?1:0);if(enabled){assert.equal(h.calls.debug[0][1],'menu:export');assert.equal(h.calls.debug[0][2].swipe,'suspended');}assert.equal(h.calls.writes.length,0);}});
await test('Native components/resource check and Settings route/static JSON remain valid',()=>{const check=cp.spawnSync('python',['tools/check-ui-resources.py'],{cwd:root,encoding:'utf8'});assert.equal(check.status,0,check.stdout+check.stderr);const config=JSON.parse(read('miniprogram/app.json'));assert(config.pages.includes('pages/settings/index'));for(const p of config.pages)assert(!p.startsWith('/')&&!p.startsWith('./')&&!p.endsWith('.wxml'));JSON.parse(read('miniprogram/pages/settings/index.json'));});
await test('Only authorized presentation wiring changes from repair baseline',()=>{const b=JSON.parse(read('docs/drawer-interaction-baseline.json'));for(const p of b.editable)assert.equal(require('./drawer-interaction-compat.cjs').stripInteraction(p,read(p)),b.before[p].replace(/\r\n/g,'\n'),p);});
await test('Settings/Typography/Reopen/Cleared/Filter/Core/evidence remain byte locked',()=>{const b=JSON.parse(read('docs/drawer-interaction-baseline.json'));for(const f of [...b.production.filter(f=>!b.editable.includes(f.path)),...b.evidence])require('./drawer-revision02-compat.cjs').assertHistorical(f,p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex').toUpperCase());});
const report={suite:'Drawer Interaction Fix - Menu/Scroll wiring (Swipe suspended)',total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results,trueDevice:{menu:'TRUE DEVICE FAIL (pre-fix); RE-REVIEW PENDING',scroll:'TRUE DEVICE FAIL (pre-fix); RE-REVIEW PENDING',swipe:'TRUE DEVICE FAIL; SUSPENDED UNTIL GATES A/B PASS'},limit:'Real WXML parsed and its bound handlers dispatched in a model. Native tap delivery, scroll isolation, pull-down physics and scrollTop preservation still require true-device gates.'};
fs.writeFileSync(path.join(root,'docs/drawer-interaction-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({suite:report.suite,total:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
