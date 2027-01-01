// Real production Page/Context/V2 callbacks plus conditional WXML inspection.
// This is not a native rendering or true-device layout PASS.
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.test-build'),load=p=>require(path.join(build,p+'.js'));
const {FaultStorage}=require('./storage-v2-fault.cjs'),codec=load('storage/snapshot-v2-codec'),{V2_KEYS:K}=codec;
const {emptyState}=load('models/state'),{SnapshotStorage}=load('storage/snapshot'),{AssetRepository}=load('repositories/asset-repository'),{AssetService}=load('services/asset-service');
const {dataSafetyPresentation:present}=load('ui-adapter/data-safety-presentation'),{serializeFlutterCsv,normalizeCsvBusinessState}=load('utils/flutter-csv-export');
const baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/data-safety-ui-baseline.json'),'utf8')),pref='stock.wechat.ui.preferences.v1',results=[];
const clone=value=>JSON.parse(JSON.stringify(value)),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const wxmlTree=JSON.parse(cp.execFileSync('python',['-c',
 "import sys,json,re,xml.etree.ElementTree as E; s=open(sys.argv[1],encoding='utf-8').read(); s=re.sub(r'&(?!amp;|lt;|gt;|apos;|quot;)', '&amp;', s); tree=E.fromstring('<root xmlns:wx=\"wx\" xmlns:bind=\"bind\">'+s+'</root>'); convert=lambda e:dict(tag=e.tag,attrs=e.attrib,text=e.text or '',tail=e.tail or '',children=[convert(c) for c in e]); print(json.dumps(convert(tree)))",path.join(root,'miniprogram/pages/data-safety/index.wxml')],{encoding:'utf8'}));
function evaluate(expr,data){return Function('data','with(data){ return ('+expr+'); }')(data);}
function interpolate(value,data){return value.replace(/{{([\s\S]*?)}}/g,(_,expr)=>String(evaluate(expr,data)??''));}
function render(data,node=wxmlTree){
 if(node.attrs['{wx}if']&& !evaluate(node.attrs['{wx}if'].slice(2,-2),data))return null;
 const attrs={};for(const [key,value] of Object.entries(node.attrs))if(key!=='{wx}if')attrs[key]=interpolate(value,data);
 return {tag:node.tag,attrs,text:interpolate(node.text,data),children:node.children.map(c=>render(data,c)).filter(Boolean)};
}
const flatten=node=>node?[node,...node.children.flatMap(flatten)]:[];
const text=node=>flatten(node).map(n=>n.text.trim()).filter(Boolean).join(' ');
const buttons=page=>flatten(render(page.data)).filter(n=>n.tag==='button').map(n=>({handler:n.attrs.bindtap,label:text(n),attrs:n.attrs}));
const point=page=>flatten(render(page.data)).find(n=>n.attrs.class==='safety-card'&&text(n).includes('本机恢复点'));
const byteHash=value=>crypto.createHash('sha256').update(value).digest('hex').toUpperCase();
function fixture(){const a=new FaultStorage(),assets=new AssetService(new AssetRepository(new SnapshotStorage(a)),()=>new Date(2026,9,4));
 const id=assets.createAsset('测试资产'),buy=assets.addBuy(id,'2026.10.01',10,100);assets.sell(buy,'2026.10.02',12,20);return new Map(a.values);}
