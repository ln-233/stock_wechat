# Phase 2A-R：UI Visual Restoration

代码调整与自动化验证完成，状态 **READY FOR MANUAL VISUAL REVIEW**。新版本微信截图尚未由用户提供，视觉验收仍为 PENDING；没有宣称 1:1 PASS。本轮停止，不进入 Phase 2B。

附件 2（Flutter 首页）是唯一视觉基准；附件 1 仅用于识别原小程序偏差。添加页未提供截图，按 Flutter add_stock.dart 原源码恢复。

## 修改范围与实现

首页恢复：

- 一个顶部标题，左侧 hamburger、右侧刷新图标；删除正文大型标题、说明和白色刷新/更多按钮。使用原生 Custom Component 的 custom 导航，按状态栏/胶囊实测尺寸留白，API 缺失/异常时保守回退。窄屏右侧图标会因胶囊移位，须人工复核。
- 蓝紫线性渐变总览，白色标题、四个矢量图标、四列标签与较大数字、三条透明竖分隔、右上 12% 白色装饰圆。完全空库仍显示独立空态。
- 白色大圆角外卡 + 浅蓝白底/细边框的数据子卡，原字段顺序不变；名称、绿色状态胶囊与独立三点菜单同行。收割价红色，播种价绿色；删除“查看”及内部横线。
- 蓝紫右下悬浮添加按钮，独立阴影、安全区与右侧留白。列表底部留出滚动空间，不做整宽按钮。
- 常态首页删除总持仓数量、总成本、已实现收益。原 ViewModel 与迁移服务的汇总仍保留，验证页继续提供业务对照；不改变计算、存储值或业务测试。

添加页恢复：

- 顶部“添加资产”及原生返回事件，无重复正文标题。
- 白色输入卡、88dp 比例的浅蓝圆形趋势图标、标题“添加股票 / ETF / 基金”、两行说明、名称标签、搜索图标与原生 input。
- 页面底部蓝色“保存”，与输入卡之间采用 Flex Spacer；删除原新增参数说明和额外正文取消按钮，返回由顶部按钮完成。
- 名称校验、同名规则、保存、防重复与导航失败重试仍沿用原方法。没有新增参数编辑或交易表单。

Drawer：

- 恢复渐变欢迎头、数据管理、应用分组与卡片列表，用原生 scroll-view 滚动。
- “导入数据库”仍接既有 CSV/验证页；“导出 CSV”保留此前的未迁移提示，没有开发导出业务。
- 更新/设置/关于仅恢复原显示入口，原 Flutter 这些行也未接操作；不添加对应业务。
- 开发验收分组保留“导入已验证数据”和验收页。迁移显示原名称与四表数量，仍必须确认才写正式区；没有自动导入或清空。

## 原生技术与性能

只使用 view/text/button/input/scroll-view/image、wx:if/for、浅层 Custom Component 与 WXSS。组件为 AssetCard、共享导航和共享 Drawer；没有 Canvas、WebView、Flutter Runtime 或第三方 UI Framework。

SVG 文件仅是小型菜单/趋势/星标等图标，不承担卡片、文字或页面布局。卡片与总览通过 Flex/Gradient/Border/Shadow 组成。固定/绝对定位仅用于导航、浮动按钮、侧栏/弹层与装饰图形，列表和表单没有用坐标逐项摆放。

导航只在初次挂载及窗口尺寸变化时更新 5 个布局数值；Drawer 初次挂载只更新状态栏高度。未增加滚动高频 setData，没有把 AppState 传给渲染层。

## Design Token 与源码依据

统一文件：miniprogram/styles/tokens.wxss，供页面及组件继承。

| Token | Flutter 来源 | 本次微信值/换算 |
| --- | --- | --- |
| 背景/正文/辅助/边框 | main.dart AppColors | #F6F7FB / #172033 / #7B8499 / #E9ECF3 |
| 主色与渐变 | #4F63F6，#4054E8 → #6A7BFF | 按附件 2 平面主色取样调为 #4A64FF；渐变 #3B56F2 → #667CFF |
| 红/绿/状态背景 | danger/success/softGreen | #FF4D67 / #12A66A / #EFFAF4 |
| 数据子卡 | 源码 #FAFBFE；截图偏蓝 | #FAFBFF |
| 外卡/总览/子卡圆角 | 18 / 20 / 14 logical px | 36 / 40 / 28 rpx |
| 左右留白/卡间距 | 16 / 12 logical px | 32 / 24 rpx，按截图内容宽度校对 |
| 添加页留白/图标 | 20 / 88 logical px | 40 / 176 rpx |
| 阴影 | 黑 4%，blur 16，offset 8 | rgba(0,0,0,.04)，32rpx，16rpx |
| 装饰透明度 | GlowCircle white 12% | rgba(255,255,255,.12) |
| 字体层级 | 源码与截图的标题/标签/数字 | 导航38、总览标题36、资产名34、字段24/28、统计26/44 rpx |

rpx 是响应式比例，不采用 1 Flutter px = 1 rpx。颜色和字重存在截图优先调校，最终仍需同设备截图比较，尤其系统字体、圆角视觉和卡片高度。

依据：main.dart 的 AppColors、StockAssetCard、PortfolioOverview、OverviewMetric、StatusChip、GlowCircle；add_stock.dart 的 AppBar、AddAssetCard 和底部 FilledButton。原目录只读。

自定义原生导航模式参考微信官方组件说明：https://wechat-miniprogram.github.io/weui/docs/navigation.html 。未安装或引入 WeUI 依赖。

## UI 对照表

