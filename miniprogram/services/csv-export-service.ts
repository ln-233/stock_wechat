import { AppState } from '../models/state';
import { serializeFlutterCsv, assertCsvExportReadback } from '../utils/flutter-csv-export';
import { backupSummary } from './data-safety-service';

export const MAX_EXPORT_FILES=3;
export const EXPORT_FILE_PATTERN=/^database_data_\d{8}_\d{6}\.csv$/;
// Native pages can be recreated while an earlier file callback is still pending.
// Coordinate this private directory in memory, never with a Storage lock/key.
const activeDirectories=new Set<string>();
export interface ExportFilePort {
  readonly directory:string;
  available():boolean;
  ensureDirectory():Promise<void>;
  list():Promise<string[]>;
  remove(path:string):Promise<void>;
  write(path:string,text:string):Promise<void>;
  read(path:string):Promise<string>;
}
export type ExportErrorCode='BUSY'|'UNSUPPORTED'|'SOURCE'|'SERIALIZE'|'FILE_WRITE'|'FILE_READ'|'PARSE_BACK'|'FILE_CLEANUP'|'FILE_OUTLET';
export class CsvExportError extends Error {
  constructor(readonly code:ExportErrorCode, message:string){super(message);this.name='CsvExportError';}
}
export interface ExportArtifact {path:string;fileName:string;csv:string;summary:ReturnType<typeof backupSummary>}
function fileName(date:Date):string {
  if(!Number.isFinite(date.getTime()))throw new Error('导出时间无效');
  const n=(v:number)=>String(v).padStart(2,'0');
  return 'database_data_'+date.getFullYear()+n(date.getMonth()+1)+n(date.getDate())+'_'+n(date.getHours())+n(date.getMinutes())+n(date.getSeconds())+'.csv';
}
function reason(error:unknown):string {
  if(error instanceof Error)return error.message;
  if(error&&typeof error==='object'&&'errMsg' in error)return String((error as {errMsg:unknown}).errMsg);
  return String(error);
}
export class CsvExportService {
  private busy=false;
  private readonly artifacts=new WeakSet<ExportArtifact>();
  constructor(private readonly source:()=>AppState,private readonly files:ExportFilePort,private readonly clock:()=>Date=()=>new Date()){}
  preview(){return backupSummary(this.source());}
  private begin():void {
    if(this.busy||activeDirectories.has(this.files.directory))throw new CsvExportError('BUSY','正在处理文件，请稍后');
    this.busy=true;activeDirectories.add(this.files.directory);
  }
  private finish():void {this.busy=false;activeDirectories.delete(this.files.directory);}
  async generate():Promise<ExportArtifact> {
    this.begin();let stage:ExportErrorCode='SOURCE',path='';
    try {
      if(!this.files.available())throw new CsvExportError('UNSUPPORTED','当前微信不支持文件转发，请更新微信后重试');
      const state=this.source();stage='SERIALIZE';const csv=serializeFlutterCsv(state),summary=backupSummary(state);
      stage='FILE_WRITE';await this.files.ensureDirectory();
      stage='FILE_CLEANUP';const existing=(await this.files.list()).filter(name=>EXPORT_FILE_PATTERN.test(name)).sort();
      let date=this.clock(),name=fileName(date);
      while(existing.includes(name)){date=new Date(date.getTime()+1000);name=fileName(date);}
      // Only app-owned exports in its private directory. Abort if cleanup fails,
      // rather than growing the sandbox without a bound. External copies are untouched.
      for(const old of existing.slice(0,Math.max(0,existing.length-MAX_EXPORT_FILES+1)))await this.files.remove(this.files.directory+'/'+old);
      path=this.files.directory+'/'+name;
      stage='FILE_WRITE';await this.files.write(path,csv);
      stage='FILE_READ';const actual=await this.files.read(path);
      stage='PARSE_BACK';if(actual!==csv)throw new Error('文件回读与生成内容不同');assertCsvExportReadback(state,actual);
      const artifact=Object.freeze({path,fileName:name,csv,summary});this.artifacts.add(artifact);return artifact;
    }catch(error){
      if(path){try{await this.files.remove(path);}catch{/* Partial private file only; next export enforces the same bound. */}}
      if(error instanceof CsvExportError)throw error;
      throw new CsvExportError(stage,reason(error));
    }finally{this.finish();}
  }
  // In-memory reservation only. The page calls the native API synchronously in
  // bindtap; never re-read files or validate CSV on the user TAP call stack.
  reserveForSend(artifact:ExportArtifact):()=>void {
    if(!this.artifacts.has(artifact))throw new CsvExportError('FILE_OUTLET','请先生成并校验导出文件');
    this.begin();let released=false;
    return ()=>{if(!released){released=true;this.finish();}};
  }
}
