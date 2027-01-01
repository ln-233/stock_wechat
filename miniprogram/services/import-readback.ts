import { AppState, TableKey } from '../models/state';
import { validateState } from '../models/validate';
import { assets } from '../domain/queries';

export function assertImportReadback(expected: AppState, actual: AppState, revision: number): void {
  validateState(actual);
  if (actual.schemaVersion !== expected.schemaVersion || actual.metadata.revision !== revision) {
    throw new Error('导入回读校验失败：schemaVersion 或提交版本不一致');
  }
  const tables: TableKey[] = ['stockOverviews', 'buyRecords', 'sellRecords', 'parameterRecords'];
  for (const table of tables) {
    // Compare every row, including IDs/flags/raw numeric values; counts alone cannot prove success.
    if (JSON.stringify(actual[table]) !== JSON.stringify(expected[table])) {
      throw new Error('导入回读校验失败：' + table + ' 数量、ID 或记录内容不一致');
    }
  }
  if (JSON.stringify(actual.metadata.nextIds) !== JSON.stringify(expected.metadata.nextIds)) {
    throw new Error('导入回读校验失败：ID 序列不一致');
  }
  const a = assets(actual), e = assets(expected);
  if (a.length !== e.length || a.filter(row => row.holdingQuantity > 0).length !== e.filter(row => row.holdingQuantity > 0).length) {
    throw new Error('导入回读校验失败：资产或持仓数量不一致');
  }
}
