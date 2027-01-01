# UX Polish Addendum — OPT-017 / OPT-018 / OPT-019

2026-10-04。用户明确批准分析与实施。沿用 Batch01批准差异、统一 app-icon、原生 input/picker/ActionSheet/Modal。Computer Use：NONE；Phase2D：NOT STARTED。

**UX POLISH CODE COMPLETE**  
**WAITING FOR USER MOTION REVIEW**

## OPT-017 Typography System Consolidation

先扫描13个WXSS、82条字体规则，完整记录font-family/font-size/font-weight/line-height。修改前原始值与解析值见 ux-polish-typography-before.json；修改后见 ux-polish-typography-after.json；逐selector清单见 [Typography Inventory](G:/Project/stock_wechat/docs/typography-inventory.md)。原始清单未覆盖。

结果：12种字号、6种显式字重、22种行高表达不是一个可以机械压缩的序列。近似值主要对应不同的已批准语义。没有证据支持把清仓20、Home24、交易28标签统一为同一字号，也不能把Home名称34、section36、Navigation38压为32。此轮收敛的是语义来源和重复硬编码，**全部82条规则解析后的四项值和频次与修改前一致**；未全局重设计字号/尺寸。

| 语义 | 本轮默认 / 基准例外 |
|---|---|
| Display | 44rpx；Detail参数48rpx例外。 |
| Navigation Title | 38rpx，沿用已批准值，建议34–36区间不是强制覆盖基准。 |
| Section Title | 36rpx；业务表单title32rpx、Drawer组标题28rpx单独alias。 |
| Card Title | 32rpx；Home卡名34rpx独立alias。 |
| Body | 28rpx。 |
| Primary Value | 30rpx；Home28rpx、Cleared26rpx单独alias，不改价格精度。 |
| Label | 24rpx；preview26、交易28、Cleared20、overview30保留对应语义。 |
| Caption | 24rpx；错误26rpx单独alias。 |
| Button | 28rpx；Add主保存36、FAB32单独alias。 |
| Chip | 24rpx，原持仓/关注chip保持。 |

统一`--type-*`字号/字重/行高/系统字体语义tokens。原`--font-*`、colors、spacing、radius、height、gradient值保持，兼容旧规范。固定button line-height仍是对应height的alias，不能误当普通段落行距调整。

