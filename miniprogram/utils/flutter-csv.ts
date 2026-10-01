import { AppState, TableKey, cloneState, emptyState } from '../models/state';
import { tables, validateState } from '../models/validate';
export interface CsvRow { cells: string[]; line: number; marker: boolean }
const names:Record<string,TableKey>={stock_overview:'stockOverviews',buy_record:'buyRecords',sell_record:'sellRecords',parameter_record:'parameterRecords'};
export const fieldMap:Record<TableKey,Record<string,string>>={
 stockOverviews:{id:'id',stock_name:'stockName',dr:'dr',archived:'archived',created_at:'createdAt',updated_at:'updatedAt'},
 buyRecords:{id:'id',overview_id:'overviewId',buy_date:'buyDate',buy_price:'buyPrice',sell_price:'sellPrice',residual_quantity:'residualQuantity',next_buy_price:'nextBuyPrice',dr:'dr',created_at:'createdAt',updated_at:'updatedAt'},
 sellRecords:{id:'id',overview_id:'overviewId',buy_record_id:'buyRecordId',sell_date:'sellDate',buy_price:'buyPrice',sell_price:'sellPrice',sell_quantity:'sellQuantity',dr:'dr',created_at:'createdAt',updated_at:'updatedAt'},
 parameterRecords:{id:'id',overview_id:'overviewId',annual_percentage_rate:'annualPercentageRate',drop_step:'dropStep',dr:'dr',created_at:'createdAt',updated_at:'updatedAt'}
};
export function readRows(input:string):CsvRow[]{
 const source=input.replace(/^\uFEFF/,''), rows:CsvRow[]=[];
 let cells:string[]=[], cell='', quoted=false, closed=false, line=1, startLine=1, start=0;
 const finish=()=>{cells.push(cell);const raw=source.slice(start);rows.push({cells,line:startLine,marker:raw.startsWith('Table: ')});cells=[];cell='';closed=false;};
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else{cell+=c;if(c==='\n')line++;}continue;}
  if(c==='"'){if(cell!==''||closed)throw new Error(`CSV 第 ${line} 行引号位置错误`);quoted=true;continue;}
  if(c===','){cells.push(cell);cell='';closed=false;continue;}
  if(c==='\r'||c==='\n'){finish();if(c==='\r'&&source[i+1]==='\n')i++;line++;startLine=line;start=i+1;continue;}
  if(closed)throw new Error(`CSV 第 ${line} 行引号后存在额外内容`);
  cell+=c;
 }
 if(quoted)throw new Error('CSV 引号未闭合');if(cell!==''||cells.length)finish();return rows;
}
const textFields=new Set(['stockName','buyDate','sellDate','createdAt','updatedAt']);
export interface CsvImportResult { state:AppState; warnings:string[] }
// base supplies INSERT OR REPLACE semantics. Without base this produces a complete restored state.
export function importFlutterCsv(csv:string,base:AppState=emptyState()):CsvImportResult {
 const state=cloneState(base), warnings:string[]=[], seen=new Set<TableKey>(), ids=new Set<string>();
 let table:TableKey|undefined, header:string[]|undefined;
 for(const row of readRows(csv)){
  if(row.cells.length===1&&row.cells[0].trim()==='')continue;
  if(row.marker&&row.cells.length===1){
   if(table && !header)throw new Error('CSV 缺少表头: '+table);
   table=names[row.cells[0].slice(7).trim()];header=undefined;
   if(!table){warnings.push(`第 ${row.line} 行未知表已跳过: ${row.cells[0]}`);continue;}
   if(seen.has(table))throw new Error(`重复 CSV 表分段: ${table}`);seen.add(table);continue;
  }
  if(!table)continue;
  if(!header){header=row.cells.map(c=>c.trim());if(new Set(header).size!==header.length)throw new Error(`第 ${row.line} 行重复表头`);if(!header.includes('id'))throw new Error(`第 ${row.line} 行缺少 id 表头`);continue;}
  if(row.cells.length!==header.length)throw new Error(`CSV 第 ${row.line} 行列数不一致`);
  const mapped:Record<string,unknown>={dr:0,createdAt:'',updatedAt:''};
  if(table==='stockOverviews')mapped.archived=0;
  if(table==='parameterRecords'){mapped.annualPercentageRate=0.15;mapped.dropStep=0.97;}
  for(let i=0;i<header.length;i++){
   const field=fieldMap[table][header[i]];if(!field){warnings.push(`忽略未知列: ${table}.${header[i]}`);continue;}
   const raw=row.cells[i];if(textFields.has(field))mapped[field]=raw;
   else{if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw.trim()))throw new Error(`CSV 第 ${row.line} 行数值无效: ${header[i]}`);mapped[field]=Number(raw);}
  }
  const identity=`${table}.${String(mapped.id)}`;if(ids.has(identity))throw new Error(`CSV 重复 ID: ${identity}`);ids.add(identity);
  // Union assignment is deliberately confined to the validated file-format boundary.
  const records=state[table] as unknown as Record<string,unknown>[];
  const index=records.findIndex(r=>r.id===mapped.id);if(index<0)records.push(mapped);else records[index]=mapped;
 }
 for(const key of tables){if(!seen.has(key))throw new Error(`CSV 缺少表分段: ${key}`);if(!header && table===key)throw new Error(`CSV 缺少表头: ${key}`);state[key].sort((a,b)=>a.id-b.id);state.metadata.nextIds[key]=Math.max(state.metadata.nextIds[key],1,...state[key].map(r=>r.id+1));}
 validateState(state);return {state,warnings};
}
