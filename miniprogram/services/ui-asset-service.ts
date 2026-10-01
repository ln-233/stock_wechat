import { AssetService } from './asset-service';
import { homeView } from '../view-model/home';

export class UiAssetService {
  constructor(readonly assets: AssetService) {}
  home() { return homeView(this.assets.getState()); }
  visibleAsset(id: number) {
    const asset = this.assets.getAssetById(id);
    if (!asset || asset.dr !== 0 || asset.archived !== 0) throw new Error('资产不存在或已隐藏，请刷新首页');
    return asset;
  }
  create(name: string) { return this.assets.createAsset(name); }
  rename(id: number, name: string) { this.visibleAsset(id); this.assets.renameAsset(id, name); }
  remove(id: number) { this.visibleAsset(id); this.assets.deleteAsset(id); }
}