function harness(values=fixture(),level=3,options={}){
 for(const key of Object.keys(require.cache))if(key.startsWith(build+path.sep))delete require.cache[key];
 const a=new FaultStorage(values),files=new Map(),calls={modals:[],sheets:[],shares:[],toasts:[]};a.values.set(pref,{version:1,fontSizeLevel:level});
 global.wx={env:{USER_DATA_PATH:'wxfile://usr'},canIUse:()=>true,getAccountInfoSync:()=>({miniProgram:{envVersion:'release'}}),
  getStorageSync:k=>a.get(k)||'',setStorageSync:(k,v)=>a.set(k,v),getStorageInfoSync:()=>a.info(),
  showModal:o=>calls.modals.push(o),showActionSheet:o=>calls.sheets.push(o),showToast:o=>calls.toasts.push(o),shareFileMessage:o=>calls.shares.push(o),chooseMessageFile:o=>calls.picker=o,
  navigateBack:()=>{},reLaunch:()=>{},getFileSystemManager:()=>({accessSync:()=>{},mkdirSync:()=>{},readdir:o=>o.success({files:[...files.keys()].map(p=>p.split('/').at(-1))}),
   unlink:o=>{files.delete(o.filePath);o.success({});},writeFile:o=>{files.set(o.filePath,o.data);o.success({});},readFile:o=>o.success({data:files.get(o.filePath)})})};
 load('ui-adapter/ui-preferences').initializeUiPreferences();const context=load('services/ui-context').getUiContext();context.snapshot.start();
 let config;global.Page=p=>config=p;load('pages/data-safety/index');const page={...config,data:clone(config.data),setData(p){Object.assign(this.data,p);}};
 a.reset();page.onLoad(options);
 return {a,page,context,files,calls,cleanup(){page.onUnload();delete global.Page;delete global.wx;}};
}
function readonly(h,fn){const before=new Map(h.a.values),writes=h.a.ops.filter(o=>o.kind==='set').length;fn();assert.deepEqual(h.a.values,before);assert.equal(h.a.ops.filter(o=>o.kind==='set').length,writes);}
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});}catch(error){results.push({name,status:'FAIL',error:error.stack});console.error(name,error.stack);}}
(async()=>{
const labels={VALID_ACTIVE:'本机数据正常',RECOVERY_REQUIRED:'需要核对本机数据',CONFLICT:'发现多个可用版本',WRITE_LOCKED:'数据暂时只读',MANIFEST_CORRUPTED:'本机数据需要核对',ACTIVE_CORRUPTED:'当前数据需要核对',MIGRATION_REQUIRED:'正在准备本机数据',LEGACY_MODE:'当前处于兼容模式',NO_VALID_STATE:'未找到可用本机数据',MIGRATION_CONFLICT:'旧版与当前数据需要核对',PUBLISH_STATUS_UNKNOWN:'数据保存状态需要重新确认'};
for(const [status,label] of Object.entries(labels))await test('Pure presentation '+status+' has human text and correct disclosure',()=>{
 const p=present(status,'VALID',status!=='VALID_ACTIVE');assert.equal(p.stateLabel,label);assert.equal(p.showDiagnostics,status!=='VALID_ACTIVE');assert(!JSON.stringify(p).includes(status));
});
for(const [status,chip] of [['VALID','可用'],['MISSING','暂无恢复点'],['INVALID','不可用'],['UNAVAILABLE','需核对']])await test('Previous chip '+status+' / no enum leak',()=>{const p=present('VALID_ACTIVE',status);assert.equal(p.chip,chip);assert.equal(p.showDetails,status==='VALID');});
await test('Unknown shared gate overrides WRITE_LOCKED view and missing status stays conservative',()=>{assert.equal(present('WRITE_LOCKED','UNAVAILABLE',true,'PUBLISH_STATUS_UNKNOWN').stateLabel,'数据保存状态需要重新确认');assert(present('','UNAVAILABLE',true).showDiagnostics);});
await test('Normal actual Page shows available chip, human health, details and secondary restore only',()=>{const h=harness();try{
 const tree=point(h.page),visible=text(tree),handlers=buttons(h.page).map(b=>b.handler);assert(visible.includes('本机数据正常'));assert(visible.includes('可用'));assert(visible.includes('查看详情'));assert(visible.includes('恢复上一版本'));
 assert(!/VALID_ACTIVE|RECOVERY_REQUIRED|CONFLICT|WRITE_LOCKED|generation|revision|checksum|slot|pointer|manifest|候选|发布证据/.test(visible));
 assert(!handlers.includes('reconcileSnapshot'));assert(!handlers.includes('selectRecovery'));assert(!handlers.includes('chooseRecoveryCsv'));assert(!handlers.includes('restoreLegacyPrevious'));
 assert(buttons(h.page).find(b=>b.handler==='restorePrevious').attrs.class.includes('point-restore'));assert.equal(h.a.ops.filter(o=>o.kind==='set').length,0);
}finally{h.cleanup();}});
await test('Read-only detail expands only four user counts; toggling never writes',()=>{const h=harness();try{
 const before=point(h.page);assert.equal(flatten(before).filter(n=>n.attrs.class==='summary-label').length,0);readonly(h,()=>h.page.previewPrevious());
 const expanded=point(h.page),labels=flatten(expanded).filter(n=>n.attrs.class==='summary-label').map(n=>text(n));assert.deepEqual(labels,['资产','买入记录','卖出记录','参数记录']);
 assert.equal(buttons(h.page).find(b=>b.handler==='previewPrevious').label,'收起详情');assert(!/generation|revision|checksum|slot|manifest/.test(text(expanded)));
 readonly(h,()=>h.page.previewPrevious());assert.equal(h.page.data.previousExpanded,false);
}finally{h.cleanup();}});
await test('Restore still native Modal, risk moves there, cancel zero business/previous/revision/pref writes',()=>{const h=harness();try{
 readonly(h,()=>h.page.restorePrevious());const modal=h.calls.modals.at(-1);assert.equal(modal.title,'恢复上一版本');assert.equal(modal.confirmText,'确认恢复');assert(modal.content.includes('建议先导出 CSV'));assert(modal.content.includes('旧恢复点可能不再可用'));
 readonly(h,()=>modal.success({confirm:false}));assert(!h.page.data.busy);assert(h.page.data.canRestore);assert.equal(h.calls.toasts.length,0);
}finally{h.cleanup();}});
await test('Restore confirm / reverse restore preserve actual publisher business semantics',()=>{const h=harness();try{
 const before=h.context.repository.loadState(),previous=h.context.snapshot.previous().slot.payload,head=codec.decodePointer(h.a.values.get(K.head));h.page.restorePrevious();h.calls.modals.at(-1).success({confirm:true});
 assert.equal(codec.decodePointer(h.a.values.get(K.head)).generation,head.generation+1);assert.deepEqual(normalizeCsvBusinessState(h.context.repository.loadState()),normalizeCsvBusinessState(previous));
 h.page.restorePrevious();h.calls.modals.at(-1).success({confirm:true});assert.deepEqual(normalizeCsvBusinessState(h.context.repository.loadState()),normalizeCsvBusinessState(before));assert.equal(h.page.data.recoveryUi.stateLabel,'本机数据正常');
}finally{h.cleanup();}});
await test('Healthy initial install without previous remains simple / no restore or diagnostics',()=>{const h=harness(new Map());try{const visible=text(point(h.page));assert(visible.includes('暂无恢复点'));assert(visible.includes('本机数据正常'));assert(!buttons(h.page).some(b=>['restorePrevious','previewPrevious','reconcileSnapshot'].includes(b.handler)));}finally{h.cleanup();}});
await test('Invalid previous with healthy active has unavailable chip, no destructive automatic repair',()=>{const h=harness();try{h.a.values.set(K.B,'invalid previous');const before=new Map(h.a.values);h.page.reload();assert.equal(h.page.data.recoveryUi.chip,'不可用');assert.equal(h.page.data.recoveryUi.stateLabel,'本机数据正常');assert(!buttons(h.page).some(b=>b.handler==='restorePrevious'));assert.deepEqual(h.a.values,before);}finally{h.cleanup();}});
await test('Corrupt Manifest exposes concise human diagnostics / keeps existing version selection',()=>{const h=harness();try{h.context.assets.createAsset('next');h.a.values.set(K.head,'corrupt');const before=new Map(h.a.values);h.page.reload();
 assert.equal(h.page.data.recoveryUi.stateLabel,'本机数据需要核对');assert.equal(h.page.data.recoveryUi.chip,'需核对');const list=buttons(h.page).map(b=>b.handler);assert(list.includes('reconcileSnapshot'));assert(list.includes('selectRecovery'));assert(list.includes('chooseRecoveryCsv'));assert(!list.includes('restorePrevious'));
 assert(!/MANIFEST_CORRUPTED|manifest|候选|发布证据/.test(text(point(h.page))));assert.deepEqual(h.a.values,before);
}finally{h.cleanup();}});
await test('Conflict actual same-generation different content retains readonly version choice',()=>{const h=harness();try{const head=codec.decodePointer(h.a.values.get(K.head)),state=clone(h.context.repository.loadState());state.metadata.nextIds.buyRecords+=4;h.a.values.set(K.B,codec.encodeSlot(codec.makeSlot(state,head.generation,null)));h.page.reload();
 assert.equal(h.page.data.recoveryUi.stateLabel,'发现多个可用版本');assert(buttons(h.page).some(b=>b.handler==='selectRecovery'));assert(!text(point(h.page)).includes('CONFLICT'));
}finally{h.cleanup();}});
await test('Unknown live publish callback renders human uncertainty / reconcile clears diagnostics without replay',()=>{const h=harness();try{h.a.reset(o=>o.kind==='set'&&o.key===K.head?{type:'after'}:null);assert.throws(()=>h.context.assets.createAsset('unknown'));h.a.reset();h.page.reload();assert.equal(h.page.data.recoveryUi.stateLabel,'数据保存状态需要重新确认');assert(h.context.snapshot.writeLocked);
 const before=new Map(h.a.values);readonly(h,()=>h.page.reconcileSnapshot());assert.deepEqual(h.a.values,before);assert.equal(h.page.data.recoveryUi.stateLabel,'本机数据正常');assert(!buttons(h.page).some(b=>b.handler==='reconcileSnapshot'));
}finally{h.cleanup();}});
await test('Unavailable get remains readonly and shows reconcile; no silent missing/initialization',()=>{const h=harness();try{h.a.reset(o=>o.kind==='get'&&o.key===K.head?{type:'before'}:null);const before=new Map(h.a.values);h.page.reload();assert.equal(h.page.data.recoveryUi.stateLabel,'数据暂时只读');assert(buttons(h.page).some(b=>b.handler==='reconcileSnapshot'));assert.deepEqual(h.a.values,before);}finally{h.cleanup();}});
await test('Corrupt active retains precise human state and external recovery without fabricated export',()=>{const h=harness(new Map());try{h.a.values.set(K.A,'bad');h.a.values.set(K.B,'bad');h.page.reload();assert.equal(h.page.data.recoveryUi.stateLabel,'当前数据需要核对');assert(buttons(h.page).some(b=>b.handler==='chooseRecoveryCsv'));assert(!h.page.data.ready);assert(h.page.data.sourceError);}finally{h.cleanup();}});
await test('Both slots invalid / missing Manifest preserves external CSV recovery and no fabricated export',()=>{const h=harness(new Map());try{h.a.values.set(K.A,'bad');h.a.values.set(K.B,'bad');h.a.values.delete(K.head);h.page.reload();assert.equal(h.page.data.recoveryUi.stateLabel,'未找到可用本机数据');assert(buttons(h.page).some(b=>b.handler==='chooseRecoveryCsv'));assert(!h.page.data.ready);assert(h.page.data.sourceError);assert(!buttons(h.page).some(b=>b.handler==='restorePrevious'));}finally{h.cleanup();}});
await test('Invalid legacy current / valid legacy previous keeps existing native recovery confirmation',()=>{const values=fixture();values.set('stock.wechat.v1','bad');const h=harness(values);try{assert(buttons(h.page).some(b=>b.handler==='restoreLegacyPrevious'));readonly(h,()=>h.page.restoreLegacyPrevious());readonly(h,()=>h.calls.modals.at(-1).success({confirm:false}));}finally{h.cleanup();}});
await test('Abnormal native version ActionSheet / Modal cancellation preserves all bytes',()=>{const h=harness();try{h.context.assets.createAsset('next');h.a.values.set(K.head,'bad');h.page.reload();readonly(h,()=>h.page.selectRecovery());const sheet=h.calls.sheets.at(-1);assert(sheet.itemList.length>0);readonly(h,()=>sheet.success({tapIndex:0}));readonly(h,()=>h.calls.modals.at(-1).success({confirm:false}));}finally{h.cleanup();}});
await test('Abnormal external CSV picker cancel is still neutral, same data, no red error',async()=>{const h=harness(new Map());try{h.a.values.set(K.A,'bad');h.a.values.set(K.B,'bad');h.page.reload();const before=new Map(h.a.values),pending=h.page.chooseRecoveryCsv();h.calls.picker.fail({errMsg:'chooseMessageFile:fail cancel'});await pending;assert.equal(h.page.data.error,'');assert(!h.page.data.busy);assert.deepEqual(h.a.values,before);}finally{h.cleanup();}});
await test('External Backup all four counts/primary export/three-file caption survive with simple text',()=>{const h=harness();try{const tree=flatten(render(h.page.data)).find(n=>n.attrs.class==='safety-card'),labels=flatten(tree).filter(n=>n.attrs.class==='summary-label').map(text);assert.deepEqual(labels,['资产','买入记录','卖出记录','参数记录']);assert(text(tree).includes('包含全部资产和历史记录。'));assert(text(tree).includes('本机仅保留最近 3 份'));assert(buttons(h.page).find(b=>b.handler==='generate').attrs.class.includes('primary'));}finally{h.cleanup();}});
await test('Export-only route still hides the entire recovery card',()=>{const h=harness(fixture(),3,{section:'export'});try{assert.equal(point(h.page),undefined);assert.equal(h.page.data.title,'导出 CSV');assert(!buttons(h.page).some(b=>b.handler==='restorePrevious'));}finally{h.cleanup();}});
for(const cancel of ['cancel','canceled','cancelled'])await test('CSV generation/direct TAP/share '+cancel+' remain untouched and zero snapshot writes',async()=>{const h=harness();try{
 const before=new Map(h.a.values);await h.page.generate();assert.equal(h.calls.shares.length,0);const artifact=h.page.artifact;h.a.reset(()=>({type:'before'}));h.page.shareFile();assert.equal(h.calls.shares.length,1);assert.equal(h.a.ops.length,0);h.calls.shares[0].fail({errMsg:'shareFileMessage:fail '+cancel});assert.equal(h.page.data.error,'');assert.equal(h.page.data.exportState,'FILE_GENERATED');assert.equal(h.page.artifact,artifact);
 h.page.shareFile();h.calls.shares[1].success({});assert.equal(h.page.data.exportState,'EXTERNAL_BACKUP_READY');assert.deepEqual(h.a.values,before);
}finally{h.cleanup();}});
for(const level of [1,3,5])await test('Actual font '+level+' presentation + details + cancelled restore change no preference/business bytes',()=>{const h=harness(fixture(),level);try{const before=new Map(h.a.values);assert.equal(h.page.data.fontLevel,level);if(level===3)assert.equal(h.page.data.fontStyle,'');else assert(h.page.data.fontStyle.includes('--type-chip:'));h.page.previewPrevious();h.page.restorePrevious();h.calls.modals.at(-1).success({confirm:false});assert.deepEqual(h.a.values,before);assert.equal(h.page.data.recoveryUi.chip,'可用');}finally{h.cleanup();}});
const css=read('miniprogram/pages/data-safety/index.wxss'),profiles=load('ui-adapter/font-profiles').FONT_PROFILES;
for(const level of [1,3,5])for(const width of [320,375,430])await test('Font '+level+' / '+width+'px static flow budget (native review still pending)',()=>{
 const scale=width/750,available=(750-32*2-28*2-2)*scale,index=level-1,title=profiles['--type-section-title'][index]*5*scale;
 const chip=(profiles['--type-chip'][index]*5+20*2)*scale;assert(title+chip+16*scale<=available);
 for(const label of ['恢复上一版本','重新核对本地数据','核对并恢复旧版上一版本','核对并选择恢复版本','从外部 CSV 核对恢复'])assert((label.length*profiles['--type-button'][index]+40)*scale<=available);
 assert(css.includes('flex-wrap:wrap'));assert(css.includes('max-width:100%'));assert(!/font-size:\s*\d+(?:px|rpx)/.test(css));assert(!/text-overflow:ellipsis|white-space:nowrap|height:\d+px/.test(css));
});
await test('Only page/presentation changes; six Snapshot V2 modules and all other production bytes unchanged',()=>{
 const allowed=new Set(Object.keys(baseline.approvedAfterHashes));for(const [file,hash] of Object.entries(baseline.beforeHashes))if(file.startsWith('miniprogram\\')&&!allowed.has(file.replace(/\\/g,'/')))assert.equal(byteHash(fs.readFileSync(path.join(root,file))),hash,file);
 for(const [file,hash] of Object.entries(baseline.approvedAfterHashes))assert.equal(byteHash(fs.readFileSync(path.join(root,file))),hash,file);
 const mapping=read('miniprogram/ui-adapter/data-safety-presentation.ts');assert(!/\bimport\b|wx\.|setData|Storage|Repository|\.reconcile\(|\.restore\(/.test(mapping.replace(/^\/\/.*$/gm,'')));
});
await test('Prior Snapshot V2 frozen/audit baselines and approved screenshot bytes retained',()=>{for(const [file,hash] of Object.entries(baseline.beforeHashes))if(file.startsWith('docs\\snapshot-v2-implementation')||file.includes('ui-system-consolidation-01'))assert.equal(byteHash(fs.readFileSync(path.join(root,file))),hash,file);});
await test('Native recovery/export/share methods unchanged byte-for-byte; restore changed only Modal text',()=>{
 const ts=require('typescript'),file='miniprogram/pages/data-safety/index.ts',before=baseline.beforeSources[file],after=read(file);
 const methods=source=>{const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);let object;const walk=node=>{if(ts.isCallExpression(node)&&node.expression.getText(ast)==='Page')object=node.arguments[0];ts.forEachChild(node,walk);};walk(ast);return Object.fromEntries(object.properties.filter(ts.isMethodDeclaration).map(p=>[p.name.getText(ast),p.getText(ast)]));};
 const old=methods(before),current=methods(after);for(const [name,value] of Object.entries(old))if(!['reload','restorePrevious'].includes(name))assert.equal(current[name],value,name);
 const normalizeModal=value=>value.replace(/content:'[^']*'/,"content:'AUTHORIZED COPY'");assert.equal(normalizeModal(current.restorePrevious),normalizeModal(old.restorePrevious));assert.equal(Object.keys(current).length,Object.keys(old).length);
});
await test('WXML exposes no raw snapshot enum/reason/token; diagnostics only within state-gated container',()=>{
 const w=read('miniprogram/pages/data-safety/index.wxml');assert(!/查看恢复点|收起恢复点|previousLabel|{{recoveryStatus}}|{{snapshotMessage}}|候选写入|发布证据|generation|checksum|manifest/.test(w));
 const diagnostic=wxmlTree.children[0].children[1].children[1].children.find(n=>n.attrs.class==='point-diagnostics');assert.equal(diagnostic.attrs['{wx}if'],'{{recoveryUi.showDiagnostics}}');
 assert(diagnostic.children.some(n=>n.attrs.bindtap==='reconcileSnapshot'));assert(css.includes('.point-restore{border:1rpx solid var(--color-primary)'));assert(!/WXS|Canvas|setTimeout|spring/.test(w+css));
});
const report={suite:'Data Safety progressive disclosure / live V2 Page',total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,nativeRendering:'PENDING USER TRUE DEVICE UI REVIEW',results};
fs.writeFileSync(path.join(root,'docs/data-safety-ui-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({suite:report.suite,total:report.total,passed:report.passed,failed:report.failed}));if(report.failed)process.exitCode=1;
})();
