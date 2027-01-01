import { fontProfileStyle, FontLevel } from './font-profiles';
import { getFontLevel } from './ui-preferences';
export const initialFontData = {fontLevel:3 as FontLevel,fontStyle:''};
interface FontPage { data:{fontLevel:FontLevel;fontStyle:string}; setData(patch:Record<string,unknown>):void }
export function syncFontPresentation(page: FontPage): void {
  const fontLevel = getFontLevel(), fontStyle = fontProfileStyle(fontLevel);
  if (page.data.fontLevel !== fontLevel || page.data.fontStyle !== fontStyle) page.setData({fontLevel,fontStyle});
}
const settingsReturns = new WeakSet<object>();
export function consumeSettingsReturn(page: object): boolean {
  const pending = settingsReturns.has(page); settingsReturns.delete(page); return pending;
}
export function navigateSettings(page: {setData(patch:Record<string,unknown>):void}): void {
  settingsReturns.add(page);
  wx.navigateTo({url:'/pages/settings/index',fail:error => {
    settingsReturns.delete(page); page.setData({actionError:error.errMsg});
  }});
}
