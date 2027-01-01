import { AssetCard } from '../../view-model/home';
Component({
  properties: { fontStyle: String, asset: { type: Object, value: { id: 0 } as AssetCard } },
  methods: {
    open() { if (this.data.asset.id) this.triggerEvent('open', { id: this.data.asset.id }); },
    menu() { if (this.data.asset.id) this.triggerEvent('menu', { id: this.data.asset.id }); }
  }
});
