import { getUiContext } from '../../services/ui-context';
import { percent } from '../../formatters/display';
const ui = getUiContext();
Page({
  data: {
    name: '', error: '', saving: false, saved: false,
    annualPercentage: percent(0.15), dropPercentage: percent(0.03)
  },
  onNameInput(event: WechatMiniprogram.Input) {
    if (!this.data.saved && !this.data.saving) this.setData({ name: event.detail.value, error: '' });
  },
  save() {
    if (this.data.saving) return;
    if (this.data.saved) { this.returnHome(); return; }
    if (!this.data.name.trim()) { this.setData({ error: '请输入股票名称' }); return; }
    this.setData({ saving: true, error: '' });
    try {
      ui.ui.create(this.data.name);
      // A navigation failure must never allow a second create.
      this.setData({ saved: true });
      wx.showToast({ title: '资产已添加', icon: 'success' });
      this.returnHome();
    } catch (error) {
      this.setData({ error: (this.data.saved ? '资产已保存。' : '') +
        (error instanceof Error ? error.message : String(error)) });
    } finally { this.setData({ saving: false }); }
  },
  returnHome() {
    wx.navigateBack({ fail: () => wx.reLaunch({
      url: '/pages/home/index',
      fail: error => this.setData({ error: (this.data.saved ? '资产已保存，' : '') +
        '返回失败，请点击返回首页重试。' + error.errMsg })
    }) });
  },
  cancel() { if (!this.data.saving) this.returnHome(); }
});
