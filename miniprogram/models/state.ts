export type Flag = 0 | 1;
export interface Row { id: number; dr: Flag; createdAt: string; updatedAt: string }
export interface StockOverview extends Row { stockName: string; archived: Flag }
export interface BuyRecord extends Row { overviewId: number; buyDate: string; buyPrice: number; sellPrice: number; residualQuantity: number; nextBuyPrice: number }
export interface SellRecord extends Row { overviewId: number; buyRecordId: number; sellDate: string; buyPrice: number; sellPrice: number; sellQuantity: number }
export interface ParameterRecord extends Row { overviewId: number; annualPercentageRate: number; dropStep: number }
export type TableKey = 'stockOverviews' | 'buyRecords' | 'sellRecords' | 'parameterRecords';
export interface AppState { schemaVersion: 1; stockOverviews: StockOverview[]; buyRecords: BuyRecord[]; sellRecords: SellRecord[]; parameterRecords: ParameterRecord[]; metadata: { revision: number; nextIds: Record<TableKey, number> } }
export type AssetStatus = 'holding' | 'watching' | 'cleared' | 'archived';
export interface AssetSummary { id: number; stockName: string; archived: Flag; activeBuyCount: number; recordCount: number; holdingQuantity: number; holdingCost: number; averageCost: number; lowestSellPrice: number | null; lowestNextBuyPrice: number | null; sellCount: number; totalSellQuantity: number; realizedProfit: number; latestSellDate: string | null; assetStatus: AssetStatus; hasRecords: boolean }
export function emptyState(): AppState { return { schemaVersion: 1, stockOverviews: [], buyRecords: [], sellRecords: [], parameterRecords: [], metadata: { revision: 0, nextIds: { stockOverviews: 1, buyRecords: 1, sellRecords: 1, parameterRecords: 1 } } }; }
export function cloneState(state: AppState): AppState { return JSON.parse(JSON.stringify(state)) as AppState; }
