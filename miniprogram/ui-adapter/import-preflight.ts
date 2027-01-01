import { importFlutterCsv } from '../utils/flutter-csv';
import { backupSummary } from '../services/data-safety-service';
export function importPreflightDetails(csv: string) {
  // Presentation inspection uses the existing parser only. The original formal
  // preview/commit remains the sole authorized import pipeline and stale guard.
  const summary=backupSummary(importFlutterCsv(csv).state);
  return {drRecordCount:summary.drRecordCount,archivedAssetCount:summary.archivedAssetCount,
    duplicateNameGroupCount:summary.duplicateNameGroupCount,duplicateWarning:summary.duplicateNameGroupCount
    ?'发现 '+summary.duplicateNameGroupCount+' 组同名资产，将按原数据 ID 独立恢复，不会自动合并。':''};
}
