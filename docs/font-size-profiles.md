# Font Size Profiles

2026-10-04 · 所有数值单位 rpx。唯一运行时来源：miniprogram/ui-adapter/font-profiles.ts。此表由该源生成，不由页面复制或维护另一套值。

## 五档字号

| Semantic | Token | 小 | 较小 | 标准 | 较大 | 大 |
|---|---|---:|---:|---:|---:|---:|
| Display / Drawer & Overview | `--type-display` | 40 | 42 | 44 | 48 | 50 |
| Display Large / 参数 | `--type-display-large` | 44 | 46 | 48 | 52 | 56 |
| Navigation | `--type-navigation-title` | 34 | 36 | 38 | 40 | 42 |
| Section | `--type-section-title` | 32 | 34 | 36 | 39 | 42 |
| Card Title / Drawer & 盈亏 | `--type-card-title` | 29 | 30 | 32 | 34 | 36 |
| Home Card Title | `--type-home-card-title` | 31 | 32 | 34 | 37 | 40 |
| Body | `--type-body` | 25 | 27 | 28 | 30 | 32 |
| Primary Value / 交易输入 | `--type-primary-value` | 27 | 29 | 30 | 32 | 34 |
| Home Value | `--type-home-value` | 25 | 27 | 28 | 30 | 32 |
| Label | `--type-label` | 22 | 23 | 24 | 26 | 28 |
| Caption | `--type-caption` | 22 | 23 | 24 | 26 | 28 |
| Error | `--type-error` | 24 | 25 | 26 | 28 | 30 |
| Secondary Label | `--type-label-secondary` | 24 | 25 | 26 | 28 | 30 |
| Form Title | `--type-form-title` | 29 | 30 | 32 | 34 | 36 |
| Button | `--type-button` | 26 | 27 | 28 | 30 | 32 |
| Primary Button | `--type-primary-button` | 33 | 34 | 36 | 38 | 40 |
| FAB Button | `--type-fab-button` | 29 | 30 | 32 | 34 | 36 |
| Chip | `--type-chip` | 22 | 23 | 24 | 25 | 26 |
| Empty Title | `--type-empty-title` | 36 | 38 | 40 | 43 | 46 |
| Name Input | `--type-input-name` | 34 | 36 | 38 | 40 | 42 |
| Record Label | `--type-record-label` | 25 | 27 | 28 | 30 | 32 |
| Legacy Cleared Label | `--type-cleared-label` | 18 | 19 | 20 | 21 | 22 |
| Legacy Cleared Value | `--type-cleared-value` | 24 | 25 | 26 | 28 | 30 |
| Overview Label | `--type-overview-label` | 27 | 29 | 30 | 31 | 32 |
| Drawer Group | `--type-menu-section` | 25 | 27 | 28 | 30 | 32 |

## 对应像素行高

| Token | 小 | 较小 | 标准 | 较大 | 大 |
|---|---:|---:|---:|---:|---:|
| `--type-line-chip` | 30 | 31 | 32 | 33 | 34 |
| `--type-line-home-label` | 32 | 33 | 34 | 37 | 40 |
| `--type-line-home-value` | 39 | 41 | 42 | 45 | 48 |
| `--type-line-label` | 37 | 39 | 40 | 43 | 46 |
| `--type-line-input` | 44 | 44 | 44 | 47 | 50 |
| `--type-line-overview-title` | 44 | 46 | 48 | 52 | 56 |
| `--type-line-nav-content` | 52 | 52 | 52 | 55 | 58 |

## 基准与约束

标准档25个字号/7个px行高逐token校对原 tokens.wxss 的解析值。生产标准档 style 为空，保持原alias、computed font、换行与布局；Preview 用显式完整profile遮蔽父级 saved 字体。权重、系统字体家族、比例行高1/1.2/1.25/1.3/1.4/1.5/1.55/1.6/1.8、按钮/图标行高和normal保持原值，不另外缩放。

90% / 95% / 100% / 108% / 116% 是设计参考；实现只查离散表，无任意运行时乘法、transform scale 或 zoom。正文、标签、卡名、参数大值明显变化；不同受限语义分别审核：

- Navigation 和 Name Input：大档上限42，给导航行高/胶囊避让与输入留余量，长标题继续原ellipsis。
- Overview Label：大档上限32（参考倍率会达到34.8），四字标签保留四列宽度余量。
- Chip：大档上限26，行高34；不改变图标、pill padding。
- Card/Form title、FAB：大档上限36；Primary Button上限40，普通Button上限32，保留原80/88/96/104/112rpx等点击范围。
- input行高最小44、nav-content行高最小52：小档不缩输入原minimum，大档只增加文字高度至50/58，padding、安全区和触摸minimum保持。
- 非标准档持仓数值允许换行，避免增大字号后继续ellipsis隐藏数字；标准档不变。清仓2×2/交易值保留原可换行规则。

Legacy Cleared token仅为既有语义全集提供兼容profile；当前清仓卡实际使用home-card-title/label/home-value/card-title/caption，不能因此恢复旧清仓字号或布局。

当前状态：FONT SIZE SETTINGS CODE COMPLETE / WAITING FOR USER SCREENSHOT REVIEW。表与静态契约不能保证所有设备上的字体栅格化/Slider对齐；真机Level1/3/5与长资产名、长数字待用户截图。
