// Exact removal of only the authorized route/menu/preflight wiring. No core,
// Drawer interaction, font, filter, or commit-body exemptions.
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/phase2da-baseline.json'),'utf8'));
const home='miniprogram/pages/home/index',drawer='miniprogram/components/flutter-drawer/index';
const menu='        <button class="menu-card" data-action="safety" bindtap="action"><view class="menu-icon"><app-icon semantic="file" level="action" tone="primary" /></view><view class="menu-copy"><view class="menu-title">备份与恢复</view><text class="menu-subtitle">外部备份与本机恢复点</text></view></button>\n';
const preflight=[
 '      <block wx:if="{{csvImportPreview}}">',
 '        <view class="muted">导入模式：整体恢复</view>',
 '        <view class="muted">隐藏记录：{{csvImportPreview.drRecordCount}}；归档资产：{{csvImportPreview.archivedAssetCount}}；同名资产组：{{csvImportPreview.duplicateNameGroupCount}}</view>',
 '        <view wx:if="{{csvImportPreview.duplicateWarning}}" class="error">{{csvImportPreview.duplicateWarning}}</view>',
 '        <view class="error">确认后，CSV 中的四表数据将替换当前正式资产数据，不会追加、合并或按名称去重。</view>',
 '        <view class="muted">已有数据将按现有导入规则保留上一版快照，建议先导出 CSV 保存当前数据。</view>',
 '      </block>',''
].join('\n');
function stripPhase2da(p,s){
 if(!baseline.editable.includes(p))return s;
 let restored=s.replace(/\r\n/g,'\n');
 if(p===home+'.ts')restored=restored
  .replace("import { importPreflightDetails } from '../../ui-adapter/import-preflight';\n",'')
  .replace("import { navigateDataSafety } from '../../ui-adapter/data-safety-navigation';\n",'')
  .replace('null as (ReturnType<typeof ui.csvImport.preview> & ReturnType<typeof importPreflightDetails>) | null','null as ReturnType<typeof ui.csvImport.preview> | null')
  .replace("['settings','import','export','safety','transfer','verify']","['settings','import','export','transfer','verify']")
  .replace("    if (action === 'export') navigateDataSafety(this, 'export');\n    if (action === 'safety') navigateDataSafety(this, 'safety');","    if (action === 'export') wx.showToast({ title: 'CSV 导出界面尚未迁移', icon: 'none' });")
  .replace('      const preview = ui.csvImport.preview(file.text, file);\n      this.setData({ csvImportPreview: { ...preview, ...importPreflightDetails(file.text) } });','      this.setData({ csvImportPreview: ui.csvImport.preview(file.text, file) });');
 if(p===home+'.wxml')restored=restored.replace(preflight,'');
 if(p===drawer+'.wxml')restored=restored.replace(menu,'');
 if(p===drawer+'.ts')restored=restored.replace("['import', 'export', 'safety', 'settings', 'transfer', 'verify']","['import', 'export', 'settings', 'transfer', 'verify']");
 if(p==='miniprogram/app.json')restored=restored.replace('"pages/settings/index",\n    "pages/data-safety/index"','"pages/settings/index"');
 const separators=baseline.before[p].match(/\r?\n/g)||[];let line=0;
 return restored.replace(/\n/g,()=>separators[line++]||'\n');
}
function assertHistorical(f,hash){
 if(baseline.editable.includes(f.path))assert.equal(crypto.createHash('sha256').update(stripPhase2da(f.path,fs.readFileSync(path.join(root,f.path),'utf8'))).digest('hex').toUpperCase(),f.hash,f.path);
 else assert.equal(hash(f.path),f.hash,f.path);
}
module.exports={stripPhase2da,assertHistorical};
