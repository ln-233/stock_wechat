# Typography Inventory — OPT-017

2026-10-04 Font Size Settings：原 tokens.wxss / app.wxss 及全部既有字体规则声明值保持，标准 profile 不施加生产覆盖。新增共享 font-profiles.ts 为25个字号与7个px行高提供五档离散 override；字体家族/权重/比例行高沿用原值。完整表与 clamp 记录见 docs/font-size-profiles.md。仅 Add/Detail 输入文字高度改为已有行高变量，标准计算仍52/44rpx，小档不降低其原minimum。asset-card 数字在非标准 profile 可换行，默认仍批准ellipsis。Settings 是新增页面，其字体规则不属于原13 WXSS历史清单；旧原始清单不覆盖。当前规范不再将“所有档位完全相同”作为要求，而是标准兼容、语义profile一致、布局契约稳定与真机截图复核。

2026-10-04 Batch02 Revision01：仅新增清仓header action字体规则 label24/500/line-body1.4；该卡既有标题/四指标字号、其他12个WXSS解析字体与所有token保持。总览selected不调整字体，仅背景和inset描边。本轮当前清单84条，原始82条修改前清单不覆盖。

2026-10-04 Batch02 批准例外：仅 cleared-asset-card 重排。名称32→34/500，标签20→24/400，普通值26→28/500，盈亏26→32/600，日期26→24/400并 muted；字段行高统一使用现有 Home label34/value42 token。删除按钮字体规则，不新增字体或改变 token 值。ux-polish-typography-before.json 保持原始历史清单；ux-polish-typography-after.json 刷新为当前实现。回归逐规则核对其余12个WXSS的解析 typography 完全不变，不能扩大本例外范围。

2026-10-04。修改前完整扫描13个WXSS、82条字体规则。原始与解析值在ux-polish-typography-before.json，当前清单在ux-polish-typography-after.json。以下保留修改前现状；未声明字段继承已有样式，不能据此假定浏览器默认值。

## 近似值判定

20/24/28标签对应Cleared/Home/交易；26是清仓值/错误/预览标签，28/30值对应Home/交易，34/36/38对应Home卡名/section/nav，40为空态标题。显示44/48对应总览/Drawer和Detail参数主值。无证据将这些已批准角色合并字号，使用独立语义alias保持值；同角色重复硬编码收敛到同token。

## 修改前逐规则清单

