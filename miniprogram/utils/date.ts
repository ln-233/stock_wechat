// Local date-only parsing avoids JavaScript's UTC interpretation of YYYY-MM-DD.
export function parseDate(value: string): Date {
  const parts = /^(\d{4})[.-](\d{2})[.-](\d{2})$/.exec(value);
  if (!parts) throw new Error(`日期格式错误: ${value}`);
  const year = Number(parts[1]), month = Number(parts[2]), day = Number(parts[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) throw new Error(`日期无效: ${value}`);
  return date;
}
export function localIso(date: Date): string {
  const p = (n: number, size = 2) => String(n).padStart(size, '0');
  return `${p(date.getFullYear(), 4)}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}.${p(date.getMilliseconds(), 3)}`;
}
export function validateInputDate(value: string, now: Date): void {
  const d = parseDate(value), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (d > today) throw new Error('日期不能晚于今天');
}
