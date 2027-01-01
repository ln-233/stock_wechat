import { ExportFilePort } from '../services/csv-export-service';
export function createNativeExportFilePort():ExportFilePort {
  const fs=wx.getFileSystemManager(),directory=wx.env.USER_DATA_PATH+'/stock-csv-exports';
  return {
    directory,
    available(){try{return typeof wx.shareFileMessage==='function'&&wx.canIUse('shareFileMessage');}catch{return false;}},
    async ensureDirectory(){try{fs.accessSync(directory);}catch{fs.mkdirSync(directory,true);}},
    list:()=>new Promise((resolve,reject)=>fs.readdir({dirPath:directory,success:r=>resolve(r.files),fail:reject})),
    remove:path=>new Promise((resolve,reject)=>fs.unlink({filePath:path,success:()=>resolve(),fail:reject})),
    write:(path,text)=>new Promise((resolve,reject)=>fs.writeFile({filePath:path,data:text,encoding:'utf8',success:()=>resolve(),fail:reject})),
    read:path=>new Promise((resolve,reject)=>fs.readFile({filePath:path,encoding:'utf8',success:r=>{
      if(typeof r.data==='string')resolve(r.data);else reject(new Error('文件回读编码无效'));
    },fail:reject}))
  };
}
