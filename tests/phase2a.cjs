require('./storage-v2-legacy.cjs');
const fs = require('./storage-v2-legacy.cjs').historicalFs(require('fs')), path = require('path'), assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const compiled = p => path.join(root, '.test-build', p + '.js');
const load = p => require(compiled(p));
const {createUiContext} = load('services/ui-context');
const {AssetRepository} = load('repositories/asset-repository');
const {AssetService} = load('services/asset-service');
const {SnapshotStorage, SNAPSHOT_KEY} = load('storage/snapshot');
const {MemoryStorage} = load('storage/adapter');
const {homeView} = load('view-model/home');
const {emptyState} = load('models/state');
const {importFlutterCsv} = load('utils/flutter-csv');
const display = load('formatters/display');
const results = [];
const clock = () => new Date(2026, 9, 1, 12);
const date = '2026.10.01';
function setup() {
  const adapter = new MemoryStorage(), context = createUiContext(adapter, clock);
  const source = new AssetRepository(new SnapshotStorage(adapter, 'stock.wechat.phase1.verify'));
  return {adapter, ...context, source, verified: new AssetService(source, clock)};
}
function withHolding() {
  const e = setup(); e.id = e.ui.create('资产 A'); e.buyId = e.assets.addBuy(e.id, date, 10, 100); return e;
}
function pageHarness(pagePath, values = new Map()) {
  const calls = {routes: [], toasts: [], modals: [], sheets: [], stopped: 0, backs: 0};
  global.wx={getAccountInfoSync:()=>({miniProgram:{envVersion:"develop"}}),
    getStorageSync: k => values.get(k) || '', setStorageSync: (k,v) => values.set(k,v),
    navigateTo: options => calls.routes.push(options),
    navigateBack: options => { calls.backs++; calls.backOptions = options; },
    reLaunch: options => calls.routes.push(options),
    showToast: options => calls.toasts.push(options), showModal: options => calls.modals.push(options),
    showActionSheet: options => calls.sheets.push(options), stopPullDownRefresh: () => calls.stopped++
  };
  let config;
  global.Page = c => { config = c; };
  for (const p of ['services/ui-context', pagePath]) delete require.cache[compiled(p)];
  require(compiled(pagePath));
  const page = {...config, data: JSON.parse(JSON.stringify(config.data)),
    setData(patch) { Object.assign(this.data, patch); }};
  require('./native-drawer-page.cjs').bindNativePage(page);return {page, calls, values, context: load('services/ui-context').getUiContext()};
}
function cleanup() { delete global.wx; delete global.Page; delete global.Component; }
async function test(name, body) {
  try { await body(); results.push({name, status: 'PASS'}); }
  catch(error) { results.push({name, status: 'FAIL', error: String(error)}); console.error(name, error.stack); }
  finally { cleanup(); }
}
(async () => {
await test('空首页读取不写 Storage，正式命名空间固定', () => {
  const e = setup(); assert(e.ui.home().empty); assert.equal(e.repository.storage.key, SNAPSHOT_KEY); assert.equal(e.adapter.values.size, 0);
});
await test('首页卡片按 ID 排序，仅包含持仓和关注资产', () => {
  const e = withHolding(), cleared = e.ui.create('清仓'), watch = e.ui.create('关注'), hidden = e.ui.create('隐藏');
  const buy = e.assets.addBuy(cleared, date, 3, 10); e.assets.sell(buy, date, 4, 10); e.ui.remove(hidden);
  const view = e.ui.home(); assert.deepEqual(view.cards.map(a => a.id), [e.id, watch]);
  assert.deepEqual([view.assetCount, view.holdingCount, view.watchingCount, view.clearedCount], [3,1,1,1]);
});
await test('仅清仓时保留总览，显示暂无当前资产', () => {
  const e = withHolding(); e.assets.sell(e.buyId, date, 12, 100);
  const v = e.ui.home(); assert(!v.empty); assert(v.currentEmpty); assert.equal(v.cards.length,0); assert.equal(v.clearedCount,1);
});
await test('首页字段与现有 Domain 汇总一致', () => {
  const e = withHolding(); e.assets.addBuy(e.id, date, 8, 200);
  const s = e.assets.getAssets()[0], c = e.ui.home().cards[0];
  assert.equal(c.recordCount,'2'); assert.equal(c.holdingQuantity,'300');
  assert.equal(c.averageCost, display.homePrice(s.averageCost));
  assert.equal(c.harvestPrice, display.homePrice(s.lowestSellPrice));
  assert.equal(c.sowingPrice, display.homePrice(s.lowestNextBuyPrice));
});
await test('买入后重新读取首页立即更新持仓与成本', () => {
  const e = setup(), id = e.ui.create('关注'); assert.equal(e.ui.home().watchingCount,1);
  e.assets.addBuy(id,date,10,100); const v = e.ui.home();
  assert.equal(v.holdingCount,1); assert.equal(v.holdingQuantity,'100'); assert.equal(v.holdingCost,'1000.00');
});
await test('卖出后重新读取首页更新持仓、收益及计数', () => {
  const e = withHolding(); e.assets.sell(e.buyId,date,12,40); const v = e.ui.home();
  assert.equal(v.holdingQuantity,'60'); assert.equal(v.realizedProfit,'+80.00'); assert.equal(v.activeSellCount,1);
});
await test('撤回后重新读取首页恢复持仓与收益', () => {
  const e = withHolding(), id = e.assets.sell(e.buyId,date,12,40); e.assets.rollbackSell(id);
  const v = e.ui.home(); assert.equal(v.holdingQuantity,'100'); assert.equal(v.realizedProfit,'0.00');
  assert.equal(v.sellCount,1); assert.equal(v.activeSellCount,0);
});
await test('参数修改后首页收割价播种价更新', () => {
  const e = withHolding(); const before = e.ui.home().cards[0]; e.assets.updateParameters(e.id,20,5);
  const c = e.ui.home().cards[0], s = e.assets.getAssets()[0];
  assert.equal(c.harvestPrice,display.homePrice(s.lowestSellPrice)); assert.equal(c.sowingPrice,display.homePrice(s.lowestNextBuyPrice));
  assert.notEqual(c.sowingPrice,before.sowingPrice);
});
await test('全部卖出再撤回时首页清仓状态双向更新', () => {
  const e = withHolding(), sell = e.assets.sell(e.buyId,date,11,100);
  assert.equal(e.ui.home().clearedCount,1); assert.equal(e.ui.home().cards.length,0);
  e.assets.rollbackSell(sell); assert.equal(e.ui.home().clearedCount,0); assert.equal(e.ui.home().holdingCount,1);
});
await test('Formatter 精度、空值、百分比、负号与零', () => {
  assert.equal(display.homePrice(null),'--'); assert.equal(display.homePrice(0),'--');
  assert.equal(display.homePrice(-1),'--'); assert.equal(display.price(-1),'-1.000');
  assert.equal(display.price(1.23456),'1.235'); assert.equal(display.price(NaN),'--');
  assert.equal(display.quantity(37400),'37400'); assert.equal(display.money(56388.4),'56388.40');
  assert.equal(display.profit(1197.0999999999998),'+1197.10'); assert.equal(display.profit(-12.34),'-12.34');
  assert.equal(display.profit(-0.000001),'0.00'); assert.equal(display.profit(12,3),'+12.000');
  assert.equal(display.percent(.15),'15.0%'); assert.equal(display.percent(Infinity),'--');
});
await test('Formatter/ViewModel 不改变业务 Number 或对象', () => {
  const state = emptyState(), before = JSON.stringify(state); homeView(state); assert.equal(JSON.stringify(state),before);
  const e = withHolding(); const snapshot = e.repository.storage.exportJson(); e.ui.home();
  assert.equal(e.repository.storage.exportJson(),snapshot);
  const raw = 1197.0999999999998; display.profit(raw); assert.equal(raw,1197.0999999999998);
});
await test('Flutter 格式归档 fixture 不进入首页，无触发价格重算', () => {
  const e = setup(), csv = fs.readFileSync(path.join(__dirname,'fixtures/flutter-sample.csv'),'utf8');
  const imported = importFlutterCsv(csv).state; e.repository.replaceState(imported);
  const stored = e.repository.storage.exportJson(); const v = e.ui.home();
  assert.equal(v.assetCount,0); assert.equal(v.holdingCount,0); assert.equal(v.cards.length,0); assert.equal(e.assets.getState().stockOverviews.length,1);
  assert.equal(e.repository.storage.exportJson(),stored);
});
await test('正式 Storage 不自动读取或覆盖验证区数据', () => {
  const e = setup(); e.verified.createAsset('真实验证区'); const before = e.source.storage.exportJson();
  assert(e.ui.home().empty); assert(!e.adapter.values.has(SNAPSHOT_KEY)); assert.equal(e.source.storage.exportJson(),before);
});
await test('迁移预览输出四表、名称和汇总，零写入', () => {
  const e = setup(), id = e.verified.createAsset('验证资产'); e.verified.addBuy(id,date,10,100);
  const before = [...e.adapter.values]; const p = e.transfer.preview();
  assert.deepEqual(p.counts,{stock_overview:1,buy_record:1,sell_record:0,parameter_record:1});
  assert.equal(p.names[0].name,'验证资产'); assert.equal(p.holdingCost,'1000.00');
  assert.deepEqual([...e.adapter.values],before); assert(!p.targetHasData);
});
await test('迁移要求预览和明确确认，取消后不写入', () => {
  const e = setup(); e.verified.createAsset('验证');
  assert.throws(() => e.transfer.commit(true),/预览/); e.transfer.preview();
  assert.throws(() => e.transfer.commit(false),/确认/); e.transfer.discard();
  assert.throws(() => e.transfer.commit(true),/预览/); assert(!e.adapter.values.has(SNAPSHOT_KEY));
});
await test('确认迁移后正式区回读成功，验证区不变、旧正式数据备份', () => {
  const e = setup(); e.ui.create('正式旧资产'); const old = e.adapter.get(SNAPSHOT_KEY);
  e.verified.createAsset('验证资产'); const source = e.source.storage.exportJson(); e.transfer.preview(); e.transfer.commit(true);
  assert.equal(e.ui.home().cards[0].name,'验证资产'); assert.equal(e.source.storage.exportJson(),source);
  assert.equal(e.adapter.get(SNAPSHOT_KEY+'.backup'),old); assert.throws(() => e.transfer.commit(true),/预览/);
});
await test('迁移拒绝预览后来源变化、目标变化', () => {
  const e = setup(); e.verified.createAsset('验证'); e.transfer.preview(); e.verified.createAsset('来源变化');
  assert.throws(() => e.transfer.commit(true),/重新预览/); assert(!e.adapter.values.has(SNAPSHOT_KEY));
  e.transfer.preview(); e.ui.create('正式新增'); const old = e.repository.storage.exportJson();
  assert.throws(() => e.transfer.commit(true),/重新预览/); assert.equal(e.repository.storage.exportJson(),old);
});
await test('迁移拒绝损坏或空来源，不影响正式数据', () => {
  const e = setup(); e.ui.create('旧资产'); const old = e.repository.storage.exportJson();
  assert.throws(() => e.transfer.preview(),/没有资产/);
  e.adapter.values.set('stock.wechat.phase1.verify','corrupt'); assert.throws(() => e.transfer.preview());
  assert.equal(e.repository.storage.exportJson(),old);
});
await test('迁移主快照写入失败保留旧正式数据与来源', () => {
  const e = setup(); e.ui.create('旧资产'); e.verified.createAsset('验证');
  const old = e.repository.storage.exportJson(), source = e.source.storage.exportJson(); e.transfer.preview();
  e.adapter.failKey = SNAPSHOT_KEY; assert.throws(() => e.transfer.commit(true),/写入失败/);
  assert.equal(e.repository.storage.exportJson(),old); assert.equal(e.source.storage.exportJson(),source);
});
await test('首页 onShow / 下拉刷新重读数据且不自动写入', () => {
  const h = pageHarness('pages/home/index'); h.page.onShow(); assert(h.page.data.view.empty); assert.equal(h.values.size,0);
  h.context.ui.create('返回新增'); h.page.onShow(); assert.equal(h.page.data.view.assetCount,1);
  h.context.assets.addBuy(1,date,3,100); h.page.onPullDownRefresh();
  assert.equal(h.page.data.view.holdingQuantity,'100'); assert.equal(h.calls.stopped,1);
});
await test('首页损坏 Storage 显示错误而非假空态，恢复后可刷新', () => {
  const h = pageHarness('pages/home/index'); h.values.set(SNAPSHOT_KEY,'bad'); h.page.onShow();
  assert(h.page.data.error); assert.equal(h.page.data.loading,false); h.values.delete(SNAPSHOT_KEY);
  h.page.reload(); assert.equal(h.page.data.error,''); assert(h.page.data.view.empty);
});
await test('首页详情导航携带 ID；点击导航不改变快照', () => {
  const h = pageHarness('pages/home/index'); const id = h.context.ui.create('导航资产');
  const before = h.values.get(SNAPSHOT_KEY); h.page.openAsset({detail:{id}});
  assert.equal(h.calls.routes[0].url,'/pages/asset-detail/index?id='+id); assert.equal(h.values.get(SNAPSHOT_KEY),before);
  h.page.openAsset({detail:{id:999}}); assert(h.page.data.actionError); assert.equal(h.calls.routes.length,1); h.page.reload(); assert.equal(h.page.data.actionError,'');
});
await test('改名空值拒绝，成功刷新，隐藏资产阻止改名', () => {
  const h = pageHarness('pages/home/index'); const id = h.context.ui.create('旧名称');
  h.page.cardMenu({detail:{id}}); h.calls.sheets[0].success({tapIndex:0});
  assert.equal(h.page.data.renameName,'旧名称'); h.page.onRenameInput({detail:{value:'  '}}); h.page.saveRename();
  assert(h.page.data.renameError); h.page.onRenameInput({detail:{value:' 新名称 '}}); h.page.saveRename();
  assert.equal(h.page.data.view.cards[0].name,'新名称'); assert.equal(h.page.data.renameId,0);
  h.context.ui.remove(id); assert.throws(()=>h.context.ui.rename(id,'不能改'),/隐藏/);
});
await test('删除取消不写入，确认隐藏资产并刷新首页', () => {
  const h = pageHarness('pages/home/index'); const id = h.context.ui.create('删除资产'); h.page.onShow();
  const old = h.values.get(SNAPSHOT_KEY); h.page.confirmDelete(id,'删除资产'); h.calls.modals[0].success({confirm:false});
  assert.equal(h.values.get(SNAPSHOT_KEY),old); h.page.confirmDelete(id,'删除资产'); h.calls.modals[1].success({confirm:true});
  assert(h.page.data.view.empty); assert.equal(h.context.assets.getAssetById(id).dr,1);
});
await test('迁移页面取消保留正式数据，确认后刷新', () => {
  const h = pageHarness('pages/home/index');
  const source = new AssetService(new AssetRepository(new SnapshotStorage({
    get: k => h.values.get(k), set: (k,v) => h.values.set(k,v)
  },'stock.wechat.phase1.verify')),clock);
  source.createAsset('已验证资产'); h.page.previewTransfer(); assert(h.page.data.transferPreview); assert(!h.values.has(SNAPSHOT_KEY));
  h.page.confirmTransfer(); h.calls.modals[0].success({confirm:false}); assert(!h.values.has(SNAPSHOT_KEY));
  h.page.confirmTransfer(); h.calls.modals[1].success({confirm:true});
  assert.equal(h.page.data.transferPreview,null); assert.equal(h.page.data.view.cards[0].name,'已验证资产');
});
await test('资产卡更多菜单 catchtap 隔离导航事件', () => {
  let config; global.Component = c => config=c;
  delete require.cache[compiled('components/asset-card/index')]; require(compiled('components/asset-card/index'));
  const events=[], instance={data:{asset:{id:7}},triggerEvent:(name,data)=>events.push({name,data})};
  config.methods.menu.call(instance); config.methods.open.call(instance);
  assert.deepEqual(events,[{name:'menu',data:{id:7}},{name:'open',data:{id:7}}]);
  const wxml=fs.readFileSync(path.join(root,'miniprogram/components/asset-card/index.wxml'),'utf8');
  assert(wxml.includes('catchtap="menu"')); assert(wxml.includes('bindtap="open"'));
});
await test('详情路由验证 ID / 隐藏资产，空持仓生命周期不写入', () => {
  const h = pageHarness('pages/asset-detail/index'); const id = h.context.ui.create('占位资产');
  const before = h.values.get(SNAPSHOT_KEY); h.page.onLoad({id:String(id)}); h.page.onShow();
  assert.equal(h.page.data.name,'占位资产'); assert.equal(h.values.get(SNAPSHOT_KEY),before);
  h.page.onLoad({id:'NaN'}); assert(h.page.data.error);
  h.context.ui.remove(id); h.page.onLoad({id:String(id)}); assert(h.page.data.error);
});
await test('路由和组件基础资源完整；核心冻结哈希不变', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root,'miniprogram/app.json'),'utf8'));
  assert.equal(config.pages[0],'pages/home/index'); assert(config.pages.includes('pages/verify/index'));
  for (const page of config.pages) for (const ext of ['ts','json','wxml','wxss']) assert(fs.existsSync(path.join(root,'miniprogram',page+'.'+ext)),page+'.'+ext);
  const frozen=JSON.parse(fs.readFileSync(path.join(root,'docs/phase2a-core-frozen.json'),'utf8'));
  const crypto=require('crypto');
  for(const file of frozen.files) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file.path))).digest('hex').toUpperCase(),file.hash,file.path);
});
await test('添加空名称/空白拒绝，没有快照写入', () => {
  const h = pageHarness('pages/add-asset/index'); h.page.save();
  assert.equal(h.page.data.error,'请输入股票名称'); assert.equal(h.values.size,0);
  h.page.onNameInput({detail:{value:'  '}}); h.page.save(); assert.equal(h.values.size,0);
});
await test('添加保存 trim 名称、默认参数、成功反馈和返回', () => {
  const h = pageHarness('pages/add-asset/index'); h.page.onNameInput({detail:{value:' ETF A '}}); h.page.save();
  const state = h.context.assets.getState();
  assert.equal(state.stockOverviews[0].stockName,'ETF A'); assert.equal(state.parameterRecords[0].annualPercentageRate,.15);
  assert.equal(state.parameterRecords[0].dropStep,.97); assert.equal(h.page.data.saved,true);
  assert.equal(h.calls.backs,1); assert.equal(h.calls.toasts[0].title,'资产已添加');
  assert.equal(h.page.data.annualPercentage,'15.0%'); assert.equal(h.page.data.dropPercentage,'3.0%');
});
await test('用户批准差异：UI拒绝同名；Domain仍能恢复两资产及独立参数', () => {
  const e = setup(), first = e.ui.create('同名'), before = [...e.adapter.values];
  assert.throws(()=>e.ui.create(' 同名 '),/已存在同名资产/);
  assert.deepEqual([...e.adapter.values],before);
  const second = e.assets.createAsset('同名');
  assert.notEqual(first,second); assert.equal(e.ui.home().assetCount,2);
  assert.deepEqual(e.assets.getState().parameterRecords.map(p=>p.overviewId),[first,second]);
});
await test('保存重复点击及提交中点击不会重复创建', () => {
  const h = pageHarness('pages/add-asset/index'); h.page.onNameInput({detail:{value:'只新增一次'}});
  h.page.setData({saving:true}); h.page.save(); assert.equal(h.values.size,0); h.page.setData({saving:false});
  h.page.save(); h.page.save(); h.page.onNameInput({detail:{value:'不得再次写入'}});
  assert.equal(h.context.assets.getState().stockOverviews.length,1); assert.equal(h.page.data.name,'只新增一次');
});
await test('保存失败保留表单，重试成功；验证区无写入', () => {
  const h = pageHarness('pages/add-asset/index');
  global.wx.setStorageSync = () => { throw Error('存储容量不足'); };
  h.page.onNameInput({detail:{value:'重试资产'}}); h.page.save();
  assert(h.page.data.error.includes('容量')); assert.equal(h.page.data.saved,false);
  assert.equal(h.page.data.saving,false); assert.equal(h.page.data.name,'重试资产'); assert.equal(h.calls.backs,0);
  global.wx.setStorageSync = (k,v) => h.values.set(k,v); h.page.save();
  assert.equal(h.context.assets.getState().stockOverviews.length,1); assert(!h.values.has('stock.wechat.phase1.verify'));
});
await test('添加导航失败后只重试返回，不重复保存', () => {
  const h = pageHarness('pages/add-asset/index'); h.page.onNameInput({detail:{value:'保存后返回失败'}});
  global.wx.navigateBack = options => options.fail({errMsg:'no previous page'});
  global.wx.reLaunch = options => options.fail({errMsg:'route failed'});
  h.page.save(); assert(h.page.data.saved); assert(h.page.data.error.includes('已保存'));
  h.page.save(); assert.equal(h.context.assets.getState().stockOverviews.length,1);
});
await test('添加页取消无写入，root 打开可回首页', () => {
  const h = pageHarness('pages/add-asset/index');
  h.page.onNameInput({detail:{value:'取消资产'}}); h.page.cancel(); assert.equal(h.values.size,0);
  h.calls.backOptions.fail({errMsg:'no previous page'});
  assert.equal(h.calls.routes[0].url,'/pages/home/index');
});
await test('添加→返回首页 onShow→立即可见→新上下文回读仍存在', () => {
  const h = pageHarness('pages/home/index'); h.page.onShow(); h.page.addAsset();
  assert.equal(h.calls.routes[0].url,'/pages/add-asset/index');
  const add = pageHarness('pages/add-asset/index', h.values); add.page.onNameInput({detail:{value:'集成新增'}}); add.page.save();
  h.page.onShow(); assert.equal(h.page.data.view.cards[0].name,'集成新增'); assert.equal(h.page.data.view.watchingCount,1);
  const reboot = createUiContext({get:k=>h.values.get(k),set:(k,v)=>h.values.set(k,v)},clock);
  assert.equal(reboot.ui.home().cards[0].name,'集成新增');
  // A new JS context using the same adapter is not a real mini-program close/reopen.
});
await test('添加面对损坏正式快照不覆盖，也不导航', () => {
  const h = pageHarness('pages/add-asset/index'); h.values.set(SNAPSHOT_KEY,'bad snapshot');
  h.page.onNameInput({detail:{value:'不能覆盖损坏数据'}}); h.page.save();
  assert.equal(h.values.get(SNAPSHOT_KEY),'bad snapshot'); assert(h.page.data.error.includes('禁止覆盖'));
  assert.equal(h.page.data.saved,false); assert.equal(h.calls.backs,0);
});
await test('迁移预览遇到损坏目标或仅存在备份时拒绝，两区不变', () => {
  for(const mode of ['corrupt','backupOnly']) {
    const e=setup(); e.verified.createAsset('验证来源'); e.ui.create('目标原数据');
    if(mode==='corrupt') e.adapter.values.set(SNAPSHOT_KEY,'bad');
    else { e.adapter.values.set(SNAPSHOT_KEY+'.backup',e.adapter.get(SNAPSHOT_KEY)); e.adapter.values.delete(SNAPSHOT_KEY); }
    const before=[...e.adapter.values]; assert.throws(()=>e.transfer.preview());
    assert.deepEqual([...e.adapter.values],before); assert.throws(()=>e.transfer.commit(true),/预览/);
  }
});
await test('Flutter 格式四表迁移保留归档/隐藏、卖出关联、原始浮点与 ID 序列', () => {
  const e=setup(); e.ui.create('会被替换的旧正式资产');
  const csv=fs.readFileSync(path.join(__dirname,'fixtures/flutter-sample.csv'),'utf8');
  const imported=importFlutterCsv(csv).state; e.source.replaceState(imported);
  const source=e.source.storage.exportJson(), p=e.transfer.preview();
  assert(p.names[0].hidden); assert.deepEqual(p.counts,{stock_overview:1,buy_record:1,sell_record:1,parameter_record:1});
  e.transfer.commit(true); const actual=e.assets.getState();
  for(const table of ['stockOverviews','buyRecords','sellRecords','parameterRecords']) assert.deepEqual(actual[table],imported[table]);
  assert.deepEqual(actual.metadata.nextIds,imported.metadata.nextIds);
  assert.equal(actual.metadata.revision,2); assert.equal(e.source.storage.exportJson(),source); assert(e.ui.home().empty);
});
await test('迁移备份写入失败，已有主快照、备份及来源均保持', () => {
  const e=setup(); e.ui.create('旧1'); e.ui.create('旧2'); e.verified.createAsset('来源');
  const before=[...e.adapter.values]; e.transfer.preview(); e.adapter.failKey=SNAPSHOT_KEY+'.backup';
  assert.throws(()=>e.transfer.commit(true),/写入失败/); assert.deepEqual([...e.adapter.values],before);
  e.adapter.failKey=null; e.transfer.commit(true); assert.equal(e.ui.home().cards[0].name,'来源');
});
await test('迁移页面源/目标变化后清除失效预览、保留数据并允许重新预览', () => {
  for(const changed of ['source','target']) {
    const h=pageHarness('pages/home/index');
    const source=new AssetService(new AssetRepository(new SnapshotStorage({
      get:k=>h.values.get(k),set:(k,v)=>h.values.set(k,v)
    },'stock.wechat.phase1.verify')),clock);
    source.createAsset('源资产'); h.page.previewTransfer();
    if(changed==='source') source.createAsset('新增来源'); else h.context.ui.create('正式新资产');
    const before=[...h.values]; h.page.confirmTransfer(); h.calls.modals[0].success({confirm:true});
    assert.equal(h.page.data.transferPreview,null); assert(h.page.data.actionError.includes('重新预览'));
    assert.deepEqual([...h.values],before); h.page.previewTransfer(); assert(h.page.data.transferPreview);
  }
});
const report={total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status==='FAIL').length,results};
fs.writeFileSync(path.join(root,'docs/phase2a-test-results.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({total:report.total,passed:report.passed,failed:report.failed}));
if(report.failed) process.exitCode=1;
})();



