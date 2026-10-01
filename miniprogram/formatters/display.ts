/** Display strings only. Never round or replace stored numbers. */
export function price(value: number | null): string {
  return value === null || !Number.isFinite(value) ? '--' : value.toFixed(3);
}
export function homePrice(value: number | null): string {
  return value === null || value <= 0 ? '--' : price(value);
}
export function quantity(value: number): string { return Number.isFinite(value) ? String(value) : '--'; }
export function money(value: number): string { return Number.isFinite(value) ? value.toFixed(2) : '--'; }
export function profit(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '--';
  const text = value.toFixed(digits);
  return Number(text) === 0 ? (0).toFixed(digits) : value > 0 ? '+' + text : text;
}
export function percent(value: number): string {
  return Number.isFinite(value) ? (value * 100).toFixed(1) + '%' : '--';
}
