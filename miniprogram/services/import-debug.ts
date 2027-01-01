import { AppState } from '../models/state';
import { isDevelopment } from './app-environment';

// Diagnostics are available only in development, outside ordinary-user mode.
let enabled = true;
export function setImportDebugLogging(value: boolean): void { enabled = value; }
type Diagnostic = Record<string, string | number | boolean | undefined>;
export function importDebug(stage: string, detail: Diagnostic): void {
  if (enabled && isDevelopment()) console.info('[CSV_IMPORT]', stage, detail);
}
export function homeLoadDebug(namespace: string, assetCount: number): void {
  if (enabled && isDevelopment()) console.info('[HOME_LOAD]', { namespace, assetCount });
}
export function importCounts(state: AppState): Diagnostic {
  return { schemaVersion: state.schemaVersion, assetCount: state.stockOverviews.length,
    buyCount: state.buyRecords.length, sellCount: state.sellRecords.length, parameterCount: state.parameterRecords.length };
}
