import { parseDate } from '../utils/date';
export function calculatePrices(buyPrice: number, buyDate: string, annualPercentageRate: number, dropStep: number, now: Date): [number, number] {
  const days = Math.trunc((now.getTime() - parseDate(buyDate).getTime()) / 86400000);
  const sell = days >= 0 && days <= 30 ? (1 + annualPercentageRate / 12) * buyPrice : (1 + days / 365 * annualPercentageRate) * buyPrice;
  return [sell, dropStep * sell];
}
