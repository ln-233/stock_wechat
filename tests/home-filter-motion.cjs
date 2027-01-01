require('./storage-v2-legacy.cjs');
const assert=require('assert/strict'),fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const {fixture,cleanup,trees,flat,read,root}=require('./drawer-revision02-fixture.cjs');
const {stripMotion}=require('./overview-motion-compat.cjs');
const baseline=JSON.parse(read('docs/home-filter-motion-baseline.json'));
const home='miniprogram/pages/home/index',wxml=read(home+'.wxml'),css=read(home+'.wxss');
const filters=['CURRENT','HOLDING','WATCHING','CLEARED'],nodes=flat(trees.home);
const metrics=nodes.find(n=>n.attrs.class==='overview-metrics');
const indicator=metrics.children.find(n=>n.attrs.class==='selection-indicator indicator-{{filter}}');
const items=metrics.children.filter(n=>n.tag==='button');
const rule=selector=>{const found=[...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)].find(m=>m[1].trim()===selector);assert(found,selector);return Object.fromEntries(found[2].split(';').filter(Boolean).map(v=>{const at=v.indexOf(':');return [v.slice(0,at),v.slice(at+1)];}));};
const baseRule=rule('.selection-indicator');
function position(filter){
 const transform=rule('.selection-indicator.indicator-'+filter).transform;
 if(transform==='translate3d(0,0,0)')return {index:0,percent:0,gap:0};
 const parsed=transform.match(/^translate3d\(calc\((\d+)% \+ (\d+)rpx\),0,0\)$/);assert(parsed,transform);
 return {index:Number(parsed[1])/100,percent:Number(parsed[1]),gap:Number(parsed[2])};
}
const tap=(h,filter)=>h.page.selectFilter({currentTarget:{dataset:{filter}}});
const snapshot=h=>JSON.stringify([...h.values]);
function mixed(){
 const h=fixture(),a=h.context.assets,date='2026.10.01';
 const holding=a.createAsset('持仓'),watching=a.createAsset('关注'),cleared=a.createAsset('清仓');
 a.addBuy(holding,date,10,100);const buy=a.addBuy(cleared,date,5,30);a.sell(buy,date,7,30);
 h.page.onLoad();h.calls.writes=[];h.calls.patches=[];
 return {...h,ids:{CURRENT:[holding,watching],HOLDING:[holding],WATCHING:[watching],CLEARED:[cleared]}};
}
const results=[];
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});console.error(name,e.stack);}finally{cleanup();}}
(async()=>{
await test('Four native buttons retain tap targets, order, labels, values and aria-pressed',()=>{
 assert.equal(items.length,4);assert.deepEqual(items.map(n=>n.attrs['data-filter']),filters);
 for(const [i,n] of items.entries()){
  assert.equal(n.attrs.bindtap,'selectFilter');assert.equal(n.attrs['aria-pressed'],`{{filter === '${filters[i]}'}}`);
  assert(n.attrs['aria-label']);assert.equal(n.children.filter(c=>c.tag==='image').length,1);
  assert.equal(n.children.filter(c=>c.attrs.class==='overview-label').length,1);
  assert.equal(n.children.filter(c=>c.attrs.class==='overview-number').length,1);
 }
});
await test('One persistent decorative indicator belongs to the existing metrics container',()=>{
 assert(indicator);assert.equal((wxml.match(/class="selection-indicator/g)||[]).length,1);
 assert.equal(indicator.attrs['aria-hidden'],'{{true}}');assert(!Object.keys(indicator.attrs).some(k=>/wx:if|bind|catch|role|tabindex|aria-pressed/.test(k)));
});
await test('Indicator cannot consume taps or cover item content',()=>{
 assert.equal(baseRule['pointer-events'],'none');assert.equal(baseRule['z-index'],'0');
 assert.equal(rule('.overview-metric,.overview-divider')['z-index'],'1');
});
for(const [index,filter] of filters.entries())await test(filter+' maps to visual index '+index,()=>{
 assert.deepEqual(position(filter),{index,percent:index*100,gap:index});
 const h=mixed();tap(h,filter);assert.equal(h.page.data.filter,filter);
 assert.deepEqual((filter==='CLEARED'?h.page.data.view.clearedCards:h.page.data.view.cards).map(a=>a.id),h.ids[filter]);
});
await test('Motion uses only translate3d transform, 180ms and the approved ease-out curve',()=>{
 assert.equal(baseRule.transition,'transform 180ms cubic-bezier(.2,.8,.2,1)');
 assert.equal(baseRule.transform,'translate3d(0,0,0)');for(const f of filters)assert(rule('.selection-indicator.indicator-'+f).transform.startsWith('translate3d('));
});
await test('No scale or typography size/layout animation is introduced',()=>{
 assert(!/scale\(|zoom\s*:/.test(css));assert(!/font-size|font-weight|line-height/.test(css.slice(css.indexOf('.selection-indicator{'))));
});
await test('No bounce, spring, keyframes, WXS, Canvas or animation API',()=>{
 const added=wxml.replace(stripMotion(home+'.wxml',wxml),'');
 assert(!/spring|bounce|@keyframes|animation:/.test(css));assert(!/<wxs|<canvas/.test(added));
 assert.equal(read(home+'.ts').includes('createAnimation'),false);
});
await test('Width and left are static geometry; transition never animates layout',()=>{
 assert.equal(baseRule.position,'absolute');assert.equal(baseRule.left,'0');assert.equal(baseRule.width,'calc(25% - .75rpx)');
 assert.equal(baseRule.top,'0');assert.equal(baseRule.bottom,'0');assert.equal(baseRule.transition.split(' ')[0],'transform');
 for(const f of filters)assert.deepEqual(Object.keys(rule('.selection-indicator.indicator-'+f)),['transform']);
});
await test('First/new Home render is CURRENT at zero offset with no entrance scheduling',()=>{
 const h=fixture();assert.equal(h.page.data.filter,'CURRENT');h.page.onLoad();assert.equal(h.page.data.filter,'CURRENT');
 assert.equal(position(h.page.data.filter).index,0);assert.equal(baseRule.transform,rule('.selection-indicator.indicator-CURRENT').transform);
 tap(h,'CLEARED');cleanup();const fresh=fixture();fresh.page.onLoad();assert.equal(fresh.page.data.filter,'CURRENT');
});
await test('Rapid CURRENT → CLEARED → HOLDING immediately resolves to latest data and indicator index',()=>{
 const h=mixed(),before=snapshot(h);for(const f of ['CURRENT','CLEARED','HOLDING']){tap(h,f);assert.equal(h.page.data.view.filter,f);assert.equal(position(h.page.data.filter).index,filters.indexOf(f));}
 assert.equal(h.page.data.filter,'HOLDING');assert.deepEqual(h.page.data.view.cards.map(a=>a.id),h.ids.HOLDING);
 assert.equal(h.calls.patches.filter(p=>'filter' in p).length,3);assert.equal(h.calls.writes.length,0);assert.equal(snapshot(h),before);
});
await test('Filter semantics remain identical, no navigation, Storage write or revision change',()=>{
 const h=mixed(),before=snapshot(h),state=h.context.repository.loadState();
 for(const f of filters){tap(h,f);assert.deepEqual(h.page.data.view,h.context.ui.home(f));}
 assert.equal(snapshot(h),before);assert.equal(h.context.repository.loadState().metadata.revision,state.metadata.revision);
 assert.equal(h.calls.routes.length,0);assert.equal(h.calls.writes.length,0);
 const patchCount=h.calls.patches.length;tap(h,'UNKNOWN');assert.equal(h.calls.patches.length,patchCount);
});
await test('onShow, reload and pull-down retain filter without indicator remount/state update',()=>{
 const h=mixed();tap(h,'WATCHING');h.calls.patches=[];h.page.onShow();h.page.reload();h.page.onPullDownRefresh();
 assert.equal(h.page.data.filter,'WATCHING');assert.equal(h.page.data.view.filter,'WATCHING');
 assert(!h.calls.patches.some(p=>'filter' in p));assert(!h.calls.patches.some(p=>p.ready===false));
 assert.equal(h.calls.writes.length,0);assert.equal(h.calls.stopped,1);
});
await test('All four positions align with unchanged flex cells and 1rpx dividers at multiple widths',()=>{
 const gapRpx=Number(rule('.overview-divider').width.replace('rpx',''));
 const widthRule=baseRule.width.match(/^calc\((\d+)% - ([.\d]+)rpx\)$/);assert(widthRule);
 for(const viewport of [320,360,375,390,430,768]){
  const rpx=viewport/750,container=viewport-120*rpx,gap=gapRpx*rpx,cell=(container-3*gap)/4;
  const indicatorWidth=container*Number(widthRule[1])/100-Number(widthRule[2])*rpx;
  assert(Math.abs(indicatorWidth-cell)<1e-9);
  for(const f of filters){const p=position(f),offset=indicatorWidth*p.percent/100+p.gap*rpx;assert(Math.abs(offset-p.index*(cell+gap))<1e-9);assert(offset+indicatorWidth<=container+1e-9);}
 }
});
await test('Approved white translucency, inset border and cell radius are preserved',()=>{
 const old=baseline.before[home+'.wxss'];const selected=old.match(/\.overview-metric\.selected\{([^}]+)\}/)[1];
 for(const key of ['background','box-shadow'])assert(selected.includes(key+':'+baseRule[key]));
 assert.equal(baseRule['border-radius'],'24rpx');assert(!('border' in baseRule));
 assert(!css.includes('.overview-metric.selected{'));
});
await test('Exact motion-only normalization restores both Home files, retaining every other byte',()=>{
 for(const p of baseline.editable)assert.equal(stripMotion(p,read(p)),baseline.before[p],p);
 assert.notEqual(stripMotion(home+'.wxss',css.replace('180ms','181ms')),baseline.before[home+'.wxss']);
 assert.notEqual(stripMotion(home+'.wxml',wxml.replace('aria-label="当前资产"','aria-label="CHANGED"')),baseline.before[home+'.wxml']);
});
await test('Home TS, view models, frozen core, Drawer, fonts, other pages and approved evidence stay byte locked',()=>{
 for(const f of baseline.protectedFiles)require('./phase2da-compat.cjs').assertHistorical(f,p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex').toUpperCase());
 const frozen=JSON.parse(read('docs/phase2a-core-frozen.json'));for(const f of frozen.files)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.path))).digest('hex').toUpperCase(),f.hash,f.path);
});
await test('Package change only adds the filter-motion test; no runtime dependency',()=>{
 const current=JSON.parse(read('package.json'));assert.equal(current.scripts['test:filter-motion'],'npm run build:test && node tests/home-filter-motion.cjs');
 delete current.scripts['test:filter-motion'];delete current.scripts['test:phase2d-a'];assert.deepEqual(current,baseline.packageBefore);
});
await test('WXML, event bindings, routes and native resources pass the static checker',()=>{
 const check=cp.spawnSync('python',['tools/check-ui-resources.py'],{cwd:root,encoding:'utf8'});assert.equal(check.status,0,check.stdout+check.stderr);
});
const report={suite:'Home Overview Filter Motion',total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/home-filter-motion-test-results.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({suite:report.suite,total:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
