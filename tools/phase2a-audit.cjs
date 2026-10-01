/** Read-only reference/core audit. All reports are written inside the new project. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const root = path.resolve(__dirname,'..');
const baseline = JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-baseline.json'),'utf8'));
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
function inventory(directory, excluded = []) {
  const files = [];
  for (const entry of fs.readdirSync(directory,{withFileTypes:true})) {
    if (excluded.includes(entry.name)) continue;
    const full = path.join(directory,entry.name);
    if (entry.isDirectory()) files.push(...inventory(full,excluded));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}
const reference = baseline.reference;
const before = new Map(baseline.referenceFiles.map(file=>[path.resolve(file.path),file.hash]));
const after = inventory(reference);
const modified = after.filter(file=>before.has(file) && hash(file)!==before.get(file));
const added = after.filter(file=>!before.has(file));
const removed = [...before.keys()].filter(file=>!fs.existsSync(file));
const frozen = JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-core-frozen.json'),'utf8'));
const coreModified = frozen.files.filter(file=>hash(path.join(root,file.path))!==file.hash);
const git = cp.spawnSync('git',['-C',reference,'-c','safe.directory='+reference,'--no-optional-locks','status','--porcelain=v1'],{encoding:'utf8'});
const gitStatus = git.stdout.trimEnd() ? git.stdout.trimEnd().split(/\r?\n/) : [];
const oldProject = new Map(baseline.projectFiles.map(file=>[file.path,file.hash]));
const projectFiles = inventory(root,['node_modules','.npm-cache','.test-build']).map(file=>path.relative(root,file).replace(/\\/g,'/'));
const projectChanged = projectFiles.filter(file=>oldProject.has(file) && hash(path.join(root,file))!==oldProject.get(file));
const projectAdded = projectFiles.filter(file=>!oldProject.has(file));
const automaticMetadataOnly = added.every(file=>path.relative(reference,file).replace(/\\/g,'/').startsWith('.git/refs/codex/turn-diffs/'));
const report = {
  reference, baselineFileCount:before.size, currentFileCount:after.length,
  modified, added, removed, gitStatusBefore:baseline.gitStatus, gitStatusAfter:gitStatus,
  gitStatusUnchanged:git.status===0 && JSON.stringify(gitStatus)===JSON.stringify(baseline.gitStatus),
  frozenCoreFileCount:frozen.files.length, coreModified,
  agentReferenceWrites:0, referenceBusinessFilesUnchanged:modified.length===0 && removed.length===0 && automaticMetadataOnly,
  automaticCodexMetadataAdditions:automaticMetadataOnly ? added.length : null,
  projectChanged, projectAdded,
  note:'Agent commands only read the Flutter tree. Added Codex turn-diff refs, if present, are reported separately; they are never deleted or restored.'
};
fs.writeFileSync(path.join(root,'docs/phase2a-safety-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({referenceBusinessFilesUnchanged:report.referenceBusinessFilesUnchanged,referenceModified:modified.length,referenceAdded:added.length,referenceRemoved:removed.length,gitStatusUnchanged:report.gitStatusUnchanged,frozenCoreFiles:frozen.files.length,coreModified:coreModified.length}));
if(!report.referenceBusinessFilesUnchanged || !report.gitStatusUnchanged || coreModified.length) process.exitCode=1;
