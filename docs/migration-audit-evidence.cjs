// Reads source and previous results only; never executes tests, builds or device APIs.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(__dirname, '..'), mini = path.join(root, 'miniprogram');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(dir,e.name)) : [path.join(dir,e.name)]);
const reports = [
  ['Business','docs/test-results.json','tests/run.cjs'],
  ['Acceptance','docs/phase15-test-results.json','tests/phase15.cjs'],
  ['UI A','docs/phase2a-test-results.json','tests/phase2a.cjs'],
  ['UI A-R','docs/phase2ar-ui-test-results.json','tests/phase2ar.cjs'],
  ['CSV','docs/csv-import-bugfix-tests.json','tests/csv-import-bugfix.cjs'],
  ['Phase2B','docs/phase2b-test-results.json','tests/phase2b.cjs'],
  ['Phase2C','docs/phase2c-test-results.json','tests/phase2c.cjs'],
  ['UI System','docs/ui-system-test-results.json','tests/ui-system.cjs']
].map(([suite,file,source]) => {
  const data=JSON.parse(read(file));
  if(data.results.length!==data.total || data.results.filter(r=>r.status==='PASS').length!==data.passed) throw Error(file+' inconsistent');
  return {suite,file,source,hash:hash(path.join(root,file)),total:data.total,passed:data.passed,failed:data.failed,results:data.results};
});
const app=JSON.parse(read('miniprogram/app.json')), config=JSON.parse(read('project.config.json')), privateConfig=JSON.parse(read('project.private.config.json'));
const jsons=walk(mini).filter(p=>p.endsWith('.json')), dependencies=[];
for(const p of jsons){
  const json=JSON.parse(fs.readFileSync(p,'utf8'));
  for(const [tag,target] of Object.entries(json.usingComponents||{})){
    const base=target.startsWith('/')?path.join(mini,target):path.resolve(path.dirname(p),target);
    const missing=['.json','.ts','.wxml','.wxss'].filter(ext=>!fs.existsSync(base+ext));
    dependencies.push({consumer:path.relative(root,p).replace(/\\/g,'/'),tag,target,missing,component:!missing.includes('.json')&&JSON.parse(fs.readFileSync(base+'.json','utf8')).component===true});
  }
}
const sourceFiles=walk(mini), sourceText=sourceFiles.filter(p=>/\.(ts|json|wxml|wxss)$/.test(p)).map(p=>fs.readFileSync(p,'utf8')).join('\n');
const svg=sourceFiles.filter(p=>p.endsWith('.svg')).map(p=>({file:path.relative(root,p).replace(/\\/g,'/'),bytes:fs.statSync(p).size,runtimeReferenced:sourceText.includes('/assets/icons/'+path.basename(p))}));
const closure=JSON.parse(read('docs/ui-system-closure-scope.json'));
const previousClosureChanged=closure.files.filter(f=>hash(path.join(root,f.path))!==f.hash);
const oracle=JSON.parse(read('tests/fixtures/flutter-expected.json'));
const oracleSourceMatches=Object.entries(oracle.sourceHashes).map(([file,expected])=>({file,match:hash(path.join(oracle.provenance.reference,file))===expected}));
const doc=read('docs/migration-completion-audit.md'), featureRows=doc.split(/\r?\n/).filter(l=>/^\| F\d\d ·/.test(l)).map(l=>{
  const cols=l.split('|').map(s=>s.trim());return {id:cols[1].slice(0,3),name:cols[1].slice(6),status:cols[4]};
});
const weights={COMPLETE:1,'PLATFORM REPLACED':1,PARTIAL:.5,MISSING:0};
const metrics={Overall:featureRows.filter(r=>r.status in weights).map(r=>r.id),
  CoreBusiness:['F02','F03',...Array.from({length:23},(_,i)=>'F'+String(i+4).padStart(2,'0')),'F41'],
  UI:['F01','F02','F03','F04','F07','F20','F24','F27','F29','F43','F44','F45','F46'],
  DataMigration:['F31','F32','F38','F39']};
const scores=Object.fromEntries(Object.entries(metrics).map(([metric,ids])=>{
  const rows=ids.map(id=>featureRows.find(r=>r.id===id));if(rows.some(r=>!r))throw Error('Missing metric row');
  const score=rows.reduce((n,r)=>n+weights[r.status],0);return [metric,{ids,items:ids.length,score,percent:Number((100*score/ids.length).toFixed(1))}];
}));
const result={date:'2026-10-03',mode:'STATIC AUDIT; results retained; no test execution',
  automation:{total:reports.reduce((n,r)=>n+r.total,0),passed:reports.reduce((n,r)=>n+r.passed,0),failed:reports.reduce((n,r)=>n+r.failed,0),reports},
  oracleSourceMatches, previousClosureChanged, featureRows,scores,
  configuration:{miniprogramRoot:config.miniprogramRoot,minified:config.setting.minified,minifyWXML:config.setting.minifyWXML,minifyWXSS:config.setting.minifyWXSS,lazyCodeLoading:app.lazyCodeLoading,libVersion:privateConfig.libVersion,packOptions:config.packOptions,
    addAssetPage:JSON.parse(read('miniprogram/pages/add-asset/index.json'))},
  resources:{pages:app.pages,dependencies,sourceBytes:sourceFiles.reduce((n,p)=>n+fs.statSync(p).size,0),files:sourceFiles.length,over200KiB:sourceFiles.filter(p=>fs.statSync(p).size>200*1024).map(p=>path.relative(root,p)),svg},
  strict:'PASS retained: docs/engineering-automation-typecheck.log'};
fs.writeFileSync(path.join(__dirname,'migration-audit-evidence.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({automation:{passed:result.automation.passed,failed:result.automation.failed},scores,oracleSourceMatches,previousClosureChanged:previousClosureChanged.length,dependencies:dependencies.length,invalidDependencies:dependencies.filter(d=>d.missing.length||!d.component).length,sourceBytes:result.resources.sourceBytes,svgReferenced:svg.filter(s=>s.runtimeReferenced).length,svgUnreferenced:svg.filter(s=>!s.runtimeReferenced).length,over200KiB:result.resources.over200KiB}));
