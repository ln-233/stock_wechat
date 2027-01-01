// Preserve historical byte locks for core/evidence. Authorized presentation edits
// are instead compared to the immutable pre-font source with only known wiring removed.
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),b=JSON.parse(fs.readFileSync(path.join(root,'docs/font-size-settings-baseline.json'),'utf8'));
const overflow='miniprogram/components/asset-card/index.wxss';
function stripPresentation(p,s){
 s=require('./drawer-interaction-compat.cjs').stripInteraction(p,s).replace(/\r\n/g,'\n');
 if(p.endsWith('.ts')){
  s=s.replace(/^import \{[^\n]*\} from ['"][^'"\n]*\/(font-presentation|ui-preferences)['"];\n/gm,'')
   .replace(/\.\.\.initialFontData,\s*/g,'').replace(/, fontStyle: String/g,'').replace(/fontStyle: String, /g,'')
   .replace(/if \(this.data.id > 0\) syncFontPresentation\(this\); /g,'')
   .replace(/syncFontPresentation\(this\);\s*/g,'').replace(/initializeUiPreferences\(\); /g,'')
   .replace(/\n\s*if \(consumeSettingsReturn\(this\) && this.data.ready\) return;/g,'')
   .replace(/onShow\(\) \{\s*if \(this.blocked\) return;\s*/g,'onShow() { ')
   .replace(/\n\s*if \(event.detail.action === 'settings'\) navigateSettings\(this\);/g,'')
   .replace(/onShow\(\) \{\s*\},?\n/g,'')
   .replace(/if \(this.data.id > 0 && !this.data.error\) \{ this.reload\(\); \}/g,'if (this.data.id > 0 && !this.data.error) this.reload();')
   .replace(/, 'settings'/g,'');
  const scanner=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,s),tokens=[];
  while(scanner.scan()!==ts.SyntaxKind.EndOfFileToken)tokens.push(scanner.getTokenText());
  return tokens.join('\u0000');
 }
 if(p.endsWith('.wxml'))return s.replace(/ font-style="{{fontStyle}}"/g,'').replace(/ style="{{fontStyle}}"/g,'')
  .replace(/;{{fontStyle}}/g,'').replace("class=\"card {{fontStyle ? 'font-adjusted' : ''}}\"",'class="card"')
  .replace(/        <view class="section-title">偏好设置<\/view>\n        <button class="menu-card" data-action="settings" catchtap="{{drawerSwipe.menuTap}}"><view class="menu-icon"><app-icon semantic="setting" level="action" \/><\/view><view class="menu-copy"><view class="menu-title">设置<\/view><text class="menu-subtitle">调整应用内字体大小<\/text><\/view><\/button>\n/,'');
 if(p==='miniprogram/app.json'){const data=JSON.parse(s);data.pages=data.pages.filter(r=>r!=='pages/settings/index');return JSON.stringify(data);}
 return s.replace('height:var(--type-line-nav-content);line-height:var(--type-line-nav-content)','height:52rpx;line-height:var(--type-line-nav-content)')
  .replace('height:var(--type-line-input);line-height:var(--type-line-input)','height:44rpx;line-height:var(--type-line-input)');
}
function assertPresentation(p){
 const current=fs.readFileSync(path.join(root,p),'utf8');
 if(p===overflow){const restored=current.replace(/\r?\n\.font-adjusted \.number\{white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip\}/,'');
  assert.equal(crypto.createHash('sha256').update(restored).digest('hex').toUpperCase(),b.projectFiles.find(f=>f.path===p).hash,p);return;}
 assert.equal(stripPresentation(p,current),stripPresentation(p,b.presentationBefore[p]),p);
}
function assertHistorical(f,hash){
 if(b.editable.includes(f.path)||f.path===overflow)assertPresentation(f.path);
 else require('./drawer-revision02-compat.cjs').assertHistorical(f,hash);
}
module.exports={assertHistorical,assertPresentation,stripPresentation};
