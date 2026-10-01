import { StorageAdapter, WechatStorage } from '../storage/adapter';
import { SnapshotStorage } from '../storage/snapshot';
import { AssetRepository } from '../repositories/asset-repository';
import { AssetService } from './asset-service';
import { UiAssetService } from './ui-asset-service';
import { VerifiedTransferService } from './verified-transfer-service';

export function createUiContext(adapter: StorageAdapter = new WechatStorage(), clock?: () => Date) {
  const repository = new AssetRepository(new SnapshotStorage(adapter));
  const verifiedRepository = new AssetRepository(new SnapshotStorage(adapter, 'stock.wechat.phase1.verify'));
  const assets = new AssetService(repository, clock);
  return { repository, assets, ui: new UiAssetService(assets),
    transfer: new VerifiedTransferService(verifiedRepository, repository) };
}
let context: ReturnType<typeof createUiContext> | undefined;
export function getUiContext() { return context || (context = createUiContext()); }
