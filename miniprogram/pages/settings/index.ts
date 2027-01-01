import { FONT_LABELS, fontProfileStyle, isFontLevel } from '../../ui-adapter/font-profiles';
import { getFontLevel, saveFontLevel } from '../../ui-adapter/ui-preferences';
import { initialFontData, syncFontPresentation } from '../../ui-adapter/font-presentation';
Page({
  data: { ...initialFontData, savedLevel:3, draftLevel:3, draftLabel:'标准',
    levels:FONT_LABELS, previewStyle:fontProfileStyle(3,true), saving:false, error:'' },
  onLoad() {
    const level = getFontLevel();
    this.setData({savedLevel:level,draftLevel:level,draftLabel:FONT_LABELS[level-1],previewStyle:fontProfileStyle(level,true)});
    syncFontPresentation(this);
  },
  onShow() { syncFontPresentation(this); },
  updateDraft(level: unknown) {
    if (this.data.saving || !isFontLevel(level) || this.data.draftLevel === level) return;
    this.setData({draftLevel:level,draftLabel:FONT_LABELS[level-1],previewStyle:fontProfileStyle(level,true),error:''});
  },
  changeDraft(event: WechatMiniprogram.SliderChange) { this.updateDraft(event.detail.value); },
  restoreStandard() {
    this.updateDraft(3);
  },
  save() {
    if (this.data.saving || this.data.draftLevel === this.data.savedLevel) return;
    if (!isFontLevel(this.data.draftLevel)) { this.setData({error:'请选择有效的字体大小'}); return; }
    this.setData({saving:true,error:''});
    try {
      const savedLevel = saveFontLevel(this.data.draftLevel);
      this.setData({savedLevel}); syncFontPresentation(this);
      wx.showToast({title:'字体大小已保存',icon:'success'});
    } catch (error) { this.setData({error:'保存失败：' + (error instanceof Error ? error.message : String(error))}); }
    finally { this.setData({saving:false}); }
  },
  back() {
    if (!this.data.saving) wx.navigateBack({fail:() => wx.reLaunch({url:'/pages/home/index'})});
  }
});
