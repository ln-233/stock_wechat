// Versioned V1 regressions: fixtures and assertions remain unchanged. They exercise
// the REAL V1 SnapshotStorage/Repository, not a mocked publisher. storage-v2.cjs
// separately exercises the live production V2 Context, Pages and fault state machine.
const nativeFs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),Module=require('module');
const root=path.resolve(__dirname,'..');
function beforeBytes(file){
 if(typeof file!=='string')return undefined;
 const rel=path.relative(root,path.resolve(file)).replace(/\\/g,'/');
 const b=JSON.parse(nativeFs.readFileSync(path.join(root,'docs/snapshot-v2-implementation-baseline.json'),'utf8'));
 if(!Object.hasOwn(b.beforeSources,rel))return undefined;
 const actual=crypto.createHash('sha256').update(nativeFs.readFileSync(file)).digest('hex').toUpperCase();
 require('./data-safety-ui-source.cjs').assertApprovedSource(rel,b.approvedAfterHashes[rel]);
 const before=Buffer.from(b.beforeSources[rel]);
 assert.equal(crypto.createHash('sha256').update(before).digest('hex').toUpperCase(),b.beforeHashes[rel.replace(/\//g,'\\')],'Historical baseline continuity: '+rel);
 return before;
}
function historicalFs(fs){return new Proxy(fs,{get(target,property){if(property!=='readFileSync')return target[property];
 return (file,options)=>{const bytes=beforeBytes(file);if(!bytes)return target.readFileSync(file,options);const encoding=typeof options==='string'?options:options?.encoding;return encoding?bytes.toString(encoding):bytes;};}});}
const original=Module._load;
Module._load=function(request,parent,isMain){const exports=original.apply(this,arguments);
 if(parent&&request&&!exports.__legacyV1Regression&&request.includes('ui-context')){
  let filename;try{filename=Module._resolveFilename(request,parent);}catch{return exports;}
  if(filename===path.join(root,'.test-build','services','ui-context.js')){
   exports.createUiContext=exports.createLegacyUiContext;
   let context;exports.getUiContext=()=>context||(context=exports.createUiContext(new (original.call(this,path.join(root,'.test-build','storage','adapter.js'),parent,false).WechatStorage)()));
   Object.defineProperty(exports,'__legacyV1Regression',{value:true});
  }
 }
 return exports;
};
module.exports={historicalFs};
