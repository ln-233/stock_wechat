# Flutter Visual Baseline：六页视觉规格

2026-10-01，Phase 2A-R Visual Review Round 2。六张图全部来自 Flutter 稳定版本，均为 GROUND TRUTH；不代表微信当前渲染。本规格依据实际查看图片整理，微信效果必须另行通过开发者工具观察。

## 基准索引与范围

| 图 | 页面 | 本轮范围 |
|---|---|---|
| [01](flutter-baseline/01_flutter_home.jpg) | 我的资产 | 实际渲染校对，当前被 Computer Use 应用授权阻塞 |
| [02](flutter-baseline/02_flutter_cleared_assets.jpg) | 已清仓资产 | 只记录 Phase 2C 规格 |
| [03](flutter-baseline/03_flutter_sell_history.jpg) | 卖出记录 | 只记录 Phase 2C 规格 |
| [04](flutter-baseline/04_flutter_asset_detail.jpg) | 持仓详情 | 只记录 Phase 2B 规格 |
| [05](flutter-baseline/05_flutter_drawer.jpg) | Drawer | 实际渲染校对，当前被授权阻塞 |
| [06](flutter-baseline/06_flutter_add_asset.jpg) | 添加资产 | 实际渲染校对，当前被授权阻塞 |

截图均为 1080 × 2400。下文尺寸是截图比例观察，不能直接作为 Flutter logical px 或 WXSS rpx。优先截图最终观感，其次只读 Flutter 源码，再次现有 Token；不用截图文字中的数据作为业务默认值。

## 共享视觉与 Token

复用 `miniprogram/styles/tokens.wxss`。页面极浅蓝灰，主要文字深色、辅助文字灰色，白卡细边框与柔和阴影，蓝紫主色，绿色播种价、粉红收割价与正收益。普通页面左右留白约宽度的 4.5%，添加页约 5.5%；外卡大圆角、子卡较小圆角。导航只有一个居中标题、左返回或菜单，右侧按页面提供操作。

| 视觉语义 | 当前共享 Token / 后续约束 |
|---|---|
| pageBackground / textPrimary / textSecondary / border | `--color-page` / `--color-text` / `--color-muted` / `--color-border` |
| primary / gradientStart / gradientEnd | `--color-primary` / `--color-primary-dark` / `--color-primary-light` |
| success / danger / softBlue / softGreen / softPink | `--color-success` / `--color-danger` / `--color-soft-blue` / `--color-soft-green` / `--color-soft-red` |
| innerCardBackground | `--color-data-panel`；白色外卡与 Drawer 浅蓝紫背景待实际渲染校准后提取命名 Token |
| pagePadding / cardGap / sectionGap | `--space-page` / `--space-card-gap`；分组间距按各基准，不凭空统一成同一距离 |
| cardRadius / innerCardRadius / chipRadius / buttonRadius | `--radius-card` / `--radius-panel` / `--radius-pill` / `--radius-button` |
| navTitle / cardTitle / label / value | `--font-nav` / `--font-asset-name` / `--font-label` / `--font-value` |
| cardShadow / fabShadow | `--shadow-card` / `--shadow-fab` |

目前未观察微信渲染，不在本轮盲调颜色或新增未使用的 Token。未来新增 pageTitle/sectionTitle/helper/floatingButtonRadius 等语义必须集中维护，不能在新页面重复建立近似色表。截图中的系统状态栏、字体抗锯齿和底部系统条允许平台差异；微信胶囊必须避让。

## 01 首页

导航：左 hamburger、中“我的资产”、右刷新；主体没有第二个标题、刷新或更多。顶部渐变总览约宽 91%、高 18% 页面内容区域，白色“资产总览”，右上透明装饰，四列层叠/趋势/星标/归档图标、标签、数字，三条透明分隔。截图显示 2/2/0/0，但必须读取真实 ViewModel。

资产是白色外卡加浅蓝白数据子卡：名称、绿色胶囊、三点同一行；第一行记录数/持仓数量/平均成本，第二行收割价/播种价。保持红/绿价格和三位格式。不得加入“查看”、总持仓/成本/收益摘要。蓝紫“+ 添加资产”右下悬浮，有阴影，底部和列表预留安全间距。

