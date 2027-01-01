Component({
  properties: { fontStyle: String, asset: {type:Object,value:{id:0}} },
  methods: {
    openHistory() { if (this.data.asset.id) this.triggerEvent('history', {id:this.data.asset.id}); },
    reopen() { if (this.data.asset.id) this.triggerEvent('reopen', {id:this.data.asset.id}); }
  }
});
