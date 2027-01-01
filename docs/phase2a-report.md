> 最新阶段：Phase 2A-R 原生 UI 视觉恢复已实现，等待新截图人工验收。首页已删除原先新增的持仓数量/成本/收益展示，恢复 Flutter 渐变总览、双层资产卡、汉堡 Drawer 和悬浮添加按钮；添加页按原源码恢复。下文是此前 Phase2A 交付记录，外观说明以 [phase2ar-report.md](phase2ar-report.md) 为准。本轮不进入 Phase2B。

# Phase 2A 交付报告

Phase 2A 代码及自动化检查完成。新页面状态 **READY FOR MANUAL TEST**；微信编译/渲染、真实资产首页对照和真正关闭重开仍为 **PENDING**。本轮停止，不进入 Phase 2B。

## Phase 1 / 1.5 收口

| 项目 | 状态与证据 |
| --- | --- |
| 微信开发者工具工程识别 | PASS，用户已确认 |
| pages/verify/index 模拟器 | PASS，用户已确认启动、Schema 1、Storage 初始化、Repository loadState |
| 真实 Flutter CSV | PASS，用户已确认解析、关系、四表、汇总；警告 0、拒绝 0 |
| Storage 真正关闭重开 | PENDING MANUAL CONFIRMATION，没有明确人工结果 |
| 原回归 | 120 / 120 PASS，本轮已复跑 |
| Phase 1.5 验收 | 18 / 18 PASS，本轮已复跑 |
| TypeScript strict | PASS，本轮已复跑 |

用户提供的原始汇总为资产 2、有效持仓资产 2、买入 42（有效 20）、卖出 22（有效 21）、清仓 0、总持仓 37400、持仓成本 56388.4、已实现收益 **1197.0999999999998**。这些证据来自用户实际验收，本轮没有重新读取用户的真实 CSV 原文件或模拟器画面。

## 完成页面及接线

- 首页 pages/home/index：默认启动；从正式 Repository 读取；总览、持仓/关注卡片、两种空态、刷新/下拉刷新、添加、详情占位导航、改名、删除确认。返回由 onShow 重新读取。
- 添加资产 pages/add-asset/index：仅名称输入、trim/非空、允许同名、默认参数只读、成功反馈、保存返回、取消。同步保存防重复；提交失败可重试，成功后返回失败只重试导航。
- 基础路由 pages/asset-placeholder/index：读取名称、验证 ID、错误状态、返回。没有买入/卖出/分红/参数表单，没有价格重算。
- 验证页 pages/verify/index：原有逻辑保留；仍只使用独立验证区。AppID、项目根目录和编译插件配置不变。

新增公共模块：

- formatters/display.ts：价格三位、总金额/收益两位、百分比一位、空值与正负号，仅返回字符串。
- view-model/home.ts：沿用现有 Domain 查询，形成首页状态，不重写业务公式。
- components/asset-card/：卡片和菜单事件；更多按钮 catchtap 防止误导航。
- services/ui-context.ts、ui-asset-service.ts：正式 Storage 接线、可见资产守卫、调用原 AssetService。
- services/verified-transfer-service.ts：验证区到正式区的显式预览/校验/确认接入，不改 CSV parser 或 Snapshot。

## 数据安全和冻结

正式区 stock.wechat.v1；验证区 stock.wechat.phase1.verify。正式区不会因为页面启动而自动初始化样本或搬迁真实数据。

用户触发预览后显示资产名称、隐藏状态、四表数量及汇总。明确确认才提交；目标有数据时提示替换四表。提交前检查源和目标快照均未变化，过期预览失效；成功保留旧正式快照备份，验证区保持原状。读失败、校验失败、备份失败、主快照失败均有可见原因。

models/、domain/、repositories/、storage/、CSV parser、现有 AssetService、原价格/日期工具共 14 个文件保持冻结哈希。核心修改 **0**。

Flutter 原项目：本轮修改/新增/删除均 **0**。7176 个原文件哈希一致，Git 状态前后一致；原先存在的用户修改未处理。见 phase2a-safety-audit.json。

## 测试

| 检查 | 最终结果 |
| --- | --- |
| npm run typecheck | TypeScript strict PASS |
| npm test | 120 / 120 PASS，0 FAIL |
| npm run test:acceptance | 18 / 18 PASS，0 FAIL |
| npm run test:ui | 41 / 41 PASS，0 FAIL |
| TypeScript 源码编译 | PASS |
| 静态 WXML/路由/组件资源与事件检查 | PASS，4 个注册页面、5 个 WXML |
| 微信新 UI 实际编译/运行 | PENDING |
| 新 UI 真实数据人工对照 | PENDING |
| 真正关闭重开 | PENDING |

新增测试覆盖首页字段/空态/筛选、添加与返回刷新、买入/卖出/撤回/参数变更后的重新读取、清仓状态变化、Formatter、改名删除、双命名空间、预览取消/确认/过期、四表保真、损坏目标及备份/主快照写入失败。