本表描述已实现的结构与样式；状态不代表像素验收。修正后的微信截图尚未提供，因此视觉状态均待人工复核。

| 项目 | Flutter | 微信 | 状态 |
|---|---|---|---|
| 顶部导航 | 汉堡 / 单标题 / 刷新 | 原生自定义导航，胶囊避让 | NEEDS MANUAL REVIEW |
| 页面背景 | 极浅蓝灰 | #F6F7FB | NEEDS MANUAL REVIEW |
| 资产总览渐变 | 蓝→蓝紫、大圆角 | 同方向渐变、白字、透明装饰圆 | NEEDS MANUAL REVIEW |
| 总览图标 | 层叠 / 趋势 / 星标 / 归档 | 四个轻量 SVG 图标 | NEEDS MANUAL REVIEW |
| 四列数据 | 数量 / 持仓 / 关注 / 清仓 | 原顺序、四列、三条竖分隔 | NEEDS MANUAL REVIEW |
| 资产外卡 | 白色圆角、轻阴影 | 白色 36rpx 圆角、4% 阴影 | NEEDS MANUAL REVIEW |
| 内部数据卡 | 浅蓝白底、边框 | 独立 28rpx 圆角数据面板 | NEEDS MANUAL REVIEW |
| 资产名称 | 同行左侧、省略 | 34rpx、单行省略 | NEEDS MANUAL REVIEW |
| 状态标签 | 浅绿背景、绿字胶囊 | #EFFAF4 / #12A66A、pill | NEEDS MANUAL REVIEW |
| 三点菜单 | 同行最右 | 独立 catchtap、44px 比例触控区 | NEEDS MANUAL REVIEW |
| 收割价颜色 | 红/粉红 | #FF4D67 | NEEDS MANUAL REVIEW |
| 播种价颜色 | 绿色 | #12A66A | NEEDS MANUAL REVIEW |
| 添加资产按钮 | 右下蓝紫悬浮、加号、阴影 | 固定右下、非整宽、安全区间距 | NEEDS MANUAL REVIEW |
| 左右间距 | 首页16px、添加20px比例 | 首页32rpx、添加40rpx | NEEDS MANUAL REVIEW |
| 纵向间距 | 卡间12px比例 | 卡间24rpx，双层卡内部间距恢复 | NEEDS MANUAL REVIEW |

## 自动化与安全

- npm run typecheck：TypeScript strict PASS。
- npm test：120 / 120 PASS，0 FAIL。
- npm run test:acceptance：18 / 18 PASS，0 FAIL。
- npm run test:ui：原 41 / 41 PASS；新增导航/Drawer 6 / 6 PASS，共 47 / 47，0 FAIL。
- 原 41 个 UI 测试文件没有修改，业务覆盖没有降低。
- 静态 WXML、路由、组件、SVG、WXSS import、Design Token 引用检查 PASS；实际微信编译与新截图仍待用户验证。
- Flutter 原项目 7176 个文件内容、数量和 Git 状态一致：本轮修改/新增/删除 0。
- 冻结核心 14 文件修改 0；额外保护的 models/domain/repository/storage/services/utils 共19文件修改0。
- AppState schema、CSV parser、AssetService、快照、dr/archived/清仓语义、原 Number 数据不变。

证据：phase2ar-safety-audit.json、phase2ar-ui-test-results.json、phase2a-test-results.json、test-results.json、phase15-test-results.json、phase2a-resource-check.json。

## 仍存在的平台差异

微信系统胶囊、状态栏与底部安全区无法与 Flutter Android 系统栏完全相同。右侧刷新需留出胶囊空间，窄屏标题位置可能轻微避让。系统字体/抗锯齿、SVG 与 Material 图标字形、阴影显示也需实际设备比较。原生弹窗/ActionSheet、input 和滚动能力继续使用微信机制。

## 用户需要重新截图

1. 普通编译 pages/home/index，用已有正式区真实数据截图；不要清缓存/Storage或再次导入覆盖已有数据。
2. 首页整页：检查顶部单标题、四图标渐变卡、两只资产的双层子卡、红绿价格及右下悬浮按钮。常态首页不得出现三项验收汇总、“查看”或正文白色刷新/更多按钮。
3. 添加页：圆形趋势图标、标题/说明、搜索名称输入、底部“保存”；同时截取键盘弹出后的布局。
4. 展开汉堡 Drawer：检查左侧布局、滚动、遮罩关闭及既有验收入口；迁移须先预览、可取消，确认前不写入。
5. 验证菜单点按不触发详情、刷新/下拉、添加返回刷新、改名/删除临时资产；检查 iPhone 胶囊、底部安全区和窄屏导航位置。

真正关闭重开 Storage 的证据仍沿用此前 PENDING MANUAL CONFIRMATION，本次视觉恢复没有伪造结果。完成截图人工对比后再决定是否需要下一轮像素调整；本轮不进入 Phase 2B。

## 修改文件

完整逐文件清单见 phase2ar-safety-audit.json，包括：

- 修改：首页 TS（仅侧栏 UI 事件）、首页 WXML/WXSS/JSON；添加页 WXML/WXSS/JSON；AssetCard WXML/WXSS；app.wxss/app.json（背景）；package.json（测试串联）；静态资源检查工具。
- 新增：styles/tokens.wxss；ui-adapter/navigation-layout.ts；flutter-nav/ 与 flutter-drawer/ 标准组件；assets/icons/ 的17个小型SVG；tests/phase2ar.cjs；只读审计工具及本阶段文档/报告。
- 更新 README 和此前 Phase2A 报告的最新视觉状态说明，保留历史检查记录。
