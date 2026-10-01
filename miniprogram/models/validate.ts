import { AppState, TableKey } from './state';
import { parseDate } from '../utils/date';
export const tables: TableKey[] = ['stockOverviews','buyRecords','sellRecords','parameterRecords'];
function object(value: unknown): asserts value is Record<string, unknown> { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('状态对象无效'); }
function finite(value: unknown, field: string): asserts value is number { if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`数值字段无效: ${field}`); }
function integer(value: unknown, field: string, min = 0): asserts value is number { finite(value,field); if (!Number.isSafeInteger(value) || value < min) throw new Error(`整数字段无效: ${field}`); }
function text(value: unknown, field: string): asserts value is string { if (typeof value !== 'string') throw new Error(`文本字段无效: ${field}`); }
export function validateState(value: unknown): asserts value is AppState {
  object(value);
  if (value.schemaVersion !== 1) throw new Error(`不支持的 schemaVersion: ${String(value.schemaVersion)}`);
  object(value.metadata); object(value.metadata.nextIds); integer(value.metadata.revision,'revision');
  for (const key of tables) {
    const rows = value[key]; if (!Array.isArray(rows)) throw new Error(`缺少数据表: ${key}`);
    const ids = new Set<number>(); let max = 0;
    for (const row of rows as unknown[]) {
      object(row); integer(row.id,`${key}.id`,1);
      if (ids.has(row.id)) throw new Error(`重复 ID: ${key}.${row.id}`);
      ids.add(row.id); max = Math.max(max,row.id);
      if (row.dr !== 0 && row.dr !== 1) throw new Error(`无效 dr: ${key}.${row.id}`);
      text(row.createdAt,'createdAt'); text(row.updatedAt,'updatedAt');
      if (key === 'stockOverviews') { text(row.stockName,'stockName'); if (row.archived!==0 && row.archived!==1) throw new Error('无效 archived'); }
      else { integer(row.overviewId,'overviewId',1); }
      if (key === 'buyRecords') { text(row.buyDate,'buyDate'); parseDate(row.buyDate); finite(row.buyPrice,'buyPrice'); finite(row.sellPrice,'sellPrice'); finite(row.nextBuyPrice,'nextBuyPrice'); integer(row.residualQuantity,'residualQuantity'); }
      if (key === 'sellRecords') { text(row.sellDate,'sellDate'); parseDate(row.sellDate); integer(row.buyRecordId,'buyRecordId',1); finite(row.buyPrice,'buyPrice'); finite(row.sellPrice,'sellPrice'); integer(row.sellQuantity,'sellQuantity',1); }
      if (key === 'parameterRecords') { finite(row.annualPercentageRate,'annualPercentageRate'); finite(row.dropStep,'dropStep'); }
    }
    integer(value.metadata.nextIds[key],`nextIds.${key}`,1);
    if (value.metadata.nextIds[key] <= max) throw new Error(`ID 序列冲突: ${key}`);
  }
  const state = value as unknown as AppState;
  const ids = new Set(state.stockOverviews.map(a=>a.id));
  for (const row of [...state.buyRecords,...state.sellRecords,...state.parameterRecords]) if (!ids.has(row.overviewId)) throw new Error(`孤立 overviewId: ${row.overviewId}`);
  for (const row of state.sellRecords) { const buy = state.buyRecords.find(b=>b.id===row.buyRecordId); if (!buy || buy.overviewId!==row.overviewId) throw new Error(`卖出/买入关系错误: ${row.id}`); }
}