| 文件 | Selector | font-family | font-size | font-weight | line-height |
|---|---|---|---|---|---|
| miniprogram/app.wxss | page | -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif | 28rpx | —（未声明） | —（未声明） |
| miniprogram/app.wxss | .title | —（未声明） | 40rpx | 600 | —（未声明） |
| miniprogram/app.wxss | .subtitle | —（未声明） | 34rpx | 600 | —（未声明） |
| miniprogram/app.wxss | .muted | —（未声明） | —（未声明） | —（未声明） | 1.55 |
| miniprogram/app.wxss | button | —（未声明） | 28rpx | —（未声明） | 96rpx |
| miniprogram/app.wxss | .error | —（未声明） | 26rpx | —（未声明） | 1.6 |
| miniprogram/app.wxss | .name-input | —（未声明） | 30rpx | —（未声明） | —（未声明） |
| miniprogram/components/app-icon/index.wxss | .icon-container | —（未声明） | —（未声明） | —（未声明） | 1 |
| miniprogram/components/asset-card/index.wxss | .name | —（未声明） | 34rpx | 500 | 1.4 |
| miniprogram/components/asset-card/index.wxss | .status | —（未声明） | 24rpx | 500 | 32rpx |
| miniprogram/components/asset-card/index.wxss | .more | —（未声明） | —（未声明） | —（未声明） | 88rpx |
| miniprogram/components/asset-card/index.wxss | .label | —（未声明） | 24rpx | 400 | 34rpx |
| miniprogram/components/asset-card/index.wxss | .number | —（未声明） | 28rpx | 500 | 42rpx |
| miniprogram/components/cleared-asset-card/index.wxss | .asset-name | —（未声明） | 32rpx | —（未声明） | 1.4 |
| miniprogram/components/cleared-asset-card/index.wxss | .metric-label | —（未声明） | 20rpx | —（未声明） | 1.4 |
| miniprogram/components/cleared-asset-card/index.wxss | .metric-value | —（未声明） | 26rpx | —（未声明） | 1.3 |
| miniprogram/components/cleared-asset-card/index.wxss | .view-records | —（未声明） | 28rpx | —（未声明） | 1.4 |
| miniprogram/components/flutter-drawer/index.wxss | .drawer-greeting | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/components/flutter-drawer/index.wxss | .drawer-title | —（未声明） | 44rpx | 500 | 1.4 |
| miniprogram/components/flutter-drawer/index.wxss | .section-title | —（未声明） | 28rpx | 400 | —（未声明） |
| miniprogram/components/flutter-drawer/index.wxss | .menu-card | —（未声明） | —（未声明） | —（未声明） | 1.4 |
| miniprogram/components/flutter-drawer/index.wxss | .menu-title | —（未声明） | 32rpx | 400 | 44rpx |
| miniprogram/components/flutter-drawer/index.wxss | .menu-subtitle | —（未声明） | 28rpx | —（未声明） | 40rpx |
| miniprogram/components/flutter-nav/index.wxss | .navigation-title | —（未声明） | 38rpx | 500 | 1.3 |
| miniprogram/pages/add-asset/index.wxss | .add-heading | —（未声明） | 38rpx | 500 | 52rpx |
| miniprogram/pages/add-asset/index.wxss | .add-description | —（未声明） | 28rpx | —（未声明） | 1.55 |
| miniprogram/pages/add-asset/index.wxss | .field-label | —（未声明） | 28rpx | 400 | 40rpx |
| miniprogram/pages/add-asset/index.wxss | .input-wrap input | —（未声明） | 38rpx | —（未声明） | 52rpx |
| miniprogram/pages/add-asset/index.wxss | .save-button | —（未声明） | 36rpx | 500 | 104rpx |
| miniprogram/pages/asset-detail/index.wxss | .parameter-label | —（未声明） | 28rpx | —（未声明） | 1.4 |
| miniprogram/pages/asset-detail/index.wxss | .parameter-value | —（未声明） | 48rpx | 500 | 1.25 |
| miniprogram/pages/asset-detail/index.wxss | .transaction-strip | —（未声明） | 32rpx | 400 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .count | —（未声明） | 24rpx | 400 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .holding-heading | —（未声明） | 36rpx | 400 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .year | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .day | —（未声明） | 30rpx | 400 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .metric-label | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .metric-value | —（未声明） | 30rpx | 400 | 1.3 |
| miniprogram/pages/asset-detail/index.wxss | .operation-fab | —（未声明） | 32rpx | —（未声明） | 1.2 |
| miniprogram/pages/asset-detail/index.wxss | .empty-card | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .empty | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .error | —（未声明） | 26rpx | —（未声明） | 1.5 |
| miniprogram/pages/asset-detail/index.wxss | .sheet-title | —（未声明） | 32rpx | 800 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .operation-choice | —（未声明） | —（未声明） | —（未声明） | 1.3 |
| miniprogram/pages/asset-detail/index.wxss | .choice-icon | —（未声明） | 36rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .choice-title | —（未声明） | 28rpx | 700 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .choice-subtitle | —（未声明） | 24rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .dialog-heading | —（未声明） | 32rpx | 800 | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .close-button | —（未声明） | 44rpx | 400 | 60rpx |
| miniprogram/pages/asset-detail/index.wxss | .field-label | —（未声明） | 24rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .form-input | —（未声明） | 30rpx | —（未声明） | 44rpx |
| miniprogram/pages/asset-detail/index.wxss | .date-input | —（未声明） | 30rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .suffix | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/asset-detail/index.wxss | .hint | —（未声明） | 24rpx | —（未声明） | 1.5 |
| miniprogram/pages/asset-detail/index.wxss | .cancel-button,.save-button | —（未声明） | 28rpx | —（未声明） | 88rpx |
| miniprogram/pages/asset-detail/index.wxss | .sheet-cancel | —（未声明） | 28rpx | —（未声明） | 80rpx |
| miniprogram/pages/asset-detail/index.wxss | .transaction-strip .count | —（未声明） | 32rpx | —（未声明） | —（未声明） |
| miniprogram/pages/cleared-assets/index.wxss | .cleared-notice | —（未声明） | 28rpx | —（未声明） | 1.4 |
| miniprogram/pages/cleared-assets/index.wxss | .empty-title | —（未声明） | 38rpx | 400 | 1.4 |
| miniprogram/pages/cleared-assets/index.wxss | .empty-subtitle | —（未声明） | 30rpx | —（未声明） | 1.5 |
| miniprogram/pages/cleared-assets/index.wxss | .message | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/cleared-assets/index.wxss | .error | —（未声明） | 26rpx | —（未声明） | 1.5 |
| miniprogram/pages/cleared-assets/index.wxss | .preview-note | —（未声明） | 24rpx | —（未声明） | 1.5 |
| miniprogram/pages/home/index.wxss | .overview-title | —（未声明） | 36rpx | 500 | 48rpx |
| miniprogram/pages/home/index.wxss | .overview-label | —（未声明） | 30rpx | 400 | 40rpx |
| miniprogram/pages/home/index.wxss | .overview-number | —（未声明） | 44rpx | 500 | 52rpx |
| miniprogram/pages/home/index.wxss | .overview-metric | —（未声明） | —（未声明） | —（未声明） | normal |
| miniprogram/pages/home/index.wxss | .asset-fab | —（未声明） | 32rpx | 500 | normal |
| miniprogram/pages/home/index.wxss | .preview-count-label | —（未声明） | 26rpx | —（未声明） | —（未声明） |
| miniprogram/pages/home/index.wxss | .preview-count | —（未声明） | 30rpx | —（未声明） | —（未声明） |
| miniprogram/pages/sell-history/index.wxss | .summary-title | —（未声明） | 36rpx | 400 | 1.4 |
| miniprogram/pages/sell-history/index.wxss | .summary-subtitle | —（未声明） | 28rpx | —（未声明） | 1.4 |
| miniprogram/pages/sell-history/index.wxss | .year | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/sell-history/index.wxss | .day | —（未声明） | 30rpx | —（未声明） | —（未声明） |
| miniprogram/pages/sell-history/index.wxss | .metric-label | —（未声明） | 28rpx | —（未声明） | 1.3 |
| miniprogram/pages/sell-history/index.wxss | .metric-value | —（未声明） | 30rpx | —（未声明） | 1.3 |
| miniprogram/pages/sell-history/index.wxss | .empty-title | —（未声明） | 40rpx | —（未声明） | 1.4 |
| miniprogram/pages/sell-history/index.wxss | .empty-subtitle | —（未声明） | 28rpx | —（未声明） | 1.5 |
| miniprogram/pages/sell-history/index.wxss | .message | —（未声明） | 28rpx | —（未声明） | —（未声明） |
| miniprogram/pages/sell-history/index.wxss | .error | —（未声明） | 26rpx | —（未声明） | 1.5 |
| miniprogram/pages/verify/index.wxss | .container | —（未声明） | —（未声明） | —（未声明） | 1.8 |
| miniprogram/pages/verify/index.wxss | .title | —（未声明） | 36rpx | bold | —（未声明） |

## Consolidation结果

新增Display/Navigation/Section/Card/Body/Primary Value/Label/Caption/Button/Chip及基准例外alias，原旧tokens值全保持。82条规则四项解析值与频次逐条比较一致，未缩字号或换信息架构。系统fallback与4处已有tabular-nums不变，无字体资源/下载；设备字体数字专项效果仍待用户观察。

字体/动效/加载状态的实施和443测试结果见ux-polish-report.md；本文件不宣称真机Typography PASS。
