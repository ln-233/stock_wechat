import { isDevelopment } from '../../services/app-environment';
import { pageLoading, disposePageLoading } from '../../ui-adapter/loading-presentation';
import { WechatStorage, MemoryStorage } from '../../storage/adapter';
import { SnapshotStorage } from '../../storage/snapshot';
import { AssetRepository } from '../../repositories/asset-repository';
import { AssetService } from '../../services/asset-service';
import { runBusinessRegression } from '../../domain/regression';
import { VerificationService, PreparedImport, tableCounts, verificationSummary } from '../../services/verification-service';
import { emptyState } from '../../models/state';
import { chooseCsvText } from '../../utils/verification-file';
import { VERIFY_STORAGE_NAMESPACE } from '../../services/storage-namespaces';

const repository = new AssetRepository(new SnapshotStorage(new WechatStorage(), VERIFY_STORAGE_NAMESPACE));
const service = new AssetService(repository);
const verification = new VerificationService(repository);
let pending: PreparedImport | undefined;
Page({
  data: {
    ready:false, loading:false, error:'', schemaVersion: 1, revision: 0, assetCount: 0, status: '等待初始化',
    startupStatus: '等待启动', storageStatus: '未读取', repositoryStatus: '未读取',
    tableCounts: { stock_overview: 0, buy_record: 0, sell_record: 0, parameter_record: 0 },
    summary: verificationSummary(emptyState()), tests: '未运行',
    results: [] as { name: string; passed: boolean; detail: string }[],
    csvText: '', csvSource: '', csvReport: '', canImport: false, busy: false
  },
  denyAccess() { pending = undefined; this.setData({ canImport:false, status:'开发验收仅在开发环境开放' }); wx.reLaunch({url:'/pages/home/index'}); },
  onLoad() { if (!isDevelopment()) { this.denyAccess(); return; } this.setData({ startupStatus: '小程序验证页启动成功' }); this.reload(); },
  onShow() { this.reload(); },
  onUnload() { disposePageLoading(this); },
  reload() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    const loading=pageLoading(this),request=loading.begin();
    if (request === undefined) return;
    try {
      const state = service.getState();
      loading.success(request,{ schemaVersion: state.schemaVersion, revision: state.metadata.revision,
        assetCount: state.stockOverviews.length, tableCounts: tableCounts(state), summary: verificationSummary(state),
        status: '微信小程序启动成功；Storage 读取成功',
        storageStatus: state.metadata.revision === 0 ? '初始化成功：空状态，尚未写入' : '读取成功：已保存完整快照',
        repositoryStatus: 'loadState 成功' });
    } catch (error) {
      loading.failure(request,{error:String(error),status: String(error), storageStatus: '读取失败', repositoryStatus: String(error) });
    }
  },
  initialize() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    try {
      if (service.getState().stockOverviews.length) { this.setData({ status: '已有数据，请先记录数量；需要初始化样本时清空验证数据' }); return; }
      const id = service.createAsset('Phase 1 测试资产');
      service.addBuy(id, '2026.09.01', 100, 100); this.reload();
    } catch (error) { this.setData({ status: String(error) }); }
  },
  runTests() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    const results = runBusinessRegression();
    try {
      const memory = new MemoryStorage(), r = new AssetRepository(new SnapshotStorage(memory));
      new AssetService(r).createAsset('重启测试');
      const restored = new AssetRepository(new SnapshotStorage(memory)).loadState();
      results.push({ name: 'Storage 重启读取（内存模拟）', passed: restored.stockOverviews.length === 1,
        detail: '真实微信持久化请用初始化→关闭→重开验证' });
    } catch (error) { results.push({ name: '持久化', passed: false, detail: String(error) }); }
    this.setData({ results, tests: results.every(r => r.passed) ? '通过' : '失败' });
  },
  clearTestData() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    wx.showModal({ title: '清空验证数据', content: '只清空独立验证命名空间中的样本或已导入 CSV 数据。保留上一版快照供恢复。',
      success: result => {
        if (result.confirm && isDevelopment()) {
          try { repository.transaction(s => { s.stockOverviews = []; s.buyRecords = []; s.sellRecords = []; s.parameterRecords = []; }); this.reload(); }
          catch (error) { this.setData({ status: String(error) }); }
        }
      }
    });
  },
  recover() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    try { repository.storage.recoverBackup(); this.reload(); }
    catch (error) { this.setData({ status: String(error) }); }
  },
  onCsvInput(event: WechatMiniprogram.Input) {
    if (!isDevelopment()) { this.denyAccess(); return; }
    pending = undefined;
    this.setData({ csvText: event.detail.value, csvSource: '粘贴的 CSV', canImport: false, csvReport: 'CSV 已改变，请重新校验预览' });
  },
  previewCsv() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    pending = verification.prepareCsv(this.data.csvText, '粘贴的 CSV');
    this.setData({ csvSource: pending.report.source, csvReport: JSON.stringify(pending.report, null, 2), canImport: !!pending.state });
  },
  async chooseCsv() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    pending = undefined; this.setData({ busy: true, canImport: false });
    try {
      const file = await chooseCsvText();
      if (!isDevelopment()) { this.denyAccess(); return; }
      pending = verification.prepareCsv(file.text, file.name);
      this.setData({ csvText: '', csvSource: file.name, csvReport: JSON.stringify(pending.report, null, 2), canImport: !!pending.state });
    } catch (error) {
      this.setData({ csvReport: String(error), canImport: false });
    } finally { this.setData({ busy: false }); }
  },
  importCsv() {
    if (!isDevelopment()) { this.denyAccess(); return; }
    if (!pending) { this.setData({ csvReport: '请先选择或粘贴 CSV 并完成校验预览' }); return; }
    const report = verification.importPrepared(pending);
    this.setData({ csvReport: JSON.stringify(report, null, 2), canImport: false }); pending = undefined;
    this.reload();
  }
});
