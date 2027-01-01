// Policy checks, not pixel snapshots: allow approved illustrations/layout offsets only.
const keep=new Set(['layers','trend-white','star','archive','trend-primary','auto-graph-white','wallet']);
function scan(files,config,offsets=[]){
 const issues=[];
 const allowed=new Set(offsets.map(x=>x.path+'|'+x.selector+'|'+x.property+'|'+x.value));
 // OPT-018: exact, user-approved Drawer motion; never allow arbitrary icon offsets.
 const drawerMotion = new Set([
  'miniprogram/components/flutter-drawer/index.wxss|.drawer|transform|translate3d(-100%,0,0)',
  'miniprogram/components/flutter-drawer/index.wxss|.drawer-layer.is-open .drawer|transform|translate3d(0,0,0)'
 ]);
 for(const [file,source] of Object.entries(files)){
  const report=reason=>issues.push({file,reason});
  if(file.endsWith('.wxml')){
   if(/\p{Extended_Pictographic}/u.test(source))report('emoji-icon');
   if(/<(text|view|button)\b[^>]*>\s*(?:[↶↩›‹→←×＋✓☆★+<>]|&gt;|&lt;|&#(?:8250|8249|8592|8594);)\s*<\//u.test(source))report('text-icon');
   if(/<svg\b|data:image\/svg\+xml/i.test(source))report('inline-svg-icon');
   for(const m of source.matchAll(/\/assets\/icons\/([\w-]+)\.svg/g))if(!keep.has(m[1]))report('nonstandard-icon:'+m[1]);
   for(const tag of source.matchAll(/<app-icon\b[^>]*>/g)){
    const attrs=Object.fromEntries([...tag[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
    const semantics=attrs.semantic?.includes('{{')?[...attrs.semantic.matchAll(/'([^']+)'/g)].map(m=>m[1]):[attrs.semantic];
    if(!semantics.length||semantics.some(s=>!config.icons[s]))report('unknown-semantic');
    if(attrs.level&&!config.levels[attrs.level])report('unknown-icon-level');
    if(attrs.tone&&!config.colors[attrs.tone])report('unknown-icon-tone');
    if(attrs.style||attrs.src||attrs.size)report('page-icon-size-or-resource');
   }
   if(/<image\b[^>]*src="(?:https?:|\/assets\/tdesign\/)/i.test(source))report('bypass-icon-component');
  }
  if(/\.(?:wxss|ts)$/.test(file)&&/data:image\/svg\+xml|@font-face/i.test(source))report('additional-icon-renderer');
  if(file.endsWith('.wxss'))for(const rule of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
   const selector=rule[1].trim();
   for(const p of rule[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)){
    if((/^(margin(?:-.+)?|top|left|right|bottom)$/.test(p[1])&&/-\d/.test(p[2]))||(/^transform$/.test(p[1])&&/translate/.test(p[2]))){
     const key=file+'|'+selector+'|'+p[1]+'|'+p[2].trim();
     if(!allowed.has(key) && !drawerMotion.has(key))report('unapproved-offset:'+selector+':'+p[1]);
    }
   }
  }
 }
 return issues;
}
module.exports={scan,keep};
