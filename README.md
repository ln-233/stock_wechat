# 原生微信小程序个人测试版

当前状态：**PHASE 2C COMPLETE — READY FOR NEXT PHASE**。2026-10-03用户确认真机ActionSheet、Rollback Modal、Cleared查看记录图标均PASS，Add Asset额外视觉回归PASS；True Device Visual Review为PASS WITH ACCEPTABLE PLATFORM DIFFERENCES。见 [最终UI/Icon报告](docs/ui-system-consolidation-report.md) 和 [APPROVED UI SYSTEM BASELINE](docs/visual/wechat-actual/ui-system-consolidation-01/README.md)。保留358 PASS / 0 FAIL及TypeScript strict PASS；本次仅文档闭环，未重复测试。工程压缩及组件按需注入维持启用，见 [工程优化报告](docs/engineering-optimization-report.md)。本轮已停止，下一阶段须由用户另行决定，不进入Phase 2D / CSV Export / Cloud。

原Phase 2C功能E2E及持久化验收历史记录保留于 [Phase 2C完整报告](docs/phase2c-completion-report.md) 和 [原实际截图](docs/visual/wechat-actual/phase2c-round-01/README.md)；本轮UI系统的最终真机批准结论以UI/Icon报告和approved基线记录为准。

唯一可修改项目 G:/Project/stock_wechat/；Flutter 原工程 E:/IDEA/Project/stock/ 始终只读。实现保持标准 WXML、WXSS、TypeScript 与微信原生组件。

Phase 2A Round-02 已获批准；键盘、真正关闭重开 Storage、修复后的真实 Flutter CSV 真机导入均由用户确认 PASS。见 [最终验收](docs/phase2a-final-true-device-acceptance.md)。旧报告中的待验证状态属于历史记录。

Phase 2B 已迁移资产详情、买入、针对买入记录的卖出、分红、两参数设置及刷新链路，复用冻结 Domain/Repository，不增加 schema。星标保持 Flutter 原版空实现。见 [Phase 2B 报告](docs/phase2b-completion-report.md) 和 [实际微信截图](docs/visual/wechat-actual/phase2b-round-01/README.md)。原 E2E 快照及最小 Persistence 替代流程的历史限制保留在 [续验报告](docs/visual/wechat-actual/phase2b-e2e-01/README.md)，本轮没有重写其结论。

Phase 2C 已迁移卖出历史、单笔卖出撤回和已清仓资产。已清仓卡片沿用 Flutter 源码，点击进入卖出历史；撤回后通过页面 onShow 刷新 Home / Detail / History / Cleared。现有正式数据含旧测试资产，因此清仓空态截图采用明确标注的原生只读预览，未清空或撤回旧资产。CSV Export 仍为未迁移的占位入口。

## 开发与测试

在本工程目录执行：

```sh
npm run typecheck
npm test
npm run test:acceptance
npm run test:ui
npm run test:csv-import
npm run test:phase2b
npm run test:phase2c
npm run test:ui-system
```

全部通过：业务120、验收18、Phase 2A UI47、CSV18、Phase 2B72、Phase 2C67、UI System16；合计358 PASS / 0 FAIL，TypeScript strict PASS。自动化写操作使用独立fixture；本次工程优化没有GUI业务提交。测试产物仅在本工程.test-build/和docs/。

UI工作先读docs/UI_SPEC.md与docs/ICON_MAP.md，遵守AGENTS.md。标准图标来自固定版本TDesign官方SVG，npm run build:icons仅开发期转换选定本地PNG；小程序无运行时npm依赖，不需要“构建npm”。

tools/check-ui-resources.py检查静态资源；node tools/ui-system-audit.cjs只读核对Flutter、14冻结核心及199受保护文件（含批准视觉证据）。基线已存在，禁止重复capture。依赖已安装；新环境可npm ci --ignore-scripts --cache .npm-cache。

## 微信开发者工具

直接导入 G:/Project/stock_wechat/，源码目录 miniprogram/。保留现有 AppID，默认 pages/home/index。普通编译执行实际业务；Phase2B只读验收 编译条件从 Home 传 inspect=1 至 Detail / History / Cleared，可查看真实数据和表单，同时跳过进入详情价格写回并阻止业务提交/删除/撤回。此条件不用于写操作验收。仅 pages/cleared-assets/index?inspect=1&preview=empty 打开带标注的清仓空态预览，不读取或修改正式区。

正式 UI 使用 stock.wechat.v1；pages/verify/index 使用 stock.wechat.phase1.verify。此前真机通过的 CSV 校验和正式导入接线保持，通过 Drawer 开发验收入口访问。正式导入仍需预览、明确确认，不会自动搬迁或覆盖。

## 核心与证据

- [Phase 2C 功能映射](docs/phase2c-functional-mapping.md)：三份只读分析和冻结业务语义
- [Phase 2C 交付报告](docs/phase2c-completion-report.md)：视觉、E2E、修改范围和回归
- [Phase 2C 测试](docs/phase2c-test-results.json)：67 项结果（原59项与新增8项原生交互保护）
- [Phase 2C 持久化回读](docs/phase2c-persistence-results.json)：同工程 / AppID / 用户目录、正式快照一致
- [Phase 2C 审计](docs/phase2c-safety-audit.json)：Flutter 0 修改，冻结核心 0 修改
- [Phase 2C 实际截图](docs/visual/wechat-actual/phase2c-round-01/README.md)：8 张必需 PNG 和原始 GUI 证据
- [功能映射](docs/phase2b-functional-mapping.md)：真实 Flutter 调用链和生命周期
- [交付报告](docs/phase2b-completion-report.md)：视觉、测试、Computer Use、人工步骤
- [新增测试](docs/phase2b-test-results.json)：72 项结果
- [审计](docs/phase2b-safety-audit.json)：原项目/冻结哈希与逐文件变更
- [Phase 2A approved baseline](docs/visual/wechat-actual/round-02/README.md)：原有图片保持
- docs/architecture.md、docs/business-rules.md、docs/field-mapping.md、docs/storage-and-csv.md：已验证核心说明
