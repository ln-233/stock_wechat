const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),reference='E:/IDEA/Project/stock';
const editable=['miniprogram/components/flutter-drawer/index.ts','miniprogram/components/flutter-drawer/index.wxml','miniprogram/pages/home/index.ts','miniprogram/pages/home/index.wxml','miniprogram/components/flutter-drawer/index.wxss'];
const added=['miniprogram/ui-adapter/drawer-presentation.ts','miniprogram/ui-adapter/import-file-picker.ts'];
const manifest=path.join(root,'docs/drawer-interaction-revision02-baseline.json');
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>['node_modules','.npm-cache','.test-build','.git'].includes(e.name)?[]:e.isDirectory()?files(path.join(dir,e.name)):e.isFile()?[path.join(dir,e.name)]:[]);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase();
if(process.argv.includes('--capture')){
 if(fs.existsSync(manifest))throw Error('Never overwrite interaction baseline');
 const production=files(path.join(root,'miniprogram')).map(p=>({path:path.relative(root,p).replace(/\\/g,'/'),hash:hash(p)}));
 const evidence=files(path.join(root,'docs/visual')).filter(p=>/\.(png|jpg|jpeg)$/i.test(p)).map(p=>({path:path.relative(root,p).replace(/\\/g,'/'),hash:hash(p)}));
 fs.writeFileSync(manifest,JSON.stringify({editable,production,evidence,reference:files(reference).map(p=>({path:p,hash:hash(p)})),before:Object.fromEntries(editable.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]))},null,2)+'\n');
 console.log('Captured interaction baseline');
}else{
 const b=JSON.parse(fs.readFileSync(manifest,'utf8'));
 const referencePaths=new Set(b.reference.map(f=>path.resolve(f.path)));
 const changed=list=>list.filter(f=>hash(path.isAbsolute(f.path)?f.path:path.join(root,f.path))!==f.hash).map(f=>f.path);
 const productionModified=changed(b.production),old=new Set(b.production.map(f=>f.path));
 const productionAdded=files(path.join(root,'miniprogram')).map(p=>path.relative(root,p).replace(/\\/g,'/')).filter(p=>!old.has(p));
 const report={productionModified,productionScopeViolations:productionModified.filter(p=>!editable.includes(p)),productionAdded,productionAddedScopeViolations:productionAdded.filter(p=>!added.includes(p)),flutterModified:changed(b.reference),flutterAdded:files(reference).filter(p=>!referencePaths.has(path.resolve(p))),evidenceModified:changed(b.evidence),frozenModified:changed(JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-core-frozen.json'),'utf8')).files)};
 fs.writeFileSync(path.join(root,'docs/drawer-interaction-revision02-safety-audit.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(Object.fromEntries(Object.entries(report).map(([k,v])=>[k,v.length]))));
 if(Object.entries(report).some(([k,v])=>!['productionModified','productionAdded'].includes(k)&&v.length))process.exitCode=1;
}
