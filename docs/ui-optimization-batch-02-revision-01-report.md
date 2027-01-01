# UI Optimization Batch 02 — Revision 01

2026-10-04。**UI OPTIMIZATION BATCH 02 REVISION 01 CODE COMPLETE**  
**WAITING FOR USER SCREENSHOT REVIEW**

Batch02未关闭。Computer Use：NONE。Phase 2D、CSV Export、Cloud、Server、Duplicate Merge：NOT STARTED。没有执行真机操作/写入用户正式数据，没有生成或覆盖任何批准PNG。

## REQ-01 总览选中态

保持既有渐变、四列、图标、数字、分隔线、装饰、尺寸、间距、字体。统一selected规则：白色半透明背景 .16→.28，加2rpx inset白色描边（透明度 .65），形成颜色与边界双重提示；不加第二排Tab，不使用实心白卡/scale，不改变布局。四状态原class/aria-pressed接线保持，选择仍只读筛选、不导航/不持久化。

## REQ-02 重新开仓

Home CLEARED和独立Cleared共用原cleared-asset-card，保留白卡/浅色2×2面板与整卡history。header右侧新增小型透明primary操作“重新开仓”，compact80rpx触摸高度、label24/500，复用现有app-icon add/sm/primary；native catchtap与hover-stop-propagation将按钮事件/反馈与卡片主体隔离。不恢复查看记录/footer大蓝按钮。

组件只发reopen `{id}`。两页复用UI导航adapter，重新检查现有cleared query（其本身过滤有效ID、dr/archived与持仓），始终按overviewId，不按名称。页面busy/blocked/visualEmpty防护、WeakMap导航防重、失败释放/返回onShow释放、卸载迟到callback忽略。

流程：Cleared → exact ID的Detail `openBuy=1&source=reopen` → 只读加载 → 首次ready一次性消费intent → 原openForm('buy') → 原native日期/输入、validation、saveForm/saving guard → 原context.detail.save/addBuy → 关闭表单/reload并停留Detail显示新持仓。正常Detail进入和fromDuplicate入口行为保持；重新开仓入口特意跳过enter重算，确保取消/返回不写Storage，即便清仓资产存在零残余有效旧Buy。

intent是Page内存字段，不写Storage。取消不重弹，保存不重弹，onShow/下拉不重弹，初读失败修复后只消费一次。inspect沿路传播并由原save guard拒绝提交。进入和提交前都重新检查清仓，状态过期拒绝/提示，不自动再创建Buy；拒绝提示在首次onShow及下拉后仍保留，用户主动打开普通操作时清除，避免实际页面生命周期将提示抹掉。

成功只新增原overviewId的一条Buy。Overview条数、原参数、旧Buy及Sell snapshot保持；不恢复旧Buy、不rollback、不清历史、不更改sell buyPrice。参数缺失沿用既有fallback，不插入参数。现有Domain查询自然推导HOLDING、移出CLEARED、加入CURRENT/HOLDING；没有status/assetStatus/cleared字段、手工dr/archived patch或第二套规则。

## 修改文件

生产：

- miniprogram/components/cleared-asset-card/index.ts / index.wxml / index.wxss / index.json
- miniprogram/pages/home/index.ts / index.wxml / index.wxss
- miniprogram/pages/cleared-assets/index.ts / index.wxml
- miniprogram/pages/asset-detail/index.ts
- miniprogram/ui-adapter/reopen-navigation.ts（唯一新增生产文件）

测试/工程：package.json新增test:batch02-revision01；tests/batch02-revision01.cjs；tests/ui-optimization.cjs两条源断言按新批准决策更新，不删除450个旧用例；tools/ui-optimization-batch-02-revision-01-audit.cjs及其不可覆盖baseline。

规范/报告：AGENTS.md、UI_SPEC.md、ICON_MAP.md、icon-inventory.md、component-inventory.md、typography-inventory.md、本报告、第一版报告最新状态注记、两版截图README。机器测试结果/资源检查/字体现状/安全审计JSON同步实际结果。完整新增/变更清单见本轮safety-audit.json。

## 自动化

原有450个测试全量重新执行通过，新增45个Revision01测试通过：**495 PASS / 0 FAIL**。**TypeScript strict：PASS**。

| 命令 | 本轮结果 |
|---|---|
| npm run typecheck | PASS |
| npm test | 120 PASS |
| npm run test:acceptance | 18 PASS |
| npm run test:ui | 41+6=47 PASS |
| npm run test:csv-import | 18 PASS |
| npm run test:phase2b | 72 PASS |
| npm run test:phase2c | 67 PASS |
| npm run test:ui-system | 16 PASS |
| npm run test:ui-optimization | 62 PASS |
| npm run test:ux-polish | 30 PASS |
| npm run test:batch02-revision01 | 45 PASS |

WXML/组件注册/事件/资源/token检查PASS（6页面、11WXML）。Overview测试撤销新selected声明后与修改前源码hash一致，仅允许编辑行终止符LF/CRLF差异；验证无尺寸变化。catchtap/hover-stop-propagation通过源码接线检查，模拟事件回归保证按钮只发reopen、主体只发history；这些不能替代微信引擎真机点击/渲染验证。

覆盖用户29项要求：四selected状态/一致结构/不scale/无第二Tab；组件精确ID/不触发history/主体history；两处完整事件链/表单/同ID路由；一次性intent/取消零写入；恰好一条新Buy/Overview不新增/Parameter不复制/旧Sell和旧Buy保持/rollback不调用；Detail新持仓/Domain holding/Cleared移出/Current与Holding移入；同名两资产各自独立；导航双击/重入提交/失败重试/回读失败不重复；清仓卡过期与两阶段race拦截；CSV语义既有suite继续通过、Schema/CSV/Frozen源码hash不变。额外覆盖readonly、release、无效ID、读取重试、输入validation和参数缺失fallback。

## 安全审计

Flutter Original：**0 modified / 0 added**（修改前全目录7175文件hash）。Frozen Core：**0 modified**。CSV Core / Storage Schema / Sell / Rollback / Dividend / Parameters / addBuy规则：**0 modified**。所有服务、Domain、Repository、Storage、VM、form adapter、图标资源、批准PNG均未改。

本轮仅UI入口/事件/导航intent新增，交易完全复用原addBuy。Drawer源码/动效、Loading threshold150ms、全局typography/token值未改；其余12个WXSS字体解析值保持。当前84条字体规则，仅清仓header新增label24/500/1.4。

325个修改前保护文件hash不变；额外生产范围检查仅允许上述10个现有文件及唯一新adapter，任何其他miniprogram新增/删除/修改视为失败。本轮safety-audit确认referenceModified=0、referenceAdded=0、frozenModified=0、protectedModified=0、productionScopeViolations=0；未删任何生产文件。不把源码/自动化通过称作真机PASS。

## 等待真机验收

最少5张：01_home_current_selected_v2.png、02_home_cleared_selected_v2.png、03_cleared_reopen_card.png、04_reopen_buy_form.png、05_reopen_success_detail.png。Drawer无变化无需重复截图。具体动作及文字确认见docs/visual/wechat-actual/ui-optimization-batch-02-revision-01/README.md。

用户还需确认Selected CLEAR/STILL TOO WEAK；Reopen Button、Card Body→History、Cancel0Write、Save→Holding Detail分别PASS/ISSUE。尚未标记Selected State PASS或Reopen True Device PASS；完成本轮后停止等待截图，不进入Phase 2D。
