# Phase 2B Asset Detail & Core Operations

Phase 2B Status：**PHASE 2B COMPLETE — READY FOR PHASE 2C**。2026-10-02 续验：按用户第 21–22 节授权的替代最小测试，Simulator Persistence / Final Readback PASS、Phase 2A Regression PASS、Console Errors 0、自动化 275 PASS；原 E2E 最终快照因开发者工具上下文切换不可访问，1610 仅保留为人工预期，不宣称已正式回读。详见 [续验报告](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-e2e-01/README.md)。Phase 2B Simulator GUI E2E PASS；Round-01 已批准，真机仍需用户按需要 smoke test。本轮停止，不进入 Phase 2C。下文保留代码完成时的历史记录。

## Phase 2A

Final Status：PHASE 2A COMPLETE；Visual Baseline：Round-02 APPROVED。Visual Validation：PASS WITH ACCEPTABLE PLATFORM DIFFERENCES；Computer Use Visual：PASS。Keyboard、True Device Storage、True Device CSV 均 PASS，三项来自用户本次明确真机确认。见 [最终验收](G:/Project/stock_wechat/docs/phase2a-final-true-device-acceptance.md)。没有 Round-03，原有图片未覆盖。

## Flutter 分析

实施前，三个只读 Agent 完整读取七个要求文件：lib/main.dart、lib/page/add_stock.dart、lib/page/stock_transaction_record.dart、lib/page/stock_history_record.dart、lib/page/cleared_assets.dart、lib/data/database_helper.dart、lib/data/utils.dart。主 Agent 汇总后先建立 [功能映射](G:/Project/stock_wechat/docs/phase2b-functional-mapping.md)，再实施，Flutter 原工程只读。

| 功能 | Flutter 来源 | 微信接线 |
|---|---|---|
| Detail | main.dart `_openTransactionPage` 404–447；stock_transaction_record.dart `_fetchTransactionRecords` 93–113、参数头 729–819、记录卡 822–923 | 正式 Repository 名称/active 参数/active buy；播种价 ASC、ID 平序 |
| Buy | stock_transaction_record.dart 487–591 | 日期、价格、正整数数量；AssetService.addBuy |
| Sell | stock_transaction_record.dart 300–378、673–702 | 具体 buy ID，默认存储收割价三位；AssetService.sell |
| Dividend | stock_transaction_record.dart 593–671 | 每十份分红；AssetService.applyDividend；日期有 UI，不持久化 |
| Parameters | stock_transaction_record.dart 380–485 | 原有两个百分比；AssetService.updateParameters |
| 三点菜单 | stock_transaction_record.dart 856–893、273–298 | 仅卖出、确认软删除；无编辑 |
| 星标 | stock_transaction_record.dart 123–129 | 原版 onPressed 空实现，保留无写操作，不新增收藏字段 |

## 实现

Asset Detail 替换 asset-placeholder，Home 进入 pages/asset-detail/index。原生 WXML/WXSS、input/picker/scroll-view/wx:for，复用 custom navigation 和 Phase 2A token；没有修改公共 token/app.wxss，没有 Canvas、WebView、Flutter Runtime 或大型 UI Framework。

普通进入详情仅 onLoad 重算一次：在 clone 上调用冻结 recalculate(onlyChanged) 判断变化，无变化不写；有变化在单个 Repository transaction 内调用同一冻结函数。没有复制公式。onShow、下拉和保存后仅重读；业务命令的重算由原 Domain 执行。返回 Home 使用原 onShow 重读。正式 namespace 始终 stock.wechat.v1，CSV 接线保持。

Buy 支持首次与再次买入、日期、原始 Number 精度、非法值拒绝、原子保存。Sell 绑定具体买入记录，支持部分/全部卖出；数量不得超过剩余，剩余归零与 dr/cleared/收益全部使用冻结业务。

Dividend 调整全部 active buy 当前成本并重算，没有分红表；买入日期与历史卖出成本快照不变，保持原规则允许成本为负。Parameters 仅年化收益、下跌台阶两个字段，百分比 >0 且 ≤100，保存后参数卡与价格重读。

价格三位、百分比一位仅 formatter 展示，不写回。保存 busy 防重复提交，失败保留表单；成功在 reload 前消费命令，防止提交成功后读取失败造成重复买入。软删除使用原生确认，带 buy ID/所属资产/过期校验。Add Operation 仅买入、分红、参数，卖出从记录菜单进入。交易条数是 active buy 数，原版该条数卡无点击处理，保持只读。

完整历史、rollback/撤销、清仓列表、CSV Export、云端及新 schema 均未实施。

## 视觉

唯一详情基准：[04_flutter_asset_detail.jpg](G:/Project/stock_wechat/docs/visual/flutter-baseline/04_flutter_asset_detail.jpg)。实际微信截图按可用宽度比较；状态栏、胶囊、原生菜单为可接受平台差异。

