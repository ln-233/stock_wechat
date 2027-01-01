const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),reference='E:/IDEA/Project/stock',manifest=path.join(root,'docs/font-size-settings-baseline.json');
const editable=['miniprogram/app.ts','miniprogram/app.json',...['home','add-asset','asset-detail','sell-history','cleared-assets'].flatMap(n=>['ts','wxml'].map(e=>`miniprogram/pages/${n}/index.${e}`)),...['flutter-nav','flutter-drawer','asset-card','cleared-asset-card'].flatMap(n=>['ts','wxml'].map(e=>`miniprogram/components/${n}/index.${e}`)),'miniprogram/pages/add-asset/index.wxss','miniprogram/pages/asset-detail/index.wxss'];
// Authorized overflow safeguard discovered during font-profile layout review.
const overflowFile='miniprogram/components/asset-card/index.wxss';
const added=['miniprogram/ui-adapter/font-profiles.ts','miniprogram/ui-adapter/ui-preferences.ts','miniprogram/ui-adapter/font-presentation.ts',...['ts','wxml','wxss','json'].map(e=>`miniprogram/pages/settings/index.${e}`)];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase();
function files(dir,exclude=[]){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>exclude.includes(e.name)?[]:e.isDirectory()?files(path.join(dir,e.name),exclude):e.isFile()?[path.join(dir,e.name)]:[]);}
const entries=()=>files(root,['node_modules','.npm-cache','.test-build','.git']).map(p=>({path:path.relative(root,p).replace(/\\/g,'/'),hash:hash(p)}));
if(process.argv.includes('--capture')){
 if(fs.existsSync(manifest))throw Error('Never overwrite the pre-change baseline');const all=entries();
 fs.writeFileSync(manifest,JSON.stringify({editable,added,referenceFiles:files(reference).map(p=>({path:p,hash:hash(p)})),projectFiles:all,protectedFiles:all.filter(f=>(f.path.startsWith('miniprogram/')&&!editable.includes(f.path))||/^docs\/visual\/.+\.(png|jpg|jpeg)$/.test(f.path)),presentationBefore:Object.fromEntries(editable.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]))},null,2)+'\n');
 console.log(JSON.stringify({captured:true,referenceFiles:files(reference).length}));
}else{
 const b=JSON.parse(fs.readFileSync(manifest,'utf8')),changed=list=>list.filter(f=>!fs.existsSync(path.isAbsolute(f.path)?f.path:path.join(root,f.path))||hash(path.isAbsolute(f.path)?f.path:path.join(root,f.path))!==f.hash);
 const now=entries(),old=new Map(b.projectFiles.map(f=>[f.path,f.hash]));
 const referencePaths=new Set(b.referenceFiles.map(f=>path.resolve(f.path)));
 const report={referenceModified:changed(b.referenceFiles),referenceAdded:files(reference).filter(p=>!referencePaths.has(path.resolve(p))),frozenModified:changed(JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-core-frozen.json'),'utf8')).files),protectedModified:changed(b.protectedFiles.filter(f=>f.path!==overflowFile)),projectChanged:now.filter(f=>old.has(f.path)&&old.get(f.path)!==f.hash).map(f=>f.path),projectAdded:now.filter(f=>!old.has(f.path)).map(f=>f.path),projectRemoved:b.projectFiles.filter(f=>!fs.existsSync(path.join(root,f.path))).map(f=>f.path)};
 report.productionScopeViolations=[...report.projectChanged,...report.projectAdded,...report.projectRemoved].filter(p=>p.startsWith('miniprogram/')&&![...editable,...added,overflowFile].includes(p));
 fs.writeFileSync(path.join(root,'docs/font-size-settings-safety-audit.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(Object.fromEntries(['referenceModified','referenceAdded','frozenModified','protectedModified','productionScopeViolations'].map(k=>[k,report[k].length]))));
 if(['referenceModified','referenceAdded','frozenModified','protectedModified','productionScopeViolations'].some(k=>report[k].length))process.exitCode=1;
}
module.exports={editable,added};