## 05 Drawer

侧栏占屏宽约 84.5%，右侧灰遮罩，侧栏浅蓝紫底、右侧大圆角。顶部欢迎卡左右留白与菜单卡一致：蓝紫渐变、大圆角，左圆形趋势/闪光图标，右“欢迎使用”“资产持仓管理”，两个透明装饰形状。

“数据管理”分组下导入数据库/导出 CSV；“应用”下检查更新/设置；关于我们有较大上间距。菜单白卡、细边框、大圆角，浅蓝紫图标底、深色主标题、灰色副标题。基准版本文字为 1.12.0，仅用于视觉比较，不作为微信版本号。当前开发验收入口继续保留，但不实现新导出/设置业务。

标准 view + scroll-view；滑出通过 transform/transition，遮罩点按关闭。宽度、欢迎卡高度、菜单间距、纵向滚动和动画须待微信实看后处理。

## 06 添加资产

白色导航左返回、居中“添加资产”，正文极浅蓝灰。主要白卡约宽 89%，顶部留白，大圆角轻阴影；浅蓝紫圆趋势图标，居中“添加股票 / ETF / 基金”，两行灰色说明“输入股票、ETF 或基金名称，”“用于后续记录买入、卖出和分红。”。

输入区左对齐“股票名称”；浅蓝白输入框、细边框、大圆角、左搜索图标，原生 input placeholder“请输入股票名称”。底部蓝色“保存”宽度与主卡一致，高度适中，大圆角；中间自然留白。不要参数输入、额外取消或提示块。

必须实际点击 input，检查系统键盘、滚动、保存可达性和安全区。截图没有键盘，不能从此基准得出微信键盘行为通过。

## 04 Asset Detail：仅 Phase 2B 规格

白色导航：返回、居中资产名称、右空心星标。参数区左右双卡：左浅蓝紫“年化收益”配蓝紫大百分比，右浅绿“下跌台阶”配绿色大百分比。截图 10.0%/2.0% 是该资产数据，不覆盖默认参数或计算规则。

下面整宽白色“交易记录 11 条”入口卡，再下“持仓记录”和右侧灰色条数。记录白卡细边框、阴影、大圆角，左浅蓝紫日期块分年与月日两行；中间两行两列：买入价/剩余数量，播种价/收割价；播种绿、收割红；最右三点。日期示例 2026 / 09.24，仅展示格式，不改变日期语义或顺序。右下蓝紫“+ 添加操作”FAB，需要列表底部滚动留白。

只记录视觉；本轮不建立正式详情页、不接买入/卖出/分红/参数/星标业务，不调用开页重算来测试视觉。

## 03 Sell History：仅 Phase 2C 规格

白色导航：返回、居中资产名称。顶部粉红渐变摘要卡、细粉红边框、大圆角；左“卖出记录”“共 18 条卖出记录”，右粉红圆形趋势图标白色字形。条数读取业务结果，不能固定 18。

交易白卡与详情保持同一外卡和日期块。左两行年份/月日；数据两行两列：买入价/卖出价，数量/收益；右侧三点。正收益带 +、红色、三位小数。负收益颜色需未来结合源码/对应截图确认，不从正值截图臆测。不得根据截图重排 Domain 历史顺序或改变撤回规则。

只记录视觉；本轮不建历史页面、不实现卖出/撤回。

## 02 Cleared Assets：仅 Phase 2C 规格

白色导航：返回、居中“已清仓资产”。正文顶端浅蓝提示条、左蓝色 info 图标、文字“当前无持仓但存在历史卖出记录的股票”。下面大白色空态卡、大圆角细边框，居中浅蓝紫圆形归档图标、“暂无已清仓资产”、两行灰说明“当前无持仓且存在历史卖出记录的股票会”“展示在这里”。下方大面积自然留白。

基准只有空状态，不能据此设计有资产列表，也不能改变清仓判断、dr 或 archived。后续有数据布局以 Flutter 源码与新增实际基准为证。本轮不建正式清仓页。
