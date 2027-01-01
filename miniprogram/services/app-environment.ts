// A session-only ordinary-user preview. Never changes Repository or Storage.
let ordinaryUserMode = false;
export function configureUserMode(query: Record<string, string | undefined> = {}): void {
  if (query.userMode === '1') ordinaryUserMode = true;
}
export function isDevelopment(): boolean {
  try { return !ordinaryUserMode && wx.getAccountInfoSync().miniProgram.envVersion === 'develop'; }
  catch { return false; } // Unknown/unsupported environment fails closed.
}
export function developerInspect(value?: string): boolean { return isDevelopment() && value === '1'; }
export function blockDeveloperRoute(options: {inspect?: string; preview?: string}): boolean {
  if (isDevelopment() || (options.inspect !== '1' && options.preview !== 'empty')) return false;
  wx.reLaunch({url:'/pages/home/index'});
  return true;
}
