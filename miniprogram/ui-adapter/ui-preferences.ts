import { FontLevel, isFontLevel } from './font-profiles';
export const UI_PREFERENCE_KEY = 'stock.wechat.ui.preferences.v1';
let currentLevel: FontLevel | undefined;
function decode(value: unknown): FontLevel {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 3;
  const preference = value as {version?:unknown;fontSizeLevel?:unknown};
  return preference.version === 1 && isFontLevel(preference.fontSizeLevel) ? preference.fontSizeLevel : 3;
}
export function initializeUiPreferences(): void {
  try { currentLevel = decode(wx.getStorageSync(UI_PREFERENCE_KEY)); }
  catch { currentLevel = 3; } // UI preference must never block business startup.
}
export function getFontLevel(): FontLevel {
  if (currentLevel === undefined) initializeUiPreferences();
  return currentLevel ?? 3;
}
export function saveFontLevel(value: unknown): FontLevel {
  if (!isFontLevel(value)) throw new Error('请选择有效的字体大小');
  if (value === getFontLevel()) return value;
  wx.setStorageSync(UI_PREFERENCE_KEY, {version:1,fontSizeLevel:value});
  const persisted: unknown = wx.getStorageSync(UI_PREFERENCE_KEY);
  if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted) ||
      (persisted as {version?:unknown}).version !== 1 ||
      (persisted as {fontSizeLevel?:unknown}).fontSizeLevel !== value) throw new Error('字体设置未能确认保存，请重试');
  currentLevel = value;
  return value;
}
