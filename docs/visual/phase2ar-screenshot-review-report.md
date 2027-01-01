# Phase 2A-R Screenshot Visual Review

2026-10-01。Visual Mode：**SCREENSHOT COMPARISON**。Current WeChat Round：**round-01**。状态：**WAITING FOR ROUND-02 SCREENSHOTS**。本轮没有使用 Computer Use，没有观察修改后的微信渲染；未宣称实际微信编译或真机 PASS。没有进入 Phase 2B。

## 图片与判断依据

Flutter Baseline：**6 / 6 FOUND**，全部为稳定版 GROUND TRUTH。首页/Drawer/添加三图与对应微信图实际阅读对照；未来详情、历史、清仓只沿用既有视觉规格，未开发页面。

微信 Round-01 三图实际位于 `docs/wechat-actual/round-01/`，与请求中的 `docs/visual/wechat-actual/round-01/` 有一层目录差异。本轮直接读取已存在的原文件，没有移动、覆盖或修改图片。键盘图不存在。

| Flutter | 当前微信 |
|---|---|
| [01 Home](flutter-baseline/01_flutter_home.jpg) | [01 Home](../wechat-actual/round-01/01_wechat_home.png) |
| [05 Drawer](flutter-baseline/05_flutter_drawer.jpg) | [05 Drawer](../wechat-actual/round-01/05_wechat_drawer.png) |
| [06 Add Asset](flutter-baseline/06_flutter_add_asset.jpg) | [06 Add Asset](../wechat-actual/round-01/06_wechat_add_asset.png) |

优先 Flutter 最终截图，其次只读源码。图像采样确认：主色 Flutter #4F63F6、微信 #4A64FF；Drawer Flutter #F5F5FD、微信白色。普通页 #F6F7FB、子卡 #FAFBFF、输入底 #F8F9FD 都已接近，保持。截图归一化按手机内容宽度，排除外框；不同系统栏和长宽比不能通过生硬拉伸判断。

完整20项改前差异与量测见 [phase2ar-screenshot-differences.md](phase2ar-screenshot-differences.md)。该清单先于 UI 代码修改建立。

## 本轮发现差异

HIGH：

1. Drawer 宽约80%，基准约84.5%；白底与浅蓝紫基准明显不同，外侧缺右上/右下圆角。
2. 遮罩偏浅，欢迎区缺第二装饰图形与星光趋势图标，字体层级偏粗、菜单偏紧。

MEDIUM：

1. 总览第四列图标/标签/数字高于其余三列，Label略小；资产卡 Header 至子卡略紧。
2. 添加输入文字墨迹高度约13px，基准按内容宽归一化约16.8px；说明、Label、保存文字略小且部分过粗。
3. 返回是窄 chevron，基准是完整左箭头；主色/FAB文字存在可见差异。

LOW / 保持：

1. 普通页面背景、左右边距、双层卡结构、卡片字号、绿色状态Chip、红绿价格、阴影已接近。
2. 微信胶囊、iPhone指示条、字体抗锯齿与系统栏属于平台差异；保留现有安全区公式。

## 修改内容

1. Drawer：84.5%宽、浅蓝紫 Token、右侧圆角；遮罩由38%改为54%与基准采样接近；欢迎卡高度/字重/字号、菜单字号/行距/圆角/图标和关于区域留白局部调整；第二透明装饰与独立小SVG星光趋势图标恢复。
2. 首页：四列统一164rpx最小高度并Flex居中，Label 26→30rpx；卡 Header 最小高88→102rpx，子卡纵向padding24→28rpx。卡片字号、字段顺序、数值、状态、红绿价格、卡间距不变。
3. 添加：标题字重降低，文字层级集中Token；输入字号30→38rpx、搜索图标44→52rpx、原生input行高44→52rpx；输入卡局部留白/趋势圆大小微调；保存字体显式36rpx、按钮高100→104rpx。保持native input、返回/校验/保存逻辑与安全区。
4. 共用：主色#4F63F6、渐变#4054E8→#6A7BFF；相关SVG图标统一主色；导航图标46→52rpx、返回换完整箭头；FAB字28→32rpx。导航标题与胶囊布局算法不变。
5. Token新增card/drawer/mask/glow、FAB/Drawer/menu圆角、菜单/helper/input/button等字体语义，相关组件复用，避免再各写近似值。

本轮只有WXML/WXSS/小型SVG与文档/只读审计工具改动，没有TS业务或页面事件改动。没有新依赖、Canvas/WebView/runtime、整页图片、逐项绝对定位、增加组件层级或setData频率。Drawer继续标准view+scroll-view；静态截图无法证明滚动、滑出动画和遮罩点击行为，因此留到下一轮人工操作确认，不以截图冒充交互测试。

## 视觉状态

以下为 **Round-01 修改前**状态，MATCH表示截图比例及观感接近，不表示逐像素一致。凡本轮调整过的项目，代码阶段状态统一 **CLOSE — NEEDS NEXT SCREENSHOT REVIEW**，尚无修改后的渲染证据；不能提升为最终MATCH。