| 项目 | 状态 | 说明 |
|---|---|---|
| Detail Navigation | PASS WITH ACCEPTABLE PLATFORM DIFFERENCES | 返回、居中名称、空心星，避让胶囊、长标题省略 |
| Parameter Cards | PASS | 两独立圆角卡、浅蓝紫/浅绿、正式百分比 |
| Transaction Entry | PASS | 白色条数卡，正式 active buy 数 11 |
| Holding Header | PASS | 左标题、右真实条数 |
| Holding Cards | PASS | 白色圆角、间距、日期及 2×2 指标，实际排序 |
| Date Block | PASS | 浅蓝紫，年份/月日分行 |
| Sowing Price | PASS | 绿色、三位展示 |
| Harvest Price | PASS | 粉红色、三位展示 |
| Three-dot Menu | PASS WITH ACCEPTABLE PLATFORM DIFFERENCES | 原版两个选项；微信原生 ActionSheet |
| FAB | PASS | 右下蓝紫、加号、添加操作、安全区 |
| Buy UI | SOURCE-BASED IMPLEMENTATION / NEEDS USER VISUAL REVIEW | 源码字段顺序、白色圆角 dialog、原生输入/日期，无 Flutter 截图 |
| Sell UI | SOURCE-BASED IMPLEMENTATION / NEEDS USER VISUAL REVIEW | 指定记录、预填价格、数量/日期，无 Flutter 截图 |
| Dividend UI | SOURCE-BASED IMPLEMENTATION / NEEDS USER VISUAL REVIEW | 日期/每十份金额，无 Flutter 截图 |
| Parameters UI | SOURCE-BASED IMPLEMENTATION / NEEDS USER VISUAL REVIEW | 两百分比预填，无 Flutter 截图 |

## 业务测试

| 检查 | 结果 |
|---|---|
| 原 Business：npm test | 120 / 120 PASS |
| Acceptance：npm run test:acceptance | 18 / 18 PASS |
| Phase 2A UI Regression：npm run test:ui | 47 / 47 PASS（41 + 6） |
| CSV Import：npm run test:csv-import | 18 / 18 PASS |
| Phase 2B：npm run test:phase2b | 72 / 72 PASS |
| TypeScript strict：npm run typecheck | PASS |
| WXML/路由/事件/图标静态资源检查 | PASS，4 页面、7 WXML |

全部 275 项、0 FAIL。新增 72 项包含业务接线、ViewModel、Page/导航；原 UI 套件仍为 47 项。覆盖首次/再次买入、部分/完整卖出收益/cleared、分红精度/历史快照、参数持久化/重算、非法值、存储故障原子性、生命周期无重复写、排序/格式/空状态、保存失败/防重复提交、四类操作返回 Home 重读、正式 namespace、只读验收零写入。写操作使用独立 MemoryStorage fixture。见 [新增测试结果](G:/Project/stock_wechat/docs/phase2b-test-results.json)。

## Computer Use

微信编译：PASS。最终切回普通编译并停留 Home。Console：CLEAN（无新增应用运行错误），实际 Errors: 0, Warnings: 3。警告是灰度基础库 3.17.3 与两个微信内部 preload 提示，没有隐瞒警告。

Asset Detail、参数卡、持仓记录、Add Operation、Buy、Sell、Dividend、Parameters、返回首页：全部 VIEWED。卖出实际预填 1.557、剩余 5000；参数实际 10.0/2.0。

真实资产「中证红利ETF」「自由现金流」通过 Phase2B只读验收/inspect=1 查看，跳过进入详情价格写回，并从 handler 阻止四类提交/删除；表单明确提示只读。未点击保存/删除，未创建 GUI 测试资产，未在 Console 执行代码。写操作只在 fixture 测试。

Phase 2A Regression：Home PASS；Drawer PASS；Add Asset PASS。共享导航扩展后的三个页面无明显退化，Round-02/Flutter baseline 图片与公共 token 未改。Computer Use 不代表真机 PASS。

## 原项目与冻结审计

Flutter Original：Modified 0、Added 0、Deleted 0；7175 个文件（含 Git）逐文件哈希，Git 状态不变。Frozen Core Modified：0 / 14；原有受保护数据/CSV/业务文件变更：0 / 21，无核心例外。见 [审计与逐文件变更](G:/Project/stock_wechat/docs/phase2b-safety-audit.json)。

新增：asset-detail 四文件、UiDetailService、detail ViewModel、operation-form adapter、calendar/star-outline 图标。修改：app.json 路由、Home 导航、ui-context 接线、flutter-nav 三文件、project 两份编译条件。删除旧 asset-placeholder 四文件。package.json 加测试命令，旧 UI 测试仅更新对应路由。另有新增测试、审计/截图归档工具、报告及截图；Phase 2A 文档追加批准状态。

## Screenshots

目录：[phase2b-round-01](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/README.md)。原始窗口捕获、UI 文本、手机裁剪及 SHA-256 均保存；仅裁剪，没有重绘/修图。

| 截图 | 状态 |
|---|---|
| [01_asset_detail](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/01_asset_detail.png) | SAVED |
| [02_add_operation](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/02_add_operation.png) | SAVED |
| [03_buy](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/03_buy.png) | SAVED |
| [04_sell](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/04_sell.png) | SAVED |
| [05_dividend](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/05_dividend.png) | SAVED |
| [06_parameters](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/06_parameters.png) | SAVED |
| 07 Home / 08 Drawer / 09 Add Asset / 10 Compile Console | SAVED |

## Remaining Manual Acceptance

1. 真机查看详情/四类表单视觉、长名称/胶囊避让、软键盘、日期选择、滚动和取消；四个表单需用户视觉批准。
2. 普通编译/真机在明确测试资产中首次/再次买入、部分/全部卖出，对照 Flutter 的记录、收益、状态、详情和首页刷新，再真正关闭重开；不要用现有真实资产试写。
3. 同一测试资产验证分红改当前成本（日期不形成新记录、历史卖出快照不变），及参数更新的播种/收割重算、即时刷新与重启持久化。

PHASE 2B CODE COMPLETE  
READY FOR USER TRUE DEVICE ACCEPTANCE  
本轮停止，不进入 Phase 2C。
