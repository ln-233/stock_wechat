import { AppState, TableKey } from '../models/state';
import { validateState } from '../models/validate';
import { fieldMap, importFlutterCsv } from './flutter-csv';

// DETERMINISTIC WECHAT EXPORT; Flutter's SQLite queries do not guarantee this order.
export const EXPORT_TABLES: ReadonlyArray<{name:string;key:TableKey}> = [
  {name:'stock_overview',key:'stockOverviews'}, {name:'buy_record',key:'buyRecords'},
  {name:'parameter_record',key:'parameterRecords'}, {name:'sell_record',key:'sellRecords'}
];
function sortedRows(state: AppState, key: TableKey) { return [...state[key]].sort((a,b)=>a.id-b.id); }
function rowValues(row: AppState[TableKey][number], key: TableKey): Array<string|number> {
  const values=row as unknown as Record<string,string|number>;
  return Object.values(fieldMap[key]).map(field=>values[field]);
}
export function csvCell(value: string|number): string {
  const text=String(value);return /[,"\r\n]|^\s|\s$/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;
}
export function normalizeCsvBusinessState(state: AppState): string {
  validateState(state);
  return JSON.stringify(EXPORT_TABLES.map(({key})=>sortedRows(state,key).map(row=>rowValues(row,key))));
}
export function serializeFlutterCsv(state: AppState): string {
  validateState(state);
  return EXPORT_TABLES.map(({name,key})=>{
    const rows=[Object.keys(fieldMap[key]).join(','),...sortedRows(state,key).map(row=>rowValues(row,key).map(csvCell).join(','))];
    return 'Table: '+name+'\n'+rows.join('\r\n')+'\n';
  }).join('');
}
export function assertCsvExportReadback(source: AppState, csv: string): void {
  const parsed=importFlutterCsv(csv);
  if(parsed.warnings.length)throw new Error('导出文件包含非预期警告：'+parsed.warnings.join('；'));
  if(normalizeCsvBusinessState(source)!==normalizeCsvBusinessState(parsed.state))throw new Error('导出文件四表原始字段或关系不一致');
}
