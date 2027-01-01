import { StorageAdapter, WechatStorage } from '../storage/adapter';
import { SnapshotStorage } from '../storage/snapshot';
import { AssetRepository } from '../repositories/asset-repository';
import { AssetService } from './asset-service';
import { UiAssetService } from './ui-asset-service';
import { UiDetailService } from './ui-detail-service';
import { UiHistoryService } from './ui-history-service';
import { VerifiedTransferService } from './verified-transfer-service';
import { FormalCsvImportService } from './formal-csv-import-service';
import { FORMAL_STORAGE_NAMESPACE, VERIFY_STORAGE_NAMESPACE } from './storage-namespaces';
import { SnapshotV2Store, QuotaInfo } from '../storage/snapshot-v2-store';
import { SnapshotRecoveryService } from './snapshot-recovery-service';
import { StateStore } from '../storage/snapshot-state-store';

function wireContext(adapter:StorageAdapter,clock:(()=>Date)|undefined,storage:StateStore,snapshot?:SnapshotV2Store) {
  const repository = new AssetRepository(storage);
  const verifiedRepository = new AssetRepository(new SnapshotStorage(adapter, VERIFY_STORAGE_NAMESPACE));
  const assets = new AssetService(repository, clock);
  return { repository, assets, ui: new UiAssetService(assets), detail: new UiDetailService(assets, clock), history: new UiHistoryService(assets), csvImport: new FormalCsvImportService(repository),
    transfer: new VerifiedTransferService(verifiedRepository, repository), snapshot, recovery:snapshot?new SnapshotRecoveryService(snapshot):undefined };
}
// Explicit V1 compatibility factory for historical regressions. No production caller uses it.
export function createLegacyUiContext(adapter:StorageAdapter,clock?:()=>Date){return wireContext(adapter,clock,new SnapshotStorage(adapter,FORMAL_STORAGE_NAMESPACE));}
export function createUiContext(adapter:StorageAdapter=new WechatStorage(),clock?:()=>Date,quota:()=>QuotaInfo=()=>wx.getStorageInfoSync()){
  const snapshot=new SnapshotV2Store(adapter,quota);return wireContext(adapter,clock,snapshot,snapshot);
}
let context: ReturnType<typeof createUiContext> | undefined;
export function getUiContext() { return context || (context = createUiContext()); }
