# 原生微信小程序个人测试版 · Phase 2A

独立工程：G:/Project/stock_wechat/。Flutter 原工程 E:/IDEA/Project/stock/ 始终只读。没有后端、云开发、登录或行情 API。

用户已经确认微信开发者工具识别、验证页模拟器启动、真实 Flutter CSV 及业务汇总 PASS。真正关闭小程序再重新打开的 Storage 验收仍为 **PENDING MANUAL CONFIRMATION**。最新证据见 [Phase 1/1.5 收口](docs/phase15-closure.json)。

本轮仅完成首页、添加资产、详情只读占位导航与展示格式化。**新页面状态：READY FOR MANUAL TEST**；不把 Node/wx 模拟测试当成微信编译、渲染或冷启动证据。完整报告见 [Phase 2A 报告](docs/phase2a-report.md)，手工步骤见 [Phase 2A 验收清单](docs/phase2a-manual-checklist.md)。停在 Phase 2A。

## 开发与测试

在本工程目录执行：

```sh
npm run typecheck
npm test
npm run test:acceptance
npm run test:ui
```

依赖已经安装。新环境可使用 npm ci --ignore-scripts --cache .npm-cache。TypeScript strict 编译及测试产物只在本工程 .test-build/；报告位于 docs/。现有业务回归 120 项、验收 18 项，Phase 2A UI 接入测试 41 项。UI 测试包括交易服务变更后的首页重读，不包含尚未开发的交易表单操作。

tools/check-ui-resources.py 使用标准 Python 检查 WXML 结构、事件和路由资源；它不代替微信编译器。node tools/phase2a-audit.cjs 比较本阶段初始哈希、冻结核心和 Flutter Git 状态，仅读取原工程。

## 微信开发者工具

直接导入 G:/Project/stock_wechat/，源码目录 miniprogram/。保留现有 AppID 和 TypeScript 编译配置。默认启动 pages/home/index；若工具仍选中旧自定义编译条件，请切换普通编译。开发验收页保留为 pages/verify/index，可通过首页“更多 → CSV 导入 / 开发验收”进入。

正式 UI 使用 stock.wechat.v1；验证页使用 stock.wechat.phase1.verify。正式区初次为空是正常状态。首页“导入已验证数据”会校验两区并显示名称、四表数量和汇总；只有预览后明确确认，才会替换正式区数据。不会自动搬迁、清空或覆盖；验证区不变，有旧正式快照时保留其上一版备份。

已有真实数据必须先核对，再确认导入。当前已知用户数据为资产 2、买入 42（有效 20）、卖出 22（有效 21）、持仓 37400、成本 56388.4、已实现收益 1197.0999999999998、清仓 0。首页显示成本 56388.40、收益 +1197.10；不改变底层 Number。

## 核心与文档

models/、domain/、repositories/、storage/、CSV parser、现有价格/日期工具及 AssetService 均保持本轮前哈希，见 docs/phase2a-core-frozen.json。页面通过 UI Service 调用现有业务服务；Formatter 只输出字符串。

- docs/phase2a-report.md：交付范围、检查结果、修改文件与已知差异
- docs/phase2a-manual-checklist.md：新页面和真实关闭重开步骤
- docs/phase2a-test-results.json：UI 接入测试结果
- docs/phase2a-safety-audit.json：原工程、核心哈希和逐文件变更清单
- docs/phase2a-ui-reference.md：只读 Flutter 页面分析及后续阶段边界
- docs/phase15-closure.json：用户提供的实际环境与 CSV 证据
- docs/architecture.md、docs/business-rules.md、docs/field-mapping.md、docs/storage-and-csv.md：已验证的核心说明

详情完整操作留到 Phase 2B；历史/撤回/清仓页留到 Phase 2C。首页相应入口明确显示后续阶段提示，CSV 导出界面尚未迁移。
