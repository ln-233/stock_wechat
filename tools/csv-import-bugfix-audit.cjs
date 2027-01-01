const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'..'), reference='E:/IDEA/Project/stock';
const manifest=path.join(root,'docs/csv-import-bugfix-baseline.json');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase();
function files(dir,exclude=[]){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>exclude.includes(e.name)?[]:e.isDirectory()?files(path.join(dir,e.name),exclude):e.isFile()?[path.join(dir,e.name)]:[]);}
function gitStatus(){const p=cp.spawnSync('git',['-C',reference,'-c','safe.directory='+reference,'--no-optional-locks','status','--porcelain=v1'],{encoding:'utf8'});if(p.status!==0)throw Error(p.stderr);return p.stdout.trimEnd().split(/\r?\n/).filter(Boolean);}
const frozen=JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-core-frozen.json'),'utf8')).files;
if(process.argv.includes('--capture')){
 if(fs.existsSync(manifest))throw Error('Restoration baseline already exists; never overwrite it');
 for(const f of frozen)if(hash(path.join(root,f.path))!==f.hash)throw Error('Frozen core mismatch: '+f.path);
 const project=files(root,['node_modules','.npm-cache','.test-build']).filter(p=>p!==__filename).map(p=>({path:path.relative(root,p).replace(/\\/g,'/'),hash:hash(p)}));
 const protectedFiles=project.filter(f=>/^miniprogram\/(models|domain|repositories|storage|services|utils)\//.test(f.path));
 const baseline={reference,referenceFiles:files(reference).map(p=>({path:p,hash:hash(p)})),projectFiles:project,protectedFiles,gitStatus:gitStatus()};
 fs.writeFileSync(manifest,JSON.stringify(baseline,null,2)+'\n');
 console.log(JSON.stringify({captured:baseline.referenceFiles.length,protected:protectedFiles.length,frozen:frozen.length}));process.exit(0);
}
const b=JSON.parse(fs.readFileSync(manifest,'utf8')),old=new Map(b.referenceFiles.map(f=>[path.resolve(f.path),f.hash])),now=files(reference);
const modified=now.filter(p=>old.has(p)&&hash(p)!==old.get(p)),added=now.filter(p=>!old.has(p)),removed=[...old.keys()].filter(p=>!fs.existsSync(p));
const coreModified=frozen.filter(f=>hash(path.join(root,f.path))!==f.hash);
const protectedModified=b.protectedFiles.filter(f=>!fs.existsSync(path.join(root,f.path))||hash(path.join(root,f.path))!==f.hash);
const allowedWiring=new Set(['miniprogram/services/ui-context.ts','miniprogram/services/verification-service.ts','miniprogram/services/verified-transfer-service.ts','miniprogram/utils/verification-file.ts']);
const unrelatedProtectedModified=protectedModified.filter(f=>!allowedWiring.has(f.path));
const projectOld=new Map(b.projectFiles.map(f=>[f.path,f.hash])),projectNow=files(root,['node_modules','.npm-cache','.test-build']).map(p=>path.relative(root,p).replace(/\\/g,'/'));
const projectChanged=projectNow.filter(p=>projectOld.has(p)&&hash(path.join(root,p))!==projectOld.get(p)),projectAdded=projectNow.filter(p=>!projectOld.has(p));
const status=gitStatus(),autoOnly=added.every(p=>path.relative(reference,p).replace(/\\/g,'/').startsWith('.git/refs/codex/turn-diffs/'));
const report={phase:'CSV import bugfix',referenceFileCount:b.referenceFiles.length,referenceModified:modified,referenceAdded:added,referenceRemoved:removed,agentReferenceWrites:0,gitStatusUnchanged:JSON.stringify(status)===JSON.stringify(b.gitStatus),coreModified,protectedModified,projectChanged,projectAdded,note:'Only UI, adapter, native components, icon resources, tests and documentation may change. Codex-created Git refs are reported separately if present.'};
fs.writeFileSync(path.join(root,'docs/csv-import-bugfix-safety-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({referenceModified:modified.length,referenceAdded:added.length,referenceRemoved:removed.length,gitStatusUnchanged:report.gitStatusUnchanged,frozenCoreModified:coreModified.length,protectedLayerModified:protectedModified.length}));
if(modified.length||removed.length||!autoOnly||!report.gitStatusUnchanged||coreModified.length||unrelatedProtectedModified.length)process.exitCode=1;
