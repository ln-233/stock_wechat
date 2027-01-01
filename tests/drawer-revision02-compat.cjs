// Exact restoration of explicitly authorized Revision02 wiring, not whole-file exemptions.
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),b=JSON.parse(fs.readFileSync(path.join(root,'docs/drawer-interaction-revision02-baseline.json'),'utf8'));
const home='miniprogram/pages/home/index',drawer='miniprogram/components/flutter-drawer/index';
function stripRevision02(p,s){
 s=require('./overview-motion-compat.cjs').stripMotion(p,s);
 s=s.replace(/\r\n/g,'\n');
 if(p===home+'.ts'){
  s=s.replace("import { chooseImportCsv } from '../../ui-adapter/import-file-picker';","import { chooseCsvText } from '../../utils/verification-file';")
   .replace(/^import \{ drawerFreezeData, openDrawerPresentation, closeDrawerPresentation, runDrawerAction, disposeDrawerPresentation \} from '..\/..\/ui-adapter\/drawer-presentation';\n/m,'')
   .replace('    ...drawerFreezeData,\n','').replace('disposeDrawerPresentation(this); ','')
   .replace('openDrawer() { openDrawerPresentation(this); }','openDrawer() { if (!this.data.busy && !this.data.drawerOpen) this.setData({ drawerOpen: true, pageScrollLocked: true }); }')
   .replace('closeDrawer() { closeDrawerPresentation(this); }','closeDrawer() { if (this.data.drawerOpen || this.data.pageScrollLocked) this.setData({ drawerOpen: false, pageScrollLocked: false }); }');
  const begin=s.indexOf('    const action = event.detail.action;\n'),end=s.indexOf('\n  previewTransfer()',begin);
  if(begin>=0&&end>=0){
   const body=s.slice(begin,end),execute=body.indexOf('    if (this.data.busy && action');
   const original=body.slice(execute).replace("if (this.data.busy && action !== 'settings') return;","if (this.data.busy) return;").replace(/if \(action ===/g,'if (event.detail.action ===');
   s=s.slice(0,begin)+'    this.closeDrawer();\n'+original+s.slice(end);
  }
  return s.replace('const file = await chooseImportCsv();\n      if (!file) return;','const file = await chooseCsvText();');
 }
 if(p===home+'.wxml')return s
  .replace("overflow:hidden;position:fixed;top:0;left:0;width:100%;height:100%;' : 'overflow:auto;","overflow:hidden;' : '")
  .replace('<view wx:if="{{pageScrollLocked}}" style="height:{{homeFrozenHeight}}px;"></view>\n','')
  .replace('style="{{fontStyle}};{{homeFreezeStyle}}"','style="{{fontStyle}}"');
 if(p===drawer+'.ts')return s.replace('      const pendingAction = action;\n','')
  .replace("      try { this.triggerEvent('action', { action: pendingAction }); }\n      catch (error) { closingRequests.delete(this); throw error; }","      this.triggerEvent('action', { action });");
 if(p===drawer+'.wxml')return s
  .replace('catchtap="close" catchtouchmove="preventScroll"','catchtap="close" catchtouchstart="preventScroll" catchtouchmove="preventScroll" catchtouchend="preventScroll" catchtouchcancel="preventScroll"')
  .replace('style="padding-top:{{statusHeight}}px" catchtap="preventScroll"','style="padding-top:{{statusHeight}}px"');
 if(p===drawer+'.wxss')return s.replace('.drawer-mask{z-index:0;pointer-events:none;','.drawer-mask{').replace('.drawer{z-index:1;','.drawer{').replace('.drawer-layer.is-open .drawer-mask{opacity:1;pointer-events:auto}', '.drawer-layer.is-open .drawer-mask{opacity:1}');
 return s;
}
function assertHistorical(f,hash){
 if(b.editable.includes(f.path)){
  const restored=stripRevision02(f.path,fs.readFileSync(path.join(root,f.path),'utf8'));
  assert.equal(restored,b.before[f.path].replace(/\r\n/g,'\n'),f.path);
  // CSS historical baselines use CRLF: compare the exact baseline bytes as well.
  assert.equal(crypto.createHash('sha256').update(b.before[f.path]).digest('hex').toUpperCase(),f.hash,f.path);
 }else require('./overview-motion-compat.cjs').assertHistorical(f,hash);
}
module.exports={stripRevision02,assertHistorical};
