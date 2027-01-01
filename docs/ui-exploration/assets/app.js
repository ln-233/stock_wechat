'use strict'
const root=document.querySelector('#app'),theme=document.body.className
const icons={menu:'view-list--text',back:'arrow-left--text',more:'ellipsis--text',plus:'add--white',add:'add--primary',next:'chevron-right--muted',settings:'setting--primary',file:'file--primary',import:'folder-import--primary',export:'folder-export--primary',close:'close--muted',history:'history--primary',check:'check--success',warning:'error-circle--danger'}
const ic=k=>`<img alt="" src="assets/${icons[k]?icons[k]+'.png':k+'.svg'}">`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,text,cls='',aria='')=>`<button type="button" class="${cls}" data-go="${id}" ${aria?'aria-label="'+aria+'"':''}>${text}</button>`
const more=id=>btn(id,ic('more'),'icon','更多操作')
const metric=(k,v,c='')=>`<div class="metric ${c}"><small>${k}</small><strong>${v}</strong></div>`
const box=s=>'<section>'+s+'</section>',row=(id,s,icon)=>btn(id,(icon?ic(icon):'')+s+ic('next'),'row')
const money=(n,p=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})
const labels=['当前资产','持仓中','关注中','已清仓'],sizes=['小','较小','标准','较大','大']
const data=[
['贵州茅台',1462.5,300,3,1535.63,1382.07],
['沪深300ETF',3.825,16800,4,4.016,3.614],
['招商银行',36.28,2400,2,38.09,34.28],
['中国平安',48.65,1800,3,51.08,45.97],
['中证红利ETF',1.326,20000,2,1.392,1.253],
['易方达中证海外中国互联网ETF',1.158,12500000,5,1.216,1.094],
['纳斯达克100ETF'],['长江电力'],['宁德时代'],
['美的集团',0,0,0,0,0,800,2864],['万科A',0,0,0,0,0,2000,-1380],['格力电器',0,0,0,0,0,600,750]]
function asset([name,cost,q,n,h,s,sold,gain],id){
const p=name.includes('ETF')?3:2
let records=Array.from({length:n||0},(_,i)=>({date:'2026-0'+(9-i)+'-16',q:q/n,price:+(cost+(i-(n-1)/2)*(p===3?.012:1.2)).toFixed(p)}))
let history=sold?[{date:'2026-09-28',price:20,q:sold,out:20+gain/sold}]:id===0?[{date:'2026-08-22',price:1430,q:100,out:1512},{date:'2026-06-12',price:1480,q:100,out:1475}]:[]
return {name,id,p,records,history,h,s,annual:10,drop:10}
}
const assets=data.map(asset),qty=a=>a.records.reduce((t,r)=>t+r.q,0),status=a=>qty(a)?1:a.history.length?3:2
let a=assets[0],filter=0,screen='home',overlay='',level=2,draft=2,mode='',pos=0,stack=[],rec=0,expanded=false,file='',note='',timer
const titles={home:'我的资产',settings:'设置',safety:'备份与恢复',export:'导出 CSV',import:'导入预览',add:'添加资产',rename:'修改名称',buy:'添加买入记录',sell:'卖出',dividend:'登记分红',params:'参数设置'}
const price=(v,x=a)=>v?money(v,x.p):'—'
function card(x){
const st=status(x),q=qty(x),cost=x.records.reduce((t,r)=>t+r.q*r.price,0)/q
let head=`<h3>${esc(x.name)}</h3>`
let body
if(st===3){
let g=x.history.reduce((t,r)=>t+r.q*(r.out-r.price),0)
head+=btn('reopen:'+x.id,ic('add')+'重新开仓','outline compact')
body='<div class="grid">'+metric('卖出次数',x.history.length)+metric('累计卖出数量',money(x.history.reduce((t,r)=>t+r.q,0),0))+metric('累计盈亏',(g>0?'+':'')+money(g),g>=0?'red':'green')+metric('最近卖出日期',x.history[0].date)+'</div>'
}else{
head+=`<span class="chip st${st}">${labels[st]}</span>${more('menu:'+x.id)}`
let facts=metric('记录数',x.records.length)+metric('持仓数量',money(q,0))+metric('平均成本',price(cost,x))
let prices=metric('收割价',q?price(x.h,x):'—','red')+metric('播种价',q?price(x.s,x):'—','green')
body=`<div class="panel"><div class="facts">${facts}</div><div class="prices">${prices}</div></div>`
}
return `<section class="asset"><button type="button" class="cover" aria-label="${esc(x.name)}${st===3?'卖出记录':'详情'}" data-go="${st===3?'history':'detail'}:${x.id}"></button><div class="heading">${head}</div>${body}</section>`
}
function empty(title,desc='',extra=''){return box('<div class="empty">'+ic('wallet')+'<h3>'+title+'</h3><p>'+desc+'</p>'+extra+'</div>')}
function home(){
if(mode==='loading')return empty('正在加载资产','正在读取本地持仓数据',btn('reset','完成加载','outline'))
if(mode==='error')return empty('数据加载失败','无法读取本地持仓数据',btn('reset','重新加载','primary'))
const all=mode==='empty'?[]:assets,group=i=>all.filter(x=>i?status(x)===i:status(x)!==3)
let tabs=labels.map((l,i)=>btn('filter:'+i,ic(['layers','trend-white','star','archive'][i])+`<span>${l}</span><b>${group(i).length}</b>`,filter===i?'active':'')).join('')
let list=group(filter)
if(mode==='long')list=[assets.find(x=>x.id===5),...list.filter(x=>x.id!==5)].filter(Boolean)
return `<div class="overview"><h2>资产总览</h2><div class="tabs">${tabs}</div></div>`+
(list.length?list.map(card).join(''):empty('暂无'+labels[filter],'可从右下角添加股票或 ETF'))
}
function detail(history){
let rows=history?a.history:a.records
let intro=history?box('<h2>卖出记录</h2><small>共 '+rows.length+' 条卖出记录</small>'):`<div class="grid param">${metric('年化收益',a.annual+'%')+metric('下跌台阶',a.drop+'%')}</div>${box(row('history','查看卖出记录','history'))}<h2 class="sub">持仓记录 <small>${rows.length} 条</small></h2>`
return intro+(rows.length?rows.map((r,i)=>box(`<div class="heading"><h3>${r.date}</h3>${more((history?'undo:':'record:')+i)}</div><div class="grid">`+metric('买入价',price(r.price))+ (history?metric('卖出价',price(r.out))+metric('数量',money(r.q,0))+metric('收益',money((r.out-r.price)*r.q),r.out>=r.price?'red':'green'):metric('剩余数量',money(r.q,0))+metric('播种价',price(a.s),'green')+metric('收割价',price(a.h),'red'))+'</div>')).join(''):empty(history?'暂无卖出记录':'暂无持仓记录'))
}
function form(){
const fields={add:['股票名称'],rename:['股票名称'],buy:['买入日期','买入价格','买入数量'],sell:['卖出价格','卖出数量','卖出日期'],dividend:['分红日期','每十份分红价格'],params:['年化收益率 (%)','下跌台阶 (%)']}
const vals={rename:[a.name],params:[a.annual,a.drop],sell:[a.h,a.records[rec]?.q]}[screen]||[]
return '<form>'+box('<h2>'+(screen==='add'?'添加股票 / ETF / 基金':esc(a.name))+'</h2><p>'+({add:'添加后即可记录买入、卖出和分红。',sell:'剩余数量 '+a.records[rec]?.q,params:'下跌台阶 = (1 − 播种价 ÷ 收割价) × 100%'}[screen]||titles[screen])+'</p>'+fields[screen].map((s,i)=>{
const date=s.includes('日期'),name=s==='股票名称',int=s.includes('数量')
return `<label>${s}<input name="v" required type="${date?'date':name?'text':'number'}" value="${date?'2026-10-04':esc(vals[i]??'')}" ${date||name?'':'min="'+(int?1:0.0001)+'" step="'+(int?1:'any')+'"'} ${int&&screen==='sell'?'max="'+a.records[rec].q+'"':''} placeholder="请输入${s}"></label>`
}).join(''))+'<button class="primary">保存</button>'+btn('back','取消','plain')+'</form>'
}
function settings(){
return box('<h2>字体大小</h2><p id="sizeName">'+sizes[draft]+'</p><input aria-label="字体大小" type="range" min="0" max="4" value="'+draft+'"><div class="ends">小<span>标准</span>大</div>')+'<h2 class="sub">效果预览</h2><div id="sample" style="'+fonts(draft)+'" inert>'+card(asset(data[0],0))+'</div>'+btn('default','恢复默认','outline')+btn('saveFont','保存设置','primary')
}
const summary=()=>'<div class="grid">'+metric('资产',assets.length)+metric('买入记录',assets.reduce((n,x)=>n+x.records.length+x.history.length,0))+metric('卖出记录',assets.reduce((n,x)=>n+x.history.length,0))+metric('分红记录',dividends)+'</div>'
let dividends=2,snapshot=''
function safety(){
if(screen==='import')return box('<h2>导入预览 · 示例 CSV</h2><p>示例文件已通过模拟校验</p>'+summary()+'<p>隐藏记录 0　归档资产 0　同名组 0</p><p>整体替换本机四表数据，按 ID 保留，不追加、不按名称合并。建议先导出备份。</p>')+btn('confirmImport','确认导入','primary')+btn('back','取消','plain')
const exp=box('<h2>外部备份</h2><p>导出全部资产和交易记录。</p>'+(snapshot||summary())+(file?'<p>stock-20261004.csv<br>'+file+'</p>'+btn('send','发送文件','primary')+btn('generate','重新生成','plain'):btn('generate','生成 CSV 文件','primary')))
if(screen==='export')return exp
if(mode==='abnormal')return box('<h2>需要核对本机数据</h2><p>暂时无法确认当前版本，已暂停写入。请先核对数据。</p>'+btn('check','重新核对','primary')+row('versions','选择本机版本')+row('import','从外部 CSV 恢复')+row('legacy','查看旧版备份'))+exp
return exp+box('<div class="heading"><h3>本机恢复点</h3><span class="chip">可用</span></div><p>上一版本 · 2026-10-03 18:30</p>'+row('expand',expanded?'收起详情':'查看详情')+(expanded?'<div class="grid">'+metric('资产',12)+metric('买入记录',23)+metric('卖出记录',5)+metric('分红记录',2)+'</div>':'')+btn('restore','恢复上一版本','outline'))
}
function modal(){
if(!overlay)return ''
const draw=overlay==='drawer'
const menus={drawer:'<div class="heading"><h2>资产持仓管理</h2>'+btn('dismiss',ic('close'),'icon','关闭')+'</div><p>数据管理</p>'+box(row('import','导入数据库','import')+row('export','导出 CSV','export')+row('safety','备份与恢复','file'))+'<p>偏好设置</p>'+box(row('settings','设置','settings')),
menu:[['rename','修改名称'],['history','卖出记录'],['remove','删除资产']],record:[['sell','卖出'],['delete','删除']],undo:[['rollback','卖出撤回']],operations:[['buy','添加买入记录'],['dividend','登记分红'],['params','参数设置']],send:[['sent','模拟发送成功']],versions:[['restore','10 月 3 日 · 12 项资产'],['restore','10 月 2 日 · 11 项资产']],legacy:[['restore','旧版备份 · 10 项资产']],duplicate:[['existing','查看已有资产']]}
const warn={remove:'删除资产及其关联记录？',delete:'删除这条买入记录？',rollback:'撤回这笔卖出并恢复对应持仓？',restore:'恢复会将所选数据发布为新版本，当前数据将成为上一版本。请先导出备份。',confirmImport:'导入将整体替换当前资产与交易记录，是否继续？'}
const title={operations:'添加操作',send:'发送文件',versions:'选择需要恢复的版本',legacy:'旧版备份',duplicate:'已存在同名资产'}[overlay]||esc(a.name)
let content=draw?menus.drawer:'<h3>'+title+'</h3>'+(warn[overlay]?'<p>'+warn[overlay]+'</p>'+btn('yes','确认','primary'):menus[overlay].map(([k,v])=>btn(k,v,'choice '+(['remove','delete','rollback'].includes(k)?'red':''))).join(''))+btn('dismiss','取消','plain')
return `<div class="mask">${btn('dismiss','','shade','关闭')}<aside role="dialog" class="${draw?'drawer':warn[overlay]?'dialog':'sheet'}">${content}</aside></div>`
}
function fonts(i){return '--body:'+ [12.5,13.5,14,15,16][i]+'px;--label:'+ [11,11.5,12,13,14][i]+'px;--title:'+ [15.5,16,17,18.5,20][i]+'px;--num:'+ [20,21,22,24,25][i]+'px;--nav:'+ [17,18,19,20,21][i]+'px'}
function render(y=0){
const main=screen==='home',locked=mode==='locked'
const body=main?home():['history','detail'].includes(screen)?detail(screen==='history'):screen==='settings'?settings():['safety','export','import'].includes(screen)?safety():form()
root.style.cssText=fonts(level)
root.innerHTML=`<header>${btn(main?'drawer':'back',ic(main?'menu':'back'),'icon',main?'菜单':'返回')}<h1>${titles[screen]||esc(a.name)}</h1><div class="capsule" aria-hidden="true">${ic('more')}<i></i></div></header><div class="scroll" ${overlay?'inert':''}>${locked?'<p class="notice">本机数据待核对，当前仅可查看。</p>':''}${body}<footer>交互原型 · 模拟数据</footer></div>`+((main||screen==='detail')&&!['loading','error'].includes(mode)?btn(main?'add':'operations',ic('plus')+(main?'添加资产':'添加操作'),'fab'):'')+modal()+'<output role="status"></output>'
root.querySelector('.scroll').scrollTop=y
if(locked)root.querySelectorAll('.fab,.compact,button[data-go^="record:"],button[data-go^="undo:"],button[data-go="rename"],button[data-go="remove"],button[data-go="confirmImport"],button[data-go="restore"]').forEach(el=>el.disabled=true)
}
const topY=()=>root.querySelector('.scroll').scrollTop
function toast(s){clearTimeout(timer);let o=root.querySelector('output');o.textContent=s;timer=setTimeout(()=>o.textContent='',2100)}
function go(s){stack.push([screen,a,topY()]);overlay='';screen=s;draft=level;render()}
function back(){let [s,x,y]=stack.pop()||['home',a,0];screen=s;a=x;overlay='';render(y)}
function reset(){screen='home';stack=[];overlay=mode='';filter=0;render()}
function refreshPrices(){const q=qty(a),v=a.records.reduce((t,r)=>t+r.price*r.q,0)/q;a.h=v*1.05;a.s=a.h*(1-a.drop/100)}
let duplicate
function act(value){
let [id,n]=value.split(':'),y=topY(),prev=overlay
overlay=''
if(n!==undefined&&['record','undo'].includes(id))rec=+n
else if(n!==undefined&&id!=='filter')a=assets.find(x=>x.id===+n)
if(id==='back')return back()
if(id==='reset')return reset()
if(id==='filter'){filter=+n;mode=mode==='long'?'':mode;y=0}
else if(id==='reopen'){go('detail');return go('buy')}
else if(id==='existing'){a=duplicate;return go('detail')}
else if(titles[id]||id==='history'||id==='detail')return go(id)
else if(id==='default')draft=2
else if(id==='saveFont'){level=draft;back();return toast('已保存字号')}
else if(id==='expand')expanded=!expanded
else if(id==='generate'){snapshot=summary();file='文件已生成 · 尚未发送'}
else if(id==='sent')file='已通过模拟发送'
else if(id==='check'){mode='';render();return toast('模拟核对完成')}
else if(id==='yes'){
if(prev==='remove'){assets.splice(assets.indexOf(a),1)}
if(prev==='delete'){a.records.splice(rec,1);refreshPrices()}
if(prev==='rollback'){let r=a.history.splice(rec,1)[0];a.records.unshift(r);refreshPrices()}
if(prev==='confirmImport'||prev==='restore'){render(y);return toast('演示完成，未替换数据')}
render(y);return toast('已更新模拟记录')
}
else if(id!=='dismiss')overlay=id
render(y)
}
root.onclick=e=>{let b=e.target.closest('[data-go]');if(b&&!b.disabled)act(b.dataset.go)}
root.oninput=e=>{if(e.target.type==='range'){draft=+e.target.value;root.querySelector('#sample').style.cssText=fonts(draft);root.querySelector('#sizeName').textContent=sizes[draft]}}
root.onsubmit=e=>{
e.preventDefault()
let [v,w,z]=new FormData(e.target).getAll('v')
if(screen==='add'||screen==='rename'){
v=v.trim();if(!v)return toast('请输入股票名称')
duplicate=assets.find(x=>x.name===v&&(screen==='add'||x!==a))
if(duplicate){overlay='duplicate';return render()}
if(screen==='add'){assets.unshift(asset([v],Date.now()));return reset()}
a.name=v
}
if(screen==='buy'){a.records.unshift({date:v,price:+w,q:+z});refreshPrices()}
if(screen==='sell'){let r=a.records[rec];a.history.unshift({date:z,price:r.price,q:+w,out:+v});r.q-=+w;if(!r.q)a.records.splice(rec,1);refreshPrices()}
if(screen==='params'){a.annual=+v;a.drop=+w;refreshPrices()}
if(screen==='dividend')dividends++
back();toast('已保存模拟记录')
}
window.onkeydown=e=>{if(e.key==='Escape'){if(overlay)act('dismiss');else if(screen!=='home')back()}}
window.onmessage=e=>{
if(e.source!==parent||!e.data||!Number.isInteger(e.data.font))return
const i=e.data.scene;level=draft=e.data.font
if(i===null)return render(topY())
reset();a=assets.find(x=>qty(x))||assets[0];rec=0;expanded=false
if(i<4)filter=i
if(i===12)overlay='drawer'
if(i>=17)mode=['abnormal','empty','loading','error','locked','long'][i-17]
if(i===11){a=assets.find(x=>status(x)===3)||a;go('detail');return go('buy')}
if([7,8,9,10].includes(i))go('detail')
let dest=({4:'detail',5:'history',6:'add',7:'buy',8:'dividend',9:qty(a)?'sell':'buy',10:'params',13:'settings',14:'safety',15:'export',16:'import',17:'safety'})[i]
if(dest)return go(dest)
render()
}
render()