交易后的测试调用已经验证的 AssetService，再读首页，并非尚未开发的交易表单测试。新上下文复用内存 adapter 也不代表真实微信重启。

首页页面阶段先完成 28 项接入测试并通过原 120/18 与 strict，再实现添加资产；后续 Review 增补至 41 项。未等整个 Phase 2 完成才测试。

## 首页与添加状态

首页 **READY FOR MANUAL TEST**。

字段：资产总数/持仓中/关注中/已清仓；总持仓数量、总持仓成本、已实现收益；卡片名称/状态/有效记录数/持仓数量/平均成本/收割价/播种价。顺序与筛选沿用原业务查询，卡片价格三位。

交互：添加、刷新、下拉刷新、卡片导航、更多菜单、改名、确认删除、已验证数据预览/确认导入；卖出历史/清仓页明确提示后续阶段。

添加资产 **READY FOR MANUAL TEST**。

支持：名称唯一输入、trim/非空、允许同名、15.0%/3.0% 默认参数只读、保存成功反馈、返回刷新、取消、失败重试、避免重复提交。

## 微信开发者工具仍需人工执行

1. 普通编译新首页，确认新页面无编译/运行错误；若仍选中旧自定义编译入口，切回 pages/home/index。
2. 从已验证区预览真实数据，先取消核验零写入，再确认写入正式区；核对两区隔离、四表和两只真实资产。
3. 首页核对资产 2、持仓中 2、清仓 0、数量 37400、成本 56388.40、收益 +1197.10；逐卡核对三位价格和数量。
4. 用临时资产测试空名称、保存/重复点击、返回立即可见、改名/删除确认；不要用真实资产做删除试验。
5. 真正关闭小程序实例并重新打开，重新 loadState；分别确认正式区新增资产与验证区真实 CSV 保持一致，同时检查 iPhone 安全区、输入键盘和触控。

详细步骤见 phase2a-manual-checklist.md。新增临时资产会增加原始行数，软删不会恢复 CSV 原始行数；应先保存真实数据基线对照结果。

## 已知差异

1. 首页在 Flutter 四项数量总览外增加持仓总量/成本/收益，便于本轮真实数据核对；只改变展示。
2. Flutter Drawer 使用微信顶部“更多”替代；默认参数只读说明不增加参数输入。
3. 详情仅只读占位，不执行 Flutter 正式进入详情时的开页重算；Phase 2B 需要接回原 openAsset 行为。
4. 历史/清仓、CSV 导出界面保留明确后续提示；没有提前开发这些界面。

## 未完成与下一步

- 新首页/添加页面微信实际编译、渲染、真实数据对照：PENDING。
- Storage 真正关闭重开：PENDING MANUAL CONFIRMATION。
- 持仓详情、买卖/分红/参数 UI、卖出历史/撤回、清仓页：按计划未开始。

下一步：等待 Phase 2A 人工验收；用户确认通过后再进入 Phase 2B。本轮停止。

## 本次修改与新增文件

完整可机读清单和原工程安全证据见 phase2a-safety-audit.json。以下包括代码、测试、工具、文档和生成报告；没有改已冻结核心。

- docs/phase1-report.md
- docs/phase15-closure.json
- docs/phase15-report.md
- docs/phase2a-baseline.json
- docs/phase2a-checks.json
- docs/phase2a-core-frozen.json
- docs/phase2a-manual-checklist.md
- docs/phase2a-report.md
- docs/phase2a-resource-check.json
- docs/phase2a-safety-audit.json
- docs/phase2a-test-results.json
- docs/phase2a-ui-reference.md
- miniprogram/app.json
- miniprogram/app.wxss
- miniprogram/components/asset-card/index.json
- miniprogram/components/asset-card/index.ts
- miniprogram/components/asset-card/index.wxml
- miniprogram/components/asset-card/index.wxss
- miniprogram/formatters/display.ts
- miniprogram/pages/add-asset/index.json
- miniprogram/pages/add-asset/index.ts
- miniprogram/pages/add-asset/index.wxml
- miniprogram/pages/add-asset/index.wxss
- miniprogram/pages/asset-placeholder/index.json
- miniprogram/pages/asset-placeholder/index.ts
- miniprogram/pages/asset-placeholder/index.wxml
- miniprogram/pages/asset-placeholder/index.wxss
- miniprogram/pages/home/index.json
- miniprogram/pages/home/index.ts
- miniprogram/pages/home/index.wxml
- miniprogram/pages/home/index.wxss
- miniprogram/services/ui-asset-service.ts
- miniprogram/services/ui-context.ts
- miniprogram/services/verified-transfer-service.ts
- miniprogram/view-model/home.ts
- package.json
- README.md
- tests/phase2a.cjs
- tools/check-ui-resources.py
- tools/phase2a-audit.cjs

