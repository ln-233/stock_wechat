require('./storage-v2-legacy.cjs');
const fs=require('./storage-v2-legacy.cjs').historicalFs(require('fs')),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),load=p=>require(path.join(root,'.test-build',p));
const {emptyState,cloneState}=load('models/state.js'),{validateState}=load('models/validate.js');
const {AssetService}=load('services/asset-service.js'),{AssetRepository}=load('repositories/asset-repository.js');
const {SnapshotStorage,MAX_SNAPSHOT_BYTES,parseJsonBackup,utf8Bytes}=load('storage/snapshot.js'),{MemoryStorage}=load('storage/adapter.js');
const {calculatePrices}=load('domain/prices.js'),q=load('domain/queries.js'),op=load('domain/operations.js');
const {importFlutterCsv,fieldMap}=load('utils/flutter-csv.js'),{runBusinessRegression}=load('domain/regression.js');
const now=new Date(2026,9,1,12),expected=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/flutter-expected.json'),'utf8'));
const results=[];
function test(name,body){try{body();results.push({name,status:'PASS'});}catch(error){results.push({name,status:'FAIL',error:String(error)});console.error('FAIL',name,error.stack);}}
function setup(){const adapter=new MemoryStorage(),storage=new SnapshotStorage(adapter),repository=new AssetRepository(storage),service=new AssetService(repository,()=>new Date(now));return {adapter,storage,repository,service};}
function holding(){const env=setup();env.a=env.service.createAsset('资产A');env.b=env.service.addBuy(env.a,'2026.09.01',100,100);return env;}
const tableNames={stock_overview:'stockOverviews',buy_record:'buyRecords',sell_record:'sellRecords',parameter_record:'parameterRecords'};
function normalizeTables(state){return Object.fromEntries(Object.entries(tableNames).map(([old,key])=>[old,state[key].map(row=>Object.fromEntries(Object.entries(fieldMap[key]).map(([field,newField])=>[field,row[newField]])))]));}
function withoutStamps(tables){return Object.fromEntries(Object.entries(tables).map(([table,rows])=>[table,rows.map(row=>Object.fromEntries(Object.entries(row).filter(([k])=>!['created_at','updated_at'].includes(k))))]));}
function stage(env,name){
 test('Dart ↔ TypeScript '+name,()=>assert.deepEqual(normalizeTables(env.service.getState()),expected.snapshots[name]));
 test('Flutter SQL ↔ TypeScript '+name,()=>{
  const actual=env.service.getAssets(),sql=expected.sqlSummaries[name].getAssetOverviewSummaries;
  assert.equal(actual.length,sql.length);
  const fields={id:'id',stock_name:'stockName',archived:'archived',active_buy_count:'activeBuyCount',recordCount:'recordCount',holdingQuantity:'holdingQuantity',holdingCost:'holdingCost',averageCost:'averageCost',lowestSellPrice:'lowestSellPrice',lowestNextBuyPrice:'lowestNextBuyPrice',sell_count:'sellCount',totalSellQuantity:'totalSellQuantity',realizedProfit:'realizedProfit',latestSellDate:'latestSellDate'};
  sql.forEach((row,i)=>{for(const [old,key] of Object.entries(fields))assert.equal(actual[i][key],row[old],name+' '+key);});
  const cleared=env.service.getClearedAssets(),clearedSql=expected.sqlSummaries[name].getClearedAssetSummaries;
  assert.deepEqual(cleared.map(r=>r.id),clearedSql.map(r=>r.overview_id));
  clearedSql.forEach((r,i)=>{assert.equal(cleared[i].realizedProfit,r.profit);assert.equal(cleared[i].holdingQuantity,r.active_quantity);assert.equal(cleared[i].totalSellQuantity,r.total_sell_quantity);assert.equal(cleared[i].latestSellDate,r.latest_sell_date);});
 });
}
const env=setup();env.service.createAsset('资产A');env.service.createAsset('资产B');stage(env,'create');
const b1=env.service.addBuy(1,'2026.09.01',100,100);stage(env,'buy');
const b2=env.service.addBuy(1,'2026.08.31',80,50);stage(env,'multiple_buy');
const partial=env.service.sell(b1,'2026.10.01',110,40);stage(env,'partial_sell');
env.service.applyDividend(1,1);stage(env,'dividend');env.service.updateParameters(1,12,5);stage(env,'parameters');
const full2=env.service.sell(b2,'2026.10.01',90,50);stage(env,'one_lot_full');
const full1=env.service.sell(b1,'2026.10.01',120,60);stage(env,'all_cleared');
env.service.rollbackSell(partial);stage(env,'rollback_older_partial_after_full');env.service.rollbackSell(full1);stage(env,'rollback_full');env.service.rollbackSell(full2);stage(env,'rollback_all');
env.service.renameAsset(1,'资产A改名');stage(env,'rename');env.service.deleteBuy(b2);stage(env,'delete_buy');env.service.sell(b1,'2026.10.01',130,10);env.service.deleteAsset(1);stage(env,'delete_asset');
for(const days of [0,30,31,365,-1,-365])test('Dart 价格日期天数 '+days,()=>{const date=new Date(2026,9,1);date.setDate(date.getDate()-days);const text=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('.');assert.deepEqual(calculatePrices(100,text,.15,.97,now),expected.priceCases[String(days)]);});
test('Dart 负半天向零截断',()=>assert.deepEqual(calculatePrices(100,'2026.10.02',.15,.97,now),expected.priceCases.future_half_day));
test('最小页可复用业务回归',()=>{const report=runBusinessRegression();assert.equal(report.length,7);assert(report.every(r=>r.passed));});
test('创建名称 trim 与重名',()=>{const {service}=setup();service.createAsset('  A  ');service.createAsset('A');assert.deepEqual(service.getState().stockOverviews.map(a=>a.stockName),['A','A']);});
test('空名称拒绝且无提交',()=>{const e=setup();assert.throws(()=>e.service.createAsset(' '));assert.equal(e.service.getState().metadata.revision,0);});
test('默认参数/状态 watching',()=>{const e=setup();e.service.createAsset('A');assert.equal(e.service.getAssets()[0].assetStatus,'watching');assert.equal(e.service.getAssets()[0].hasRecords,false);});
test('一笔买入汇总原始精度',()=>{const e=holding(),a=e.service.getAssets()[0];assert.equal(a.holdingQuantity,100);assert.equal(a.holdingCost,10000);assert.equal(a.averageCost,100);assert.equal(a.lowestNextBuyPrice,expected.sqlSummaries.buy.getAssetOverviewSummaries[0].lowestNextBuyPrice);assert.equal(a.recordCount,1);assert.equal(a.assetStatus,'holding');});
test('持仓按播种价排序；同价按原 ID',()=>{const e=holding();e.service.addBuy(e.a,'2026.09.01',80,20);e.service.addBuy(e.a,'2026.09.01',80,10);assert.deepEqual(e.service.getBuyRecords(e.a).map(b=>b.id),[2,3,1]);});
for(const qty of [0,-1,1.5,101,Number.MAX_SAFE_INTEGER+1])test('拒绝卖出数量 '+qty,()=>{const e=holding(),before=e.storage.exportJson();assert.throws(()=>e.service.sell(e.b,'2026.10.01',110,qty));assert.equal(e.storage.exportJson(),before);});
for(const price of [0,-1,Infinity,NaN])test('拒绝买入价格 '+price,()=>{const e=holding();assert.throws(()=>e.service.addBuy(e.a,'2026.09.01',price,1));assert.equal(e.service.getState().buyRecords.length,1);});
test('拒绝未来日期输入',()=>{const e=holding();assert.throws(()=>e.service.addBuy(e.a,'2026.10.02',10,1));});
test('无效日期拒绝，无溢出自动纠正',()=>{const e=holding();assert.throws(()=>e.service.addBuy(e.a,'2026.02.30',10,1));});
test('卖出一份边界',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,1);assert.equal(e.service.getState().buyRecords[0].residualQuantity,99);assert.equal(e.service.getState().buyRecords[0].dr,0);});
test('全部卖出残量/dr/清仓',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,100);assert.equal(e.service.getState().buyRecords[0].dr,1);assert.equal(e.service.getState().buyRecords[0].residualQuantity,0);assert.equal(e.service.getClearedAssets().length,1);});
test('撤回部分卖出恢复数量与收益',()=>{const e=holding(),s=e.service.sell(e.b,'2026.10.01',110,40);e.service.rollbackSell(s);const state=e.service.getState();assert.equal(state.buyRecords[0].residualQuantity,100);assert.equal(state.sellRecords[0].dr,1);assert.equal(e.service.getAssets()[0].realizedProfit,0);});
test('撤回全部卖出保留两种价格',()=>{const e=holding(),before=e.service.getState().buyRecords[0],s=e.service.sell(e.b,'2026.10.01',110,100);e.service.rollbackSell(s);const after=e.service.getState().buyRecords[0];assert.equal(after.residualQuantity,100);assert.equal(after.dr,0);assert.equal(after.sellPrice,before.sellPrice);assert.equal(after.nextBuyPrice,before.nextBuyPrice);assert.equal(e.service.getClearedAssets().length,0);});
test('手动删除买入后撤回按 dr 覆盖数量',()=>{const e=holding(),s=e.service.sell(e.b,'2026.10.01',110,40);e.service.deleteBuy(e.b);e.service.rollbackSell(s);assert.equal(e.service.getState().buyRecords[0].residualQuantity,40);});
test('重复撤回拒绝且不重复增量',()=>{const e=holding(),s=e.service.sell(e.b,'2026.10.01',110,40);e.service.rollbackSell(s);assert.throws(()=>e.service.rollbackSell(s));assert.equal(e.service.getState().buyRecords[0].residualQuantity,100);});
test('分红单笔成本/价格与数量',()=>{const e=holding();e.service.applyDividend(e.a,1);const b=e.service.getState().buyRecords[0];assert.equal(b.buyPrice,99.9);assert.equal(b.residualQuantity,100);assert.equal(b.sellPrice,101.14875);assert.equal(b.nextBuyPrice,98.1142875);});
test('分红允许负买价；不更改历史卖出快照',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,40);e.service.applyDividend(e.a,1100);const state=e.service.getState();assert.equal(state.buyRecords[0].buyPrice,-10);assert.equal(state.sellRecords[0].buyPrice,100);assert.equal(e.service.getAssets()[0].realizedProfit,400);});
test('分红仅有效买入；清仓分红无数据变化',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,100);const before=e.service.getState().buyRecords[0];e.service.applyDividend(e.a,100);assert.deepEqual(e.service.getState().buyRecords[0],before);});
test('零分红仍重算有效记录',()=>{const e=holding();e.repository.transaction(s=>{s.buyRecords[0].sellPrice=1;});e.service.applyDividend(e.a,0);assert.equal(e.service.getState().buyRecords[0].sellPrice,101.25);});
test('负分红拒绝',()=>{const e=holding();assert.throws(()=>e.service.applyDividend(e.a,-1));});
test('100% 下跌参数允许播种为零',()=>{const e=holding();e.service.updateParameters(e.a,100,100);assert.equal(e.service.getState().parameterRecords[0].dropStep,0);assert.equal(e.service.getState().buyRecords[0].nextBuyPrice,0);});
for(const [annual,drop] of [[0,3],[15,0],[101,3],[15,101],[-1,3]])test('拒绝参数 '+annual+'/'+drop,()=>{const e=holding();assert.throws(()=>e.service.updateParameters(e.a,annual,drop));});
test('参数更新涵盖软删参数行；读取首条有效行',()=>{const e=holding();e.repository.transaction(s=>{s.parameterRecords.push({...s.parameterRecords[0],id:2,dr:1});s.metadata.nextIds.parameterRecords=3;});e.service.updateParameters(e.a,12,5);assert(e.service.getState().parameterRecords.every(p=>p.annualPercentageRate===.12));});
test('默认参数回退：参数表为空仍能买入',()=>{const e=setup(),a=e.service.createAsset('A');e.repository.transaction(s=>{s.parameterRecords[0].dr=1;});e.service.addBuy(a,'2026.09.01',100,10);assert.equal(e.service.getState().buyRecords[0].sellPrice,101.25);});
test('首页读取不重算，进入详情才重算',()=>{const e=holding();e.repository.transaction(s=>{s.buyRecords[0].sellPrice=1;});assert.equal(e.service.getAssets()[0].lowestSellPrice,1);e.service.openAsset(e.a);assert.equal(e.service.getAssets()[0].lowestSellPrice,101.25);});
test('进入详情 1e-6 差异门槛',()=>{const e=holding();e.repository.transaction(s=>{s.buyRecords[0].sellPrice+=.0000005;});const before=e.service.getState().buyRecords[0];e.service.openAsset(e.a);assert.deepEqual(e.service.getState().buyRecords[0],before);});
test('归档字段保存；两类列表排除',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,100);e.repository.transaction(s=>{s.stockOverviews[0].archived=1;});assert.equal(e.service.getAssets().length,0);assert.equal(e.service.getClearedAssets().length,0);assert.equal(q.summarize(e.service.getState(),e.service.getState().stockOverviews[0]).assetStatus,'archived');});
test('清仓要求有效卖出存在',()=>{const e=holding();e.service.deleteBuy(e.b);assert.equal(e.service.getClearedAssets().length,0);assert.equal(e.service.getAssets()[0].assetStatus,'watching');});
test('清仓以有效余量总和0判断，非记录数',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,100);e.repository.transaction(s=>{s.buyRecords[0].dr=0;});assert.equal(e.service.getClearedAssets().length,1);assert.equal(e.service.getAssets()[0].recordCount,1);});
test('删除资产软删三个集合，保留卖出',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,10);e.service.deleteAsset(e.a);const s=e.service.getState();assert.equal(s.stockOverviews[0].dr,1);assert.equal(s.buyRecords[0].dr,1);assert.equal(s.parameterRecords[0].dr,1);assert.equal(s.sellRecords[0].dr,0);assert.equal(s.stockOverviews.length,1);assert.equal(e.service.getClearedAssets().length,0);});
test('卖出历史按原日期文本降序，同日 ID 次序',()=>{const e=holding();e.service.sell(e.b,'2026.09.30',110,1);e.service.sell(e.b,'2026.10.01',110,1);e.service.sell(e.b,'2026.10.01',110,1);assert.deepEqual(e.service.getSellHistory(e.a).map(s=>s.id),[2,3,1]);});
test('所有字段重启持久化，无缓存依赖',()=>{const e=holding();const sell=e.service.sell(e.b,'2026.10.01',110,40);e.service.applyDividend(e.a,1);e.service.updateParameters(e.a,12,5);e.service.rollbackSell(sell);e.repository.transaction(s=>{s.stockOverviews[0].archived=1;});const before=e.service.getState(),after=new AssetService(new AssetRepository(new SnapshotStorage(e.adapter)),()=>now).getState();assert.deepEqual(after,before);assert.equal(after.sellRecords[0].buyRecordId,after.buyRecords[0].id);});
test('主快照写入失败不落半笔交易',()=>{const e=holding(),before=e.storage.exportJson();e.adapter.failKey=e.storage.key;assert.throws(()=>e.service.sell(e.b,'2026.10.01',110,40));assert.equal(e.storage.exportJson(),before);});
test('备份写入失败阻止主提交',()=>{const e=holding(),before=e.storage.exportJson();e.adapter.failKey=e.storage.key+'.backup';assert.throws(()=>e.service.sell(e.b,'2026.10.01',110,40));assert.equal(e.storage.exportJson(),before);});
test('失败写入不消耗 ID',()=>{const e=holding();e.adapter.failKey=e.storage.key;assert.throws(()=>e.service.sell(e.b,'2026.10.01',110,40));e.adapter.failKey=null;assert.equal(e.service.sell(e.b,'2026.10.01',110,40),1);});
test('事务抛错回滚内存',()=>{const e=holding(),before=e.storage.exportJson();assert.throws(()=>e.repository.transaction(s=>{s.buyRecords[0].residualQuantity=1;throw Error('中断');}));assert.equal(e.storage.exportJson(),before);});
test('revision 拒绝过期提交',()=>{const e=holding(),next=cloneState(e.service.getState());e.service.renameAsset(e.a,'B');next.metadata.revision++;assert.throws(()=>e.storage.saveState(next,next.metadata.revision-1));assert.equal(e.service.getAssets()[0].stockName,'B');});
test('损坏主快照不静默清空，显式恢复上一版',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,40);e.adapter.values.set(e.storage.key,'bad');assert.throws(()=>e.service.getState());const recovered=e.storage.recoverBackup();assert.equal(recovered.buyRecords[0].residualQuantity,100);assert.equal(recovered.sellRecords.length,0);});
test('主快照丢失但备份存在时阻止初始化覆盖',()=>{const e=holding();e.adapter.values.delete(e.storage.key);assert.throws(()=>e.service.createAsset('A'));});
test('校验和修改检测',()=>{const e=holding(),envelope=JSON.parse(e.adapter.values.get(e.storage.key));envelope.payload=envelope.payload.replace('资产A','资产B');e.adapter.values.set(e.storage.key,JSON.stringify(envelope));assert.throws(()=>e.service.getState());});
test('容量失败保留原快照',()=>{const e=holding(),before=e.storage.exportJson();assert.throws(()=>e.service.renameAsset(e.a,'中'.repeat(MAX_SNAPSHOT_BYTES)));assert.equal(e.storage.exportJson(),before);assert.equal(utf8Bytes('A中😀'),8);});
test('JSON 完整备份恢复保留 dr/archived/关系',()=>{const e=holding();e.service.sell(e.b,'2026.10.01',110,100);const restored=parseJsonBackup(e.storage.exportJson());const target=setup();target.repository.replaceState(restored);assert.deepEqual(normalizeTables(target.service.getState()),normalizeTables(restored));});
test('未来 schemaVersion 拒绝，不覆盖',()=>{const e=holding();const invalid=JSON.parse(e.storage.exportJson());invalid.schemaVersion=2;assert.throws(()=>parseJsonBackup(JSON.stringify(invalid)));});
test('损坏关系与 ID 序列拒绝',()=>{const e=holding();let s=e.service.getState();s.buyRecords[0].overviewId=99;assert.throws(()=>validateState(s));s=e.service.getState();s.metadata.nextIds.buyRecords=1;assert.throws(()=>validateState(s));});
function quote(v){const s=String(v);return /[,"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;}
function csvFor(state,legacy=false){return Object.entries(tableNames).map(([name,key])=>{const entries=Object.entries(fieldMap[key]).filter(([old])=>!legacy||!['archived','created_at','updated_at'].includes(old));return 'Table: '+name+'\n'+entries.map(([old])=>old).join(',')+'\n'+state[key].map(row=>entries.map(([,field])=>quote(row[field])).join(',')).join('\n')+'\n';}).join('');}
const csvState=holding();csvState.service.sell(csvState.b,'2026.10.01',110,100);csvState.repository.transaction(s=>{s.stockOverviews[0].stockName='名称,"引号"\n多行';s.stockOverviews[0].archived=1;});const validCsv=csvFor(csvState.service.getState());
fs.writeFileSync(path.join(__dirname,'fixtures/flutter-sample.csv'),validCsv);
test('四表 CSV 多行/逗号/双引号/软删/归档/关系',()=>assert.deepEqual(normalizeTables(importFlutterCsv(validCsv).state),normalizeTables(csvState.service.getState())));
test('CSV CRLF/BOM/表顺序变化',()=>{const csv=validCsv.split('Table: ').filter(Boolean).reverse().map(s=>'Table: '+s).join('');assert.equal(importFlutterCsv('\ufeff'+csv.replaceAll('\n','\r\n')).state.sellRecords[0].buyRecordId,1);});
test('旧版 CSV 补默认元数据字段',()=>{const s=importFlutterCsv(csvFor(csvState.service.getState(),true)).state;assert.equal(s.stockOverviews[0].archived,0);assert.equal(s.buyRecords[0].createdAt,'');});
test('空表 CSV 保留四个表头',()=>assert.equal(importFlutterCsv(csvFor(emptyState())).state.stockOverviews.length,0));
test('CSV 合并遵循相同 ID 替换及追加',()=>{const e=holding();e.service.createAsset('额外资产');const imported=importFlutterCsv(validCsv,e.service.getState()).state;assert.equal(imported.stockOverviews.length,2);assert.equal(imported.stockOverviews[0].stockName,'名称,"引号"\n多行');});
test('CSV 数值坏值拒绝',()=>assert.throws(()=>importFlutterCsv(validCsv.replace(',100,101.25,',',oops,101.25,'))));
test('CSV 空数值无法区分 NULL 明确拒绝',()=>assert.throws(()=>importFlutterCsv(validCsv.replace(',100,101.25,',',,101.25,'))));
test('CSV 孤立关系拒绝且原状态不变',()=>{const e=holding(),before=e.storage.exportJson();assert.throws(()=>importFlutterCsv(validCsv.replace('1,1,1,2026.10.01','1,1,999,2026.10.01'),e.service.getState()));assert.equal(e.storage.exportJson(),before);});
test('CSV 未闭合引号拒绝',()=>assert.throws(()=>importFlutterCsv('Table: stock_overview\nid,stock_name\n1,"bad')));
test('CSV 缺表拒绝',()=>assert.throws(()=>importFlutterCsv('Table: stock_overview\nid,stock_name\n1,A')));
test('CSV 重复段拒绝',()=>assert.throws(()=>importFlutterCsv(validCsv+'Table: stock_overview\nid,stock_name\n')));
test('CSV 表头重复/列数不一致拒绝',()=>{assert.throws(()=>importFlutterCsv(validCsv.replace('id,stock_name','id,id')));assert.throws(()=>importFlutterCsv(validCsv.replace('id,stock_name,dr','id,stock_name')));});
test('CSV 缺空表表头拒绝',()=>assert.throws(()=>importFlutterCsv('Table: stock_overview\nTable: buy_record\nid\nTable: sell_record\nid\nTable: parameter_record\nid\n')));
test('CSV 不允许非有限/非安全整数',()=>{assert.throws(()=>importFlutterCsv(validCsv.replace('1,1,2026.09.01','9007199254740992,1,2026.09.01')));});
test('开发验证命名空间独立',()=>{const adapter=new MemoryStorage(),prod=new AssetService(new AssetRepository(new SnapshotStorage(adapter))),dev=new AssetService(new AssetRepository(new SnapshotStorage(adapter,'stock.wechat.phase1.verify')));prod.createAsset('真实数据');dev.createAsset('测试数据');assert.equal(prod.getAssets()[0].stockName,'真实数据');assert.equal(dev.getAssets()[0].stockName,'测试数据');});
test('工程结构与所有页面资源匹配',()=>{const config=JSON.parse(fs.readFileSync(path.join(root,'project.config.json'),'utf8'));assert.equal(config.compileType,'miniprogram');assert(config.setting.useCompilerPlugins.includes('typescript'));const app=JSON.parse(fs.readFileSync(path.join(root,'miniprogram/app.json'),'utf8'));for(const page of app.pages)for(const ext of ['.ts','.json','.wxml','.wxss'])assert(fs.existsSync(path.join(root,config.miniprogramRoot,page+ext)));assert(!app.cloud);});
test('验证页 App/Page 和真实 wx 适配 API 模拟',()=>{
 const values=new Map();let registered;
 global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),getStorageSync:key=>values.get(key)||'',setStorageSync:(key,value)=>values.set(key,value),showModal:options=>options.success({confirm:true,cancel:false})};
 global.Page=config=>{registered=config;};global.App=config=>assert.equal(typeof config,'object');
 require(path.join(root,'.test-build/app.js'));require(path.join(root,'.test-build/pages/verify/index.js'));
 const instance={...registered,data:{...registered.data},setData(patch){Object.assign(this.data,patch);}};
 instance.onLoad();assert.equal(instance.data.assetCount,0);instance.initialize();assert.equal(instance.data.assetCount,1);instance.runTests();assert.equal(instance.data.tests,'通过');
 const key='stock.wechat.phase1.verify';assert(values.has(key));assert(!values.has('stock.wechat.v1'));
 const reopened={...registered,data:{...registered.data},setData(patch){Object.assign(this.data,patch);}};
 reopened.onLoad();assert.equal(reopened.data.assetCount,1);reopened.clearTestData();assert.equal(reopened.data.assetCount,0);reopened.recover();assert.equal(reopened.data.assetCount,1);
 delete global.wx;delete global.Page;delete global.App;
});
test('Dart 对照夹具与当前参考源码哈希匹配',()=>{
 const crypto=require('crypto');for(const [file,hash] of Object.entries(expected.sourceHashes)){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(expected.provenance.reference,file))).digest('hex'),hash);}
});
test('参数缺失时仍用本次输入重算，与 Flutter 页面一致',()=>{const e=holding();e.repository.transaction(s=>{s.parameterRecords[0].dr=1;});e.service.updateParameters(e.a,12,5);const b=e.service.getState().buyRecords[0];assert.equal(b.sellPrice,101);assert.equal(b.nextBuyPrice,95.94999999999999);});
test('日期保持 SQLite BINARY 文本排序（点/横杠混合）',()=>{const e=holding();e.service.sell(e.b,'2026.09.30',110,1);e.service.sell(e.b,'2026-10-01',110,1);assert.deepEqual(e.service.getSellHistory(e.a).map(s=>s.id),[1,2]);assert.equal(e.service.getAssets()[0].latestSellDate,'2026.09.30');});
test('新旧字段映射包含所有表字段与时间戳',()=>{assert.equal(Object.keys(fieldMap.stockOverviews).length,6);assert.equal(Object.keys(fieldMap.buyRecords).length,10);assert.equal(Object.keys(fieldMap.sellRecords).length,10);assert.equal(Object.keys(fieldMap.parameterRecords).length,7);});
test('CSV 参数默认值与未知列兼容警告',()=>{const e=holding(),csv=csvFor(e.service.getState()).split('Table: parameter_record\n')[0]+'Table: parameter_record\nid,overview_id,unknown\n1,1,extra\n';const result=importFlutterCsv(csv);assert.equal(result.state.parameterRecords[0].annualPercentageRate,.15);assert.equal(result.state.parameterRecords[0].dropStep,.97);assert(result.warnings.some(w=>w.includes('unknown')));});
for(const [value,text] of Object.entries(expected.formattedCases))test('Dart 三位格式化 '+value,()=>assert.equal(load('utils/format.js').priceText(Number(value)),text));
test('默认卖出价按三位文本解析，持久化买入价格不截断',()=>{const e=holding(),stored=e.service.getState().buyRecords[0].nextBuyPrice;assert.equal(load('utils/format.js').defaultSellPrice(stored),Number(expected.formattedCases['98.21249999999999']));assert.equal(e.service.getState().buyRecords[0].nextBuyPrice,stored);});
const report={total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,notRun:0,results};
fs.mkdirSync(path.join(root,'docs'),{recursive:true});
fs.writeFileSync(path.join(root,'docs/test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({total:report.total,passed:report.passed,failed:report.failed,notRun:report.notRun}));if(report.failed)process.exitCode=1;
