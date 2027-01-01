const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),mini=path.join(root,'miniprogram');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
function inventory(){
 const files=walk(mini).filter(p=>p.endsWith('.wxss'));
 const tokens={};for(const p of files)for(const m of fs.readFileSync(p,'utf8').matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g))tokens[m[1]]=m[2].trim();
 const resolve=(v,depth=0)=>depth>12?v:v.replace(/var\((--[\w-]+)\)/g,(_,key)=>tokens[key]?resolve(tokens[key],depth+1):'UNRESOLVED:'+key);
 const rules=[];
 for(const p of files){const original=fs.readFileSync(p,'utf8'),s=original.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,' '));
  for(const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
   const properties={};for(const prop of m[2].matchAll(/(?:^|;)\s*(font-family|font-size|font-weight|line-height)\s*:\s*([^;]+)/g))properties[prop[1]]={value:prop[2].trim(),resolved:resolve(prop[2].trim())};
   if(Object.keys(properties).length)rules.push({path:path.relative(root,p).replace(/\\/g,'/'),selector:m[1].trim(),line:s.slice(0,m.index).split('\n').length,properties});
  }
 }
 const frequencies={};for(const rule of rules)for(const [name,p] of Object.entries(rule.properties)){
  (frequencies[name]??={})[p.resolved]=((frequencies[name]??{})[p.resolved]||0)+1;
 }
 return{files:files.map(p=>({path:path.relative(root,p).replace(/\\/g,'/'),hash:crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase()})),tokens,rules,frequencies};
}
module.exports={inventory};
if(require.main===module){const output=process.argv.includes('--before')?'docs/ux-polish-typography-before.json':'docs/ux-polish-typography-after.json';
 if(process.argv.includes('--before')&&fs.existsSync(path.join(root,output)))throw Error('Never overwrite original typography inventory');
 const result=inventory();fs.writeFileSync(path.join(root,output),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({file:output,wxssFiles:result.files.length,typographyRules:result.rules.length,frequencies:result.frequencies}));}
