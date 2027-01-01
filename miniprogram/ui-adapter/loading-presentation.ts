// Presentation only. Does not delay data reads or alter Storage/transaction timing.
export const FAST_LOAD_THRESHOLD_MS = 150;
export interface LoadingHost {
  data: {ready:boolean;loading:boolean};
  setData(patch: Record<string, unknown>): void;
}
export class DelayedLoading {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private revision = 0;
  private disposed = false;
  constructor(private readonly host: LoadingHost) {}
  begin(): number | undefined {
    if (this.disposed) return undefined;
    this.clear(); const revision = ++this.revision;
    if (!this.host.data.ready) {
      this.timer = setTimeout(() => {
        this.timer = undefined;
        if (!this.disposed && revision === this.revision && !this.host.data.ready) this.host.setData({loading:true});
      }, FAST_LOAD_THRESHOLD_MS);
    }
    return revision;
  }
  success(revision: number | undefined, patch: Record<string, unknown>): boolean {
    if (revision === undefined || this.disposed || revision !== this.revision) return false;
    this.clear(); this.host.setData({...patch,ready:true,loading:false,error:''}); return true;
  }
  failure(revision: number | undefined, patch: Record<string, unknown>): boolean {
    if (revision === undefined || this.disposed || revision !== this.revision) return false;
    this.clear(); this.host.setData({...patch,loading:false}); return true;
  }
  dispose(): void { this.disposed = true; this.revision++; this.clear(); }
  private clear() { if (this.timer !== undefined) clearTimeout(this.timer); this.timer = undefined; }
}
const presentations = new WeakMap<LoadingHost, DelayedLoading>();
export function pageLoading(host: LoadingHost): DelayedLoading {
  let presentation = presentations.get(host);
  if (!presentation) { presentation = new DelayedLoading(host); presentations.set(host,presentation); }
  return presentation;
}
export function disposePageLoading(host: LoadingHost): void { pageLoading(host).dispose(); }