字体继续使用现有 `-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif`，通过`--type-family-system`集中管理。没有引入字体文件、网络字体、iOS-only强制字体或第二字体体系；没有盲目补全建议stack改变已批准glyph/换行。此轮只移动已有声明到tokens，避免引入未经平台确认的新字体特性。[腾讯官方WXSS文档](https://intl.cloud.tencent.com/zh/document/product/1219/60346)说明公共/页面样式与引用方式；本项目现有WXSS/变量路径与3.17.3配置继续沿用。静态可解析不等于本轮已在每种手机验证字体呈现。

原4处`font-variant-numeric:tabular-nums`原样保留，没有扩大使用。项目未提供各字体/设备的数字等宽专项实测，本轮不宣称全部平台支持。未识别该属性时由系统字体正常回退；若用户观察不稳定，再基于具体设备处理，而不添加字体资源。

## OPT-018 Drawer Motion

Drawer保持mounted，open只控制`is-open` class和aria-hidden。位移`translate3d(-100%,0,0)`→`translate3d(0,0,0)`，220ms、cubic-bezier(.2,0,0,1)；mask opacity0→1，200ms ease，原mask颜色/透明度保留。

关闭时pointer-events立即none，Drawer/mask继续播放退出；CSS visibility通过0s离散切换在220ms后隐藏，打开时visibility立即visible。未销毁节点、没有JS固定卸载timeout，未把transitionend作为必须到达的状态源。open prop始终是视觉状态来源，反向切换由CSS从当前位置过渡；原生transition支持参见[腾讯官方渲染层文档](https://intl.cloud.tencent.com/zh/document/product/1219/61744)。是否顺滑仍需微信真机观察。

只动画transform/opacity；visibility不做插值。不动画width/left/margin，没有bounce/spring/overshoot/blur/scale/rotate。原84.5%宽、品牌/gradients/menu/scroll-view/滚动安全区保持。

组件WeakSet只防关闭或menu动作的重复请求，open prop更新清除标记；Home重复open/close不重复setData。mask关闭、menu关闭/导航、开发区隔离和正常滚动保持。没有逐帧setData、业务写入或动效触发Storage。

UI-icon policy仅显式允许该文件两个准确的Drawer transform声明；其它文件/selector的同样位移仍被拒绝，不放开全局图标offset规则。

## OPT-019 Loading Flash Elimination

共享ui-adapter/loading-presentation.ts，`FAST_LOAD_THRESHOLD_MS=150`。只管理UI状态/定时器，不延迟Repository读取，不改变存储/事务执行顺序。

`ready=false,loading=false`区分未初始化；首读立即开始。0–150ms显示nav/page背景和稳定shell，内容/empty受ready保护，不把初始空VM当真空库。首读仍未完成到150ms才显示原“正在读取/加载”状态；读完一次setData同时更新VM/ready、关闭loader；没有强制Skeleton或最少1秒停留。

已有成功数据的onShow/下拉/返回reload不启动Loading定时器，保持旧VM，成功直接替换；刷新失败保留最后有效数据并显示错误/Retry，避免把读取失败转换为空列表。初次失败ready保持false，只显示错误。request序号拒绝过期结果，unload清除timer并拒绝后续UI读取/回调。

当前Repository和页面read仍同步。普通快速本地读取在计时器执行前完成，Loading从不显示；**同步JS长时间阻塞时，timer也无法执行，本轮没有把Storage改成异步或承诺它能在阻塞中绘制Skeleton**。slow-loading测试验证共享presentation对待完成读取的阈值、过期结果与收尾契约；不代表真实Storage性能基准或真机闪屏已经消失。

| 页面 | 审计与修改 |
|---|---|
| Home | 初始seed空VM由ready隔离；不再reload先set loading=true；保留filter会话、现有内容/错误Retry和FAB。 |
| Add Asset | 没有页面Storage加载或content loader，不增加Loading/Skeleton；原saving/duplicatePending防重、native input/Save保持。 |
| Asset Detail | 初次enter/read沿用原分支，统一presentation；onShow纯读取不切Loading，操作busy不变，正常进入重算与同名入口零写入规则保持。 |
| Sell History | 内容ready保护，初始false；onShow/rollback后读取不切Loading，回调epoch/native ActionSheet/Modal保持。 |
| Cleared Assets | ready保护空态和cards；清仓定义/Info Banner、preview隔离与权威query不变。 |
| Verify（仅开发） | 初始summary0/数量由ready保护，读完再显示；开发路由隔离保留，CSV和样本操作busy不变。 |

无Loading中间路由、跨页面自绘transition或整页saving overlay，依旧native navigateTo/navigateBack。未加新业务功能。

## Automation / Safety

之前413项（原358+Batch01的55）全部重新通过，新增UX30项：**443 PASS / 0 FAIL**。TypeScript strict：PASS。

| 命令 | 结果 |
|---|---|
| npm run typecheck | PASS |
| npm test | 120 / 120 |
| npm run test:acceptance | 18 / 18 |
| npm run test:ui | 47 / 47 |
| npm run test:csv-import | 18 / 18 |
| npm run test:phase2b | 72 / 72 |
| npm run test:phase2c | 67 / 67 |
| npm run test:ui-system | 16 / 16 |
| npm run test:ui-optimization | 55 / 55 |
| npm run test:ux-polish | 30 / 30 |

输出为docs/ux-polish-*.log，新增测试结构化结果ux-polish-test-results.json。覆盖十项要求：fast<150不显示、slow阈值、首次不闪空态、已有数据持续、错误/retry、Drawer open/close/mask、重复tap、动效/loading零业务写入；另测卸载、过期回调、六页状态、Typography逐规则一致、WXML/resources和图标policy。

旧style文件hash断言改为逐selector解析字体/旧token值一致；History WXML只允许新增ready guard，去掉该guard后仍匹配原hash。原业务/数据/图像摘要断言不放宽，测试数量不下降。

修改前ux-polish-baseline.json：Flutter7175文件、278个保护文件。安全审计ux-polish-safety-audit.json：Flutter/14 frozen core/所有services+view-model/Domain/Repository/Storage/CSV/formatters/operation-form/navigation-layout/原图标及真机证据均**0修改**。

UI只改Typography aliases、Drawer class/请求防重、页面presentation/lifecycle/readiness；没有merge、CSV Export、Cloud、Server或Phase2D。此前Batch01的filter、duplicate guard和HOLD/REJECT决定保留。

## Required User Evidence

Typography：请提供Home、Drawer、Add Asset、Asset Detail、Sell History、Cleared Assets六页当前截图，包含长资产名/数字/标签/按钮。可复用Batch01尚待提供的八图，再补Sell History；开发Verify可选补图。新清单见docs/visual/wechat-actual/ux-polish-01/README.md。

Drawer：真机开/关3次，反馈 **SMOOTH / ISSUES**。若ISSUES再提供短录屏，标明设备/微信版本、mask/菜单/快速反向开关哪一步不正常。

Loading：连续执行 **Home → Detail → History → 返回 → Home → Add**，观察首进/返回/下拉，反馈 **FLASH：YES / NO**。如YES再提供短录屏和发生路径。无需预先提交长录屏。

本轮未采集GUI或新真机截图，字体跨平台效果、Drawer顺滑和Loading无闪屏均 **PENDING USER REVIEW**，不自行宣称Drawer Animation PASS或Flash Eliminated PASS。

## Final Status

**UX POLISH CODE COMPLETE**  
**WAITING FOR USER MOTION REVIEW**
