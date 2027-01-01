# UI Optimization Batch 02 — Cleared Card Simplification + Drawer Cleanup

最新增量：用户批准 **Revision01 Overview Selected State + Reopen Cleared Asset**，详见 ui-optimization-batch-02-revision-01-report.md。Batch02尚未关闭，仍等待截图；下文记录第一版，新增header重新开仓不恢复底部查看记录CTA，450测试结果为第一版历史，本轮495实际回归。

2026-10-04。**CODE COMPLETE / WAITING FOR USER SCREENSHOT REVIEW**。Computer Use：NONE。Phase 2D / CSV Export / Cloud / Server / duplicate merge：NOT STARTED。

## 修改前问题

共享清仓卡名称32rpx、标签20rpx、值26rpx，四个值视觉层级相同，日期与盈亏同等突出；底部蓝色查看记录按钮及单独footer带来额外高度和视觉重心。Drawer 中独立清仓入口与 Home CLEARED 筛选重复。这里记录源码分析，未把推断当作真机渲染证据。

## 本次实现

保留白色外卡和浅色数据面板，使用现有 card/panel radius、border、shadow、surface 与 spacing token。名称34rpx/500，面板稳定2×2网格、居中对齐：卖出次数、累计卖出数量、累计盈亏、最近卖出日期；label24/400，普通值28/500，盈亏32/600，日期24/400并 muted，行高沿用Home label34/value42 token。盈亏继续正红粉、负绿，包括原有零值规则。长名称按现有卡片省略，长数字允许换行保留完整数值。

删除查看记录按钮、其 history icon、footer、button-icon 与相关样式/空位，以及该组件不再需要的 app-icon 注册。根 view 原生 bindtap 复用 openHistory → history `{id}` → 两页已有回调 → 既有 Sell History 路由。全部主要区域可点击，原生 hover-class opacity .92 提供轻反馈，无新CTA、JS动画或额外setData。真正点击范围/反馈等待用户真机确认。

Drawer 删除 cleared 行、archive 图标位置和 Home drawerAction 的 cleared 分支；组件拒绝已移除/未知 action，且不消耗下一次合法事件。导入数据库、Export原占位、数据管理标题、开发区env/userMode隔离、Drawer CSS动效保持。Home CLEARED 原地筛选、独立清仓路由和 openCleared 方法保留；无其他导航连带变更。

本次只涉及 UI 模板/样式/注册及 UI 事件分发；清仓组件 TS、数据 VM/来源、清仓判定、数字格式、收益颜色规则、卖出/撤回业务均未修改。

## 生产文件

1. `miniprogram/components/cleared-asset-card/index.wxml`
2. `miniprogram/components/cleared-asset-card/index.wxss`
3. `miniprogram/components/cleared-asset-card/index.json`
4. `miniprogram/components/flutter-drawer/index.wxml`
5. `miniprogram/components/flutter-drawer/index.ts`
6. `miniprogram/pages/home/index.ts`

回归维护：tests/ui-optimization.cjs、tests/ux-polish.cjs、tests/phase2c.cjs。旧按钮/Drawer入口断言按用户明确批准的新决策更新，不删除旧用例。仅允许清仓组件 typography 例外，其余12个WXSS逐规则解析值继续锁定。新增7个测试覆盖两处卡片事件链/对应卖出历史读取/inspect传播零写入、撤回后过期卡片拒绝导航和刷新、旧Drawer action不消耗下一合法动作。

规范同步：AGENTS.md、docs/UI_SPEC.md、docs/ICON_MAP.md、docs/icon-inventory.md、docs/component-inventory.md、docs/typography-inventory.md。历史报告与已批准PNG保留。机器结果/字体现状/安全审计JSON由本轮验证刷新；tools/ui-optimization-batch-02-audit.cjs及其只读修改前baseline记录本轮边界。

## 自动化与修改边界

本轮全部命令实际重新执行：**450 PASS / 0 FAIL**（此前443，本轮新增7）。**TypeScript strict：PASS**。

| 命令 | 本轮结果 |
|---|---|
| npm run typecheck | PASS |
| npm test | 120 / 120 PASS |
| npm run test:acceptance | 18 / 18 PASS |
| npm run test:ui | 41+6 = 47 / 47 PASS |
| npm run test:csv-import | 18 / 18 PASS |
| npm run test:phase2b | 72 / 72 PASS |
| npm run test:phase2c | 67 / 67 PASS |
| npm run test:ui-system | 16 / 16 PASS |
| npm run test:ui-optimization | 62 / 62 PASS |
| npm run test:ux-polish | 30 / 30 PASS |

WXML/resource check：PASS（6页面、11WXML）；原生组件注册、事件处理器、资源和 token 引用均可解析。源码/自动化检查不替代微信真机渲染验收。当前字体清单83条规则，仅清仓组件变化；所有原有token值和其余12个WXSS的字体解析值不变。

安全审计确认恰好上述6个生产文件变化，无其他 miniprogram 新增/删除/修改。其余331个保护文件（含图标、UI规范批准截图、其他生产文件）未改；Frozen Core原始hash继续一致。Flutter全目录修改前记录7175文件，新增0、修改0。详见ui-optimization-batch-02-safety-audit.json。

Business Logic Modified：**0**（仅UI事件分发变化）。Frozen Core Modified：**0**。Flutter Original Modified：**0**。清仓组件TS及所有服务/Domain/Repository/Storage/CSV/VM均未改；Home/Holding、Detail、Add、Sell History其余布局字节保持。

## 真机截图验收

**WAITING FOR USER SCREENSHOT REVIEW**，未执行 Computer Use，未生成新截图，未声称真机视觉PASS。

最少4张：Home CLEARED结果、独立已清仓完整卡片、点击卡片后的对应卖出历史、清理后的Drawer；可选第5张Home CURRENT/HOLDING对照。详情和文件名见 docs/visual/wechat-actual/ui-optimization-batch-02/README.md。独立页可用现有自定义编译路由打开，不新增入口。

请同时文字确认卡片标题/数据/内边距点击均正确、有轻反馈；返回后另一清仓入口也能进入同资产历史。截图应检查盈亏主层级、日期辅助层级、长数字完整性和没有按钮残留空位。

停止于截图待验收，不进入下一阶段。
