import { AssetService } from './asset-service';
import { HomeFilter, homeView } from '../view-model/home';

export class DuplicateAssetNameError extends Error {
  constructor(readonly assetId: number, readonly assetName: string) {
    super('已存在同名资产'); this.name = 'DuplicateAssetNameError';
  }
}

export class UiAssetService {
  constructor(readonly assets: AssetService) {}
  home(filter: HomeFilter = 'CURRENT') { return homeView(this.assets.getState(), filter); }
  visibleAsset(id: number) {
    const asset = this.assets.getAssetById(id);
    if (!asset || asset.dr !== 0 || asset.archived !== 0) throw new Error('资产不存在或已隐藏，请刷新首页');
    return asset;
  }
  duplicateName(name: string, excludeId = 0) {
    return this.assets.getState().stockOverviews.filter(a => a.dr === 0 && a.archived === 0 &&
      a.id !== excludeId && a.stockName === name.trim()).sort((a,b) => a.id - b.id)[0];
  }
  create(name: string) {
    const duplicate = this.duplicateName(name);
    if (duplicate) throw new DuplicateAssetNameError(duplicate.id, duplicate.stockName);
    return this.assets.createAsset(name.trim());
  }
  rename(id: number, name: string) {
    this.visibleAsset(id);
    const duplicate = this.duplicateName(name, id);
    if (duplicate) throw new DuplicateAssetNameError(duplicate.id, duplicate.stockName);
    this.assets.renameAsset(id, name.trim());
  }
  remove(id: number) { this.visibleAsset(id); this.assets.deleteAsset(id); }
}
