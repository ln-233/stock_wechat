export interface StorageAdapter { get(key: string): unknown; set(key: string, value: string): void }
export class WechatStorage implements StorageAdapter {
  get(key:string):unknown { return wx.getStorageSync(key); }
  set(key:string,value:string):void { wx.setStorageSync(key,value); }
}
export class MemoryStorage implements StorageAdapter {
  readonly values = new Map<string, string>(); failKey: string | null = null;
  get(key:string):unknown { return this.values.get(key); }
  set(key:string,value:string):void { if(key===this.failKey)throw new Error('模拟 Storage 写入失败');this.values.set(key,value); }
}
