import { AppState, cloneState, TableKey } from '../models/state';
import { assets, clearedAssets } from '../domain/queries';
import { AssetRepository } from '../repositories/asset-repository';
import { importFlutterCsv, readRows, fieldMap } from '../utils/flutter-csv';
import { assertImportReadback } from './import-readback';

export interface TableCounts { stock_overview: number; buy_record: number; sell_record: number; parameter_record: number }
export interface VerificationSummary {
  assetCount: number; visibleAssetCount: number; holdingAssetCount: number;
  buyRecordCount: number; activeBuyRecordCount: number; sellRecordCount: number;
  activeSellRecordCount: number; clearedAssetCount: number; totalHoldingQuantity: number;
  holdingCost: number; realizedProfit: number;
}
export interface ImportReport {
  source: string; result: string; csvValidated: boolean; storageCommitted: boolean;
  counts: TableCounts | null; invalidRecordCount: number | null;
  invalidRecordCountNote: string; warnings: string[]; rejectionReasons: string[];
  summary: VerificationSummary | null;
}
export interface PreparedImport { state?: AppState; expectedRevision?: number; report: ImportReport }
const names: Record<string, TableKey> = {
  stock_overview: 'stockOverviews', buy_record: 'buyRecords',
  sell_record: 'sellRecords', parameter_record: 'parameterRecords'
};
export function tableCounts(state: AppState): TableCounts {
  return { stock_overview: state.stockOverviews.length, buy_record: state.buyRecords.length,
    sell_record: state.sellRecords.length, parameter_record: state.parameterRecords.length };
}
export function verificationSummary(state: AppState): VerificationSummary {
  const visible = assets(state);
  return {
    assetCount: state.stockOverviews.length, visibleAssetCount: visible.length,
    holdingAssetCount: visible.filter(a => a.holdingQuantity > 0).length,
    buyRecordCount: state.buyRecords.length, activeBuyRecordCount: state.buyRecords.filter(b => b.dr === 0).length,
    sellRecordCount: state.sellRecords.length, activeSellRecordCount: state.sellRecords.filter(s => s.dr === 0).length,
    clearedAssetCount: clearedAssets(state).length,
    totalHoldingQuantity: visible.reduce((n, a) => n + a.holdingQuantity, 0),
    holdingCost: visible.reduce((n, a) => n + a.holdingCost, 0),
    realizedProfit: visible.reduce((n, a) => n + a.realizedProfit, 0)
  };
}
function scanCounts(csv: string): { counts: TableCounts; warnings: string[] } {
  const counts: TableCounts = { stock_overview: 0, buy_record: 0, sell_record: 0, parameter_record: 0 };
  const warnings: string[] = [];
  let table: keyof TableCounts | undefined, header = false, unknownSection = false;
  for (const row of readRows(csv)) {
    if (row.cells.length === 1 && row.cells[0].trim() === '') continue;
    if (row.marker && row.cells.length === 1) {
      const name = row.cells[0].slice(7).trim();
      table = Object.prototype.hasOwnProperty.call(names, name) ? name as keyof TableCounts : undefined;
      unknownSection = table === undefined; header = false;
      if (!table) warnings.push(`第 ${row.line} 行未知表分段: ${name}；该段不导入`);
      continue;
    }
    if (!table) {
      warnings.push(`第 ${row.line} 行${unknownSection ? '未知表内容' : '表分段之外的内容'}不导入`);
      continue;
    }
    if (!header) {
      for (const column of row.cells) if (!Object.prototype.hasOwnProperty.call(fieldMap[names[table]], column.trim())) {
        warnings.push(`第 ${row.line} 行未知列: ${table}.${column.trim()}`);
      }
      header = true;
    } else counts[table]++;
  }
  return { counts, warnings };
}
export class VerificationService {
  constructor(private readonly repository: AssetRepository) {}
  prepareCsv(csv: string, source = '粘贴的 CSV'): PreparedImport {
    const report: ImportReport = { source, result: '拒绝，未导入', csvValidated: false, storageCommitted: false,
      counts: null, invalidRecordCount: null,
      invalidRecordCountNote: '未完整统计；遇到首个解析或校验错误时整份拒绝，不跳过坏记录',
      warnings: [], rejectionReasons: [], summary: null };
    try {
      const scanned = scanCounts(csv); report.counts = scanned.counts; report.warnings = scanned.warnings;
      const imported = importFlutterCsv(csv);
      report.warnings = Array.from(new Set([...report.warnings, ...imported.warnings]));
      report.counts = tableCounts(imported.state); report.csvValidated = true;
      report.invalidRecordCount = 0; report.invalidRecordCountNote = '完整校验通过';
      report.summary = verificationSummary(imported.state);
      const expectedRevision = this.repository.loadState().metadata.revision;
      report.result = '校验通过，尚未写入 Storage';
      return { state: imported.state, expectedRevision, report };
    } catch (error) {
      report.result = report.csvValidated ? 'CSV 校验通过，但当前 Repository 不可读取，未导入' : '拒绝整份文件，未导入';
      report.rejectionReasons = [String(error)];
      return { report };
    }
  }
  importPrepared(prepared: PreparedImport): ImportReport {
    const report = { ...prepared.report, warnings: [...prepared.report.warnings], rejectionReasons: [] as string[] };
    const candidate = prepared.state;
    if (!candidate || prepared.expectedRevision === undefined) {
      report.result = '未导入：请先完成 CSV 校验预览';
      report.rejectionReasons = prepared.report.rejectionReasons.length ? [...prepared.report.rejectionReasons] : ['没有有效的待导入状态'];
      return report;
    }
    try {
      this.repository.transaction(state => {
        if (state.metadata.revision !== prepared.expectedRevision) throw new Error('预览后测试数据已经变化，请重新预览 CSV');
        const revision = state.metadata.revision;
        Object.assign(state, cloneState(candidate)); state.metadata.revision = revision;
      });
      report.storageCommitted = true;
    } catch (error) {
      report.result = 'Storage 提交失败，未导入'; report.rejectionReasons = [String(error)]; return report;
    }
    try {
      const reloaded = this.repository.loadState();
      assertImportReadback(candidate, reloaded, prepared.expectedRevision + 1);
      report.counts = tableCounts(reloaded); report.summary = verificationSummary(reloaded);
      report.result = '导入成功；目标 namespace：' + this.repository.storage.key + '；Repository 已从 Storage 回读';
    } catch (error) {
      report.result = '导入失败：已经提交，但回读验证失败；请重新加载检查'; report.rejectionReasons = [String(error)];
    }
    return report;
  }
}
