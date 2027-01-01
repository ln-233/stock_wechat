const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),build=path.join(root,'.test-build');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),load=p=>require(path.join(build,p+'.js'));
const parsed=cp.spawnSync('python',['-c',String.raw`
import re,json,xml.etree.ElementTree as ET
from pathlib import Path
def tree(p):
 s=Path(p).read_text(encoding='utf8');s=re.sub(r'wx:else(?=\s|>)','wx:else=""',s)
 prefixes=set(re.findall(r'([\w-]+):[\w-]+\s*=',s))
 s=re.sub(r'&(?!amp;|lt;|gt;|apos;|quot;)','&amp;',s)
 ns=' '.join('xmlns:%s="urn:wxml:%s"'%(p,p) for p in prefixes)
 def node(e):return dict(tag=e.tag,attrs={re.sub(r'^\{urn:wxml:([^}]+)\}',r'\1:',k):v for k,v in e.attrib.items()},children=[node(c) for c in e])
 return node(ET.fromstring('<root '+ns+'>'+s+'</root>'))
print(json.dumps({k:tree('miniprogram/'+p+'/index.wxml') for k,p in {'home':'pages/home','drawer':'components/flutter-drawer'}.items()}))
`],{cwd:root,encoding:'utf8'});
assert.equal(parsed.status,0,parsed.stderr);const trees=JSON.parse(parsed.stdout),flat=n=>[n,...n.children.flatMap(flat)];
const nodes=flat(trees.drawer),mask=nodes.find(n=>n.attrs.class==='drawer-mask'),panel=nodes.find(n=>n.attrs.class==='drawer');
const mount=flat(trees.home).find(n=>n.tag==='flutter-drawer');
const originalInfo=console.info;
function fixture(options={}){
 for(const k of Object.keys(require.cache))if(k.startsWith(build+path.sep))delete require.cache[k];
 const calls={timeline:[],events:[],routes:[],toasts:[],writes:[],reads:[],queries:0,scrolls:[],files:0,readsFile:0,parser:0,commits:0,patches:[],debug:[],stopped:0};
 const pending={queries:[],commits:[],props:[],restores:[]};let picker=options.picker||'cancel',navigation=options.navigation||'success',page,drawer,dc;
 const values=new Map(),top=options.scrollTop===undefined?420:options.scrollTop;
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:options.env||'develop'}}),getWindowInfo:()=>({windowWidth:375,statusBarHeight:24}),
  getStorageSync:k=>{calls.reads.push(k);return values.get(k)||'';},setStorageSync:(k,v)=>{calls.writes.push([k,v]);values.set(k,v);},
  reLaunch:()=>{},showToast:o=>calls.toasts.push(o),stopPullDownRefresh:()=>calls.stopped++,
  navigateTo:o=>{calls.timeline.push('navigate:'+o.url);calls.routes.push(o);assert.equal(page.data.drawerOpen,false);assert.equal(page.data.pageScrollLocked,false);
   if(navigation==='throw')throw Error('navigation unavailable');if(navigation==='fail'&&o.fail)o.fail({errMsg:'navigation failed'});},
  createSelectorQuery:()=>{
   calls.queries++;calls.timeline.push('capture');const q={selectViewport(){return q;},scrollOffset(){return q;},select(selector){assert.equal(selector,'.home-page');return q;},boundingClientRect(){return q;},
    exec(done){const deliver=()=>done(options.badCapture?[null,null]:[{scrollTop:top},{height:1800}]);if(options.deferQuery)pending.queries.push(deliver);else deliver();return q;}};return q;
  },
  pageScrollTo:o=>{calls.timeline.push('restore');calls.scrolls.push(o);const done=()=>{if(o.complete)o.complete({errMsg:'pageScrollTo:ok'});};if(options.restoreThrow)throw Error('restore unavailable');if(options.deferRestore)pending.restores.push(done);else done();},
  chooseMessageFile:o=>{calls.files++;if(picker==='cancel')o.fail({errMsg:'chooseMessageFile:fail cancel'});
   else if(picker==='api-fail')o.fail({errMsg:'chooseMessageFile:fail permission denied'});
   else if(picker==='unavailable')throw Error('API unavailable');
   else o.success({tempFiles:[{path:'/tmp/backup.csv',name:'backup.csv'}]});},
  getFileSystemManager:()=>({readFile:o=>{calls.readsFile++;if(picker==='read-fail'||picker==='read-cancel')o.fail({errMsg:picker==='read-cancel'?'cancel':'disk unavailable'});else o.success({data:'broken CSV'});}})
 };
 console.info=(...a)=>calls.debug.push(a);
 load('services/import-debug').setImportDebugLogging(false);load('services/app-environment').configureUserMode(options.userMode?{userMode:'1'}:{});
 let pc;global.Page=c=>pc=c;load('pages/home/index');global.Component=c=>dc=c;load('components/flutter-drawer/index');
 const commitCallback=fn=>{if(!fn)return;if(options.deferCommit)pending.commits.push(fn);else fn();};
 page={...pc,data:JSON.parse(JSON.stringify(pc.data)),setData(p,done){
  calls.timeline.push('commit:'+String(p.drawerOpen));calls.patches.push(p);const old=this.data.drawerOpen;Object.assign(this.data,p);
  if(drawer&&old!==this.data.drawerOpen){const update=()=>{drawer.data.open=this.data.drawerOpen;dc.observers.open.call(drawer);};if(options.deferProps)pending.props.push(update);else update();}
  commitCallback(done);
 }};
 page.data.development=options.debug!==false;
 drawer={...dc.methods,data:{...dc.data,open:false,development:options.debug!==false},setData(p){Object.assign(this.data,p);},triggerEvent(name,detail){
  calls.events.push({name,detail});calls.timeline.push('event:'+name);page[mount.attrs['bind:'+name]]({detail});
 }};
 dc.lifetimes.attached.call(drawer);
 const context=load('services/ui-context').getUiContext(),preview=context.csvImport.preview.bind(context.csvImport);
 context.csvImport.preview=(...a)=>{calls.parser++;return preview(...a);};context.csvImport.commit=()=>{calls.commits++;throw Error('must never commit');};
 function pathTo(n,target,ancestors=[]){if(n===target)return [...ancestors,n];for(const c of n.children){const found=pathTo(c,target,[...ancestors,n]);if(found)return found;}}
 const tapNode=node=>{
  const trail=pathTo(trees.drawer,node);for(const n of trail.slice().reverse()){
   const handler=n.attrs.catchtap||n.attrs.bindtap;if(handler)drawer[handler]({currentTarget:{dataset:{action:n.attrs['data-action']}}});
   if(n.attrs.catchtap)break;
  }
 };
 const flush=kind=>{while(pending[kind].length)pending[kind].shift()();};
 return{page,drawer,dc,calls,pending,context,values,flush,load,open:()=>page.openDrawer(),close:()=>page.closeDrawer(),
  tap:action=>tapNode(nodes.find(n=>n.attrs['data-action']===action)),tapMask:()=>tapNode(mask),tapPanel:()=>tapNode(panel),
  moveMask:()=>drawer[mask.attrs.catchtouchmove](),setPicker:value=>picker=value,setNavigation:value=>navigation=value};
}
function cleanup(){console.info=originalInfo;delete global.wx;delete global.Page;delete global.Component;}
module.exports={fixture,cleanup,trees,nodes,mask,panel,flat,read,root,build};
