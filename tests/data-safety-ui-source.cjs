// Authorized UI evolution, with explicit before/after SHA continuity. No frozen
// V2 modules or previous audits are rebaselined. Runtime tests always load live JS.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
function assertApprovedSource(file,previousExpected){
 const rel=path.relative(root,path.resolve(root,file)).replace(/\\/g,'/');
 const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,rel))).digest('hex').toUpperCase();
 if(['miniprogram/pages/data-safety/index.ts','miniprogram/pages/data-safety/index.wxml'].includes(rel)){
  const baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/data-safety-ui-baseline.json'),'utf8'));
  assert.equal(baseline.beforeHashes[rel.replace(/\//g,'\\')],previousExpected,'Unchanged Snapshot V2 audit continuity: '+rel);
  assert.equal(actual,baseline.approvedAfterHashes[rel],'Exact authorized presentation-only evolution: '+rel);
 }else assert.equal(actual,previousExpected,file);
}
module.exports={assertApprovedSource};