| 项目 | Round-01 状态 | 修改内容 | 下一轮需要确认 |
|---|---|---|---|
| 顶部导航 | NEEDS ADJUSTMENT | 图标尺寸；保留居中/胶囊算法 | 汉堡/刷新与胶囊不冲突、垂直对齐 |
| 页面背景 | MATCH | 未改普通页背景 | 与卡片对比仍正常 |
| 总览卡 | NEEDS ADJUSTMENT | 渐变端点与Label | 渐变、标题/装饰、整体高度 |
| 四列统计 | NEEDS ADJUSTMENT | 统一列高、Flex居中 | 四图标/Label/数字同高且不挤压 |
| 资产外卡 | NEEDS ADJUSTMENT | Header略增高 | 卡片整体高和Header至子卡距离 |
| 数据子卡 | NEEDS ADJUSTMENT | 上下留白略增 | 三列/两列、底部留白无截断 |
| 状态Chip | MATCH | 未改 | 同行位置、绿色pill |
| 收割价 | MATCH | 未改 | 继续粉红、数值不变 |
| 播种价 | MATCH | 未改 | 继续绿色、数值不变 |
| FAB | NEEDS ADJUSTMENT | 主色、文字 | 宽度/文字、右下安全区与列表滚动可达 |
| Drawer | NEEDS ADJUSTMENT | 宽/底色/遮罩/圆角/字形/层级 | 整体、文案换行、滚动到底、遮罩关闭 |
| 添加资产导航 | NEEDS ADJUSTMENT | 完整左箭头、图标尺寸 | 返回对齐、居中与胶囊 |
| 添加资产输入卡 | NEEDS ADJUSTMENT | 文字/原生input/局部留白 | 卡高、placeholder、说明换行、键盘布局 |
| 保存按钮 | NEEDS ADJUSTMENT | 字号/高度/主色 | 文字、底部距离、键盘后可达 |

微信胶囊、状态栏、Home Indicator、系统字体细微差异：**ACCEPTABLE PLATFORM DIFFERENCE**。没有键盘图，键盘/页面滚动未判定；Round-02请补充，不能据本轮静态截图得出键盘布局通过。

## 自动化与安全

| 检查 | 结果 |
|---|---|
| npm run typecheck | TypeScript strict PASS |
| npm test | 120 / 120 PASS，0 FAIL |
| npm run test:acceptance | 18 / 18 PASS，0 FAIL |
| npm run test:ui | 47 / 47 PASS，0 FAIL |
| npm run test:csv-import | 18 / 18 PASS，0 FAIL |
| WXML / SVG / imports / Token引用 | PASS，4 routes、7 WXML、18 SVG |
| Flutter 原项目 | 修改0 / 新增0 / 删除0，Git状态不变 |
| 冻结核心 | 14文件修改0 |
| 当前导入接线及保护层 | 23文件修改0 |
| 原 Round-01 图、Flutter基准 | hash不变 |

正式CSV导入Bugfix继续保留，未退回验证区接线；回读校验/日志/正式区首页reload不变。Storage真正关闭重开和真机导入仍需实际复测，本轮视觉截图不改变这些状态。

证据：`../phase2ar-screenshot-baseline.json`、`../phase2ar-screenshot-safety-audit.json`、`../test-results.json`、`../phase15-test-results.json`、`../phase2a-test-results.json`、`../phase2ar-ui-test-results.json`、`../csv-import-bugfix-tests.json`、`../phase2a-resource-check.json`。

## 修改文件

- `miniprogram/styles/tokens.wxss`
- `miniprogram/components/flutter-nav/index.wxss`
- `miniprogram/components/asset-card/index.wxss`
- `miniprogram/components/flutter-drawer/index.wxml` / `index.wxss`
- `miniprogram/pages/home/index.wxss`
- `miniprogram/pages/add-asset/index.wxss`
- 图标：`back.svg`、`export.svg`、`import.svg`、`info.svg`、`settings.svg`、`trend-primary.svg`、`update.svg`、`wallet.svg`；新增 `auto-graph-white.svg`
- 新增本报告、差异清单、Round-02截图说明、审计工具/基线/结果。完整清单见审计JSON。

## 下一轮截图

保存到：`G:/Project/stock_wechat/docs/visual/wechat-actual/round-02/`。

必须：`01_wechat_home.png`、`05_wechat_drawer.png`、`06_wechat_add_asset.png`。

可选但建议：`06b_wechat_add_asset_keyboard.png`。

保持同一模拟器机型与缩放，正常编译，保留真实数据，首页/添加页滚动到顶部；Drawer展开截图并人工检查滚动到底/遮罩关闭；键盘图需实际点击输入框。不要覆盖Round-01，不要清Storage或再次导入来制作截图。长屏留白、系统栏、胶囊与键盘按平台行为评估。

**WAITING FOR ROUND-02 SCREENSHOTS。不要进入 Phase 2B。**
