import { localIso } from '../utils/date';
export type OperationKind = 'buy' | 'sell' | 'dividend' | 'parameters';
export interface FormField { key: string; label: string; date: boolean; integer: boolean; suffix: string }
export interface OperationForm { kind: OperationKind; title: string; buyId: number; fields: FormField[]; values: Record<string,string>; maxDate: string; pickerDate: string; hint: string }
const field = (key: string, label: string, suffix = '', date = false, integer = false): FormField => ({key,label,suffix,date,integer});
export function operationForm(kind: OperationKind, now: Date, defaults: { annual: string; drop: string; buyId?: number; sellPrice?: string; remaining?: number }): OperationForm {
  const maxDate = localIso(now).slice(0,10), date = maxDate.replace(/-/g,'.');
  const base = { kind, buyId: defaults.buyId || 0, maxDate, pickerDate: maxDate, hint: '', values: {} as Record<string,string>, fields: [] as FormField[], title: '' };
  if (kind === 'buy') return {...base,title:'添加买入记录',fields:[field('date','买入日期','',true),field('price','买入价格'),field('quantity','买入数量','',false,true)],values:{date,price:'',quantity:''}};
  if (kind === 'sell') return {...base,title:'卖出',hint:'剩余数量：'+defaults.remaining,fields:[field('price','卖出价格'),field('quantity','卖出数量','',false,true),field('date','卖出日期','',true)],values:{date,price:defaults.sellPrice || '',quantity:''}};
  if (kind === 'dividend') return {...base,title:'登记分红',fields:[field('date','分红日期','',true),field('perTen','每十份分红价格')],values:{date,perTen:''}};
  return {...base,title:'参数设置',hint:'下跌台阶 = (1 - 播种价 ÷ 收割价) × 100%',fields:[field('annual','年化收益率','%'),field('drop','下跌台阶','%')],values:{annual:defaults.annual,drop:defaults.drop}};
}
export function formNumber(value: string, label: string, integer = false): number {
  const input = value.trim();
  if (!(integer ? /^\d+$/ : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/).test(input)) throw new Error('请输入有效的'+label);
  const number = Number(input);
  if (!Number.isFinite(number) || (integer && !Number.isSafeInteger(number))) throw new Error('请输入有效的'+label);
  return number;
}
