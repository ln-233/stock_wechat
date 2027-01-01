import { chooseCsvText } from '../utils/verification-file';

// Classify only the native picker failure, never CSV parsing or file-read failures.
export function isImportPickerCancel(error:unknown):boolean {
  const message=error instanceof Error?error.message:String(error);
  return message.startsWith('文件选择未完成:') && /\bcancel(?:led|ed)?\b/i.test(message);
}
export async function chooseImportCsv():Promise<{name:string;text:string;size?:number}|undefined> {
  try { return await chooseCsvText(); }
  catch (error) { if (isImportPickerCancel(error)) return undefined; throw error; }
}
