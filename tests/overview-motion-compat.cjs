// Strip only the exact user-authorized Home indicator markup/rules for historical
// byte locks. New motion tests check these live rules and all other source bytes.
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/home-filter-motion-baseline.json'),'utf8'));
const home='miniprogram/pages/home/index';
const indicatorLine='            <view class="selection-indicator indicator-{{filter}}" aria-hidden="{{true}}"></view>\n';
const selectedRule='.overview-metric.selected{background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 2rpx rgba(255,255,255,.65)}';
const indicatorRules=[
 '.selection-indicator{position:absolute;top:0;bottom:0;left:0;width:calc(25% - .75rpx);border-radius:24rpx;background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 2rpx rgba(255,255,255,.65);pointer-events:none;z-index:0;transform:translate3d(0,0,0);transition:transform 180ms cubic-bezier(.2,.8,.2,1)}',
 '.selection-indicator.indicator-CURRENT{transform:translate3d(0,0,0)}',
 '.selection-indicator.indicator-HOLDING{transform:translate3d(calc(100% + 1rpx),0,0)}',
 '.selection-indicator.indicator-WATCHING{transform:translate3d(calc(200% + 2rpx),0,0)}',
 '.selection-indicator.indicator-CLEARED{transform:translate3d(calc(300% + 3rpx),0,0)}',
 '.overview-metric,.overview-divider{position:relative;z-index:1}'
].join('\n');
function stripMotion(p,s){
 s=require('./phase2da-compat.cjs').stripPhase2da(p,s);
 if(!baseline.editable.includes(p))return s;
 let restored=s.replace(/\r\n/g,'\n');
 if(p===home+'.wxml')restored=restored.replace(indicatorLine,'');
 else restored=restored.replace(indicatorRules,selectedRule);
 // Preserve the original per-line CRLF/LF pattern (historical files mix both).
 // This normalizes newline encoding only, never source content or extra lines.
 const separators=baseline.before[p].match(/\r?\n/g)||[];let line=0;
 return restored.replace(/\n/g,()=>separators[line++]||'\n');
}
function assertHistorical(f,hash){
 if(baseline.editable.includes(f.path)){
  const restored=stripMotion(f.path,fs.readFileSync(path.join(root,f.path),'utf8'));
  assert.equal(crypto.createHash('sha256').update(restored).digest('hex').toUpperCase(),f.hash,f.path);
 }else require('./phase2da-compat.cjs').assertHistorical(f,hash);
}
module.exports={stripMotion,assertHistorical};
