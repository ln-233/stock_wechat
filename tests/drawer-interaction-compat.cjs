// Narrow additive normalization of ONLY this repair's authorized presentation wiring.
// The new contract suite separately checks the live wiring, source scope and baseline.
const drawer='miniprogram/components/flutter-drawer/index',home='miniprogram/pages/home/index';
function stripInteraction(p,s){
 s=require('./drawer-revision02-compat.cjs').stripRevision02(p,s).replace(/\r\n/g,'\n');
 if(p===home+'.ts')return s.replace(', pageScrollLocked: false','')
  .replace('if (!this.data.pageScrollLocked) this.reload();','this.reload();')
  .replace('drawerOpen: true, pageScrollLocked: true','drawerOpen: true')
  .replace('this.data.drawerOpen || this.data.pageScrollLocked','this.data.drawerOpen')
  .replace('drawerOpen: false, pageScrollLocked: false','drawerOpen: false')
  .replace('    this.closeDrawer();\n    if (this.data.busy) return;','    if (this.data.busy) return;\n    this.closeDrawer();');
 if(p===home+'.wxml')return s.replace('<page-meta page-style="{{pageScrollLocked ? \'overflow:hidden;\' : \'\'}}" />\n','');
 if(p===drawer+'.ts')return s
  .replace(/function debugInteraction\(drawer: \{data:\{open:boolean;development\?:boolean\}\}, step: string\): void \{\n  \/\/ TEMP: state transitions only, no move logging, UI patches or Storage\.\n  if \(drawer.data.development && isDevelopment\(\)\) \{\n    console.info\('\[drawer-interaction\]', step, \{ open: drawer.data.open, pending: closingRequests.has\(drawer\), swipe: 'suspended' \}\);\n  \}\n\}\n/,'')
  .replace("      debugInteraction(this, 'mask-close');\n",'')
  .replace("      debugInteraction(this, 'menu:' + String(event.currentTarget.dataset.action));\n",'');
 if(p===drawer+'.wxml')return s
  .replace('<!-- Swipe suspended until true-device Menu and Scroll gates pass. -->','<wxs module="drawerSwipe" src="./swipe.wxs" />')
  .replace('aria-hidden="{{!open}}">','aria-hidden="{{!open}}" swipe-config="{{ {open:open,width:drawerWidth,epoch:gestureEpoch} }}" change:swipe-config="{{drawerSwipe.onConfig}}">')
  .replace('catchtouchstart="preventScroll" catchtouchmove="preventScroll" catchtouchend="preventScroll" catchtouchcancel="preventScroll"','catchtouchmove="preventScroll"')
  .replace('<view class="drawer" style="padding-top:{{statusHeight}}px">','<view class="drawer" style="padding-top:{{statusHeight}}px" bindtouchstart="{{drawerSwipe.touchStart}}" bindtouchmove="{{drawerSwipe.touchMove}}" bindtouchend="{{drawerSwipe.touchEnd}}" bindtouchcancel="{{drawerSwipe.touchCancel}}">')
  .replace(/data-action="(import|export|settings|transfer|verify)" bindtap="action"/g,'data-action="$1" catchtap="{{drawerSwipe.menuTap}}"');
 return s;
}
module.exports={stripInteraction};
