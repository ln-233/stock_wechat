export function navigateDataSafety(page: {setData(patch:Record<string,unknown>):void}, section:'export'|'safety'): void {
  wx.navigateTo({url:'/pages/data-safety/index'+(section==='export'?'?section=export':''),fail:error=>page.setData({actionError:error.errMsg})});
}
