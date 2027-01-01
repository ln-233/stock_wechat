const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(__dirname, '..'), reference = 'E:/IDEA/Project/stock';
const manifest = path.join(root, 'docs/ui-optimization-batch-01-baseline.json');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase();
function files(dir, exclude = []) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => exclude.includes(e.name) ? [] :
    e.isDirectory() ? files(path.join(dir,e.name),exclude) : e.isFile() ? [path.join(dir,e.name)] : []);
}
const project = () => files(root,['node_modules','.npm-cache','.test-build','.git']).map(p =>
  ({path:path.relative(root,p).replace(/\\/g,'/'),hash:hash(p)}));
const frozen = JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-core-frozen.json'),'utf8')).files;
if (process.argv.includes('--capture')) {
  if (fs.existsSync(manifest)) throw Error('Never overwrite the pre-change baseline');
  const entries = project();
  const protectedFiles = entries.filter(f => /^miniprogram\/(domain|models|repositories|storage|utils|assets|formatters)\//.test(f.path) ||
    /^miniprogram\/services\/(asset-service|formal-csv-import-service|verification-service|verified-transfer-service|import-readback|storage-namespaces|ui-detail-service|ui-history-service|ui-context)\.ts$/.test(f.path) ||
    /^docs\/visual\/(flutter-baseline|wechat-actual\/(round-02|phase2b-round-01|phase2c-round-01|ui-system-consolidation-01))\//.test(f.path));
  fs.writeFileSync(manifest,JSON.stringify({referenceFiles:files(reference).map(p=>({path:p,hash:hash(p)})),projectFiles:entries,protectedFiles},null,2)+'\n');
  console.log(JSON.stringify({captured:true,referenceFiles:files(reference).length,protectedFiles:protectedFiles.length}));
} else {
  const b = JSON.parse(fs.readFileSync(manifest,'utf8'));
  const changed = entries => entries.filter(f => !fs.existsSync(path.isAbsolute(f.path)?f.path:path.join(root,f.path)) ||
    hash(path.isAbsolute(f.path)?f.path:path.join(root,f.path))!==f.hash);
  const oldReference = new Set(b.referenceFiles.map(f=>path.resolve(f.path)));
  const referenceAdded = files(reference).filter(p=>!oldReference.has(path.resolve(p)));
  const before = new Map(b.projectFiles.map(f=>[f.path,f.hash])), now = project();
  const report = {referenceModified:changed(b.referenceFiles),referenceAdded,
    frozenModified:changed(frozen),protectedModified:changed(b.protectedFiles),
    projectChanged:now.filter(f=>before.has(f.path)&&before.get(f.path)!==f.hash).map(f=>f.path),
    projectAdded:now.filter(f=>!before.has(f.path)).map(f=>f.path),
    projectRemoved:b.projectFiles.filter(f=>!fs.existsSync(path.join(root,f.path))).map(f=>f.path)};
  fs.writeFileSync(path.join(root,'docs/ui-optimization-batch-01-safety-audit.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({referenceModified:report.referenceModified.length,referenceAdded:referenceAdded.length,
    frozenModified:report.frozenModified.length,protectedModified:report.protectedModified.length}));
  if(report.referenceModified.length||report.frozenModified.length||report.protectedModified.length||
    referenceAdded.some(p=>!path.relative(reference,p).replace(/\\/g,'/').startsWith('.git/refs/codex/turn-diffs/')))process.exitCode=1;
}
