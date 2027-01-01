# Phase 2C Sell History / Rollback / Cleared Assets

日期：2026-10-03。Status：**PHASE 2C CODE COMPLETE — READY FOR USER ACCEPTANCE**。

Computer Use：**SIMULATOR GUI E2E PASS**。没有真实手机验收，不宣称 TRUE DEVICE PASS。本轮停止，不进入 Phase 2D / CSV Export / Cloud。

## Flutter Mapping

编码前完成并聚合三份只读分析，见 [功能映射](phase2c-functional-mapping.md)。

- Sell History：仅当前资产 dr=0 的卖出记录，卖出日期倒序；日期、买入成本快照、卖出价、数量、收益均遵循 Flutter。Flutter SQL 未指定同日次序，保留已冻结小程序查询的 ID 升序。
- Rollback：撤回选中的一笔；调用既有 AssetService.rollbackSell。部分卖出加回对应买入剩余数量；完全卖出的买入恢复 dr=0；卖出软删除。没有恢复历史成本或另行重算价格。
- Cleared：dr=0、archived=0、有有效卖出且总持仓为 0。按最近卖出日期倒序；点击卡片进入 Sell History，符合 Flutter 原始导航。非空卡片没有提供 Flutter 截图，按源码实现，标记 **SOURCE-BASED IMPLEMENTATION**。

## Implementation

- Sell History：新增原生页面及 view model，通过冻结查询生成显示数据；WXML / WXSS 展示摘要、日期块、字段和三点菜单，价格与收益三位小数，正收益含零为粉红、负收益为绿色。onShow 和下拉重新读取。
- Rollback：新增 UI adapter，确认前检查记录归属、买入关系及 revision；确认时再次检查后只调用一次冻结 API。取消不写入；重复、过期、错归属和 Storage 失败显示错误。只读 inspect 路由阻止提交。
- Cleared：新增原生列表和空态；Home 菜单、总览清仓入口、Drawer 接通；Detail 交易条接入 History，原“交易记录”计数仍为有效买入条数。撤回后沿用 Home / Detail 的既有 onShow 刷新。

使用 view / text / button、wx:for / wx:if、既有导航组件和 WXSS Flex / Grid / Gradient / Border / Shadow。图标为简单 SVG；只有局部菜单、弹窗使用定位。未引入 Canvas、WebView、Flutter Runtime 或 UI 框架。共享导航、卡片样式和已批准 A/B 截图没有改动。

## Visual

对照本地 Flutter 截图与源码，逐张检查实际微信渲染 PNG。系统胶囊、iOS 安全区、字体栅格化与 Flutter Android 截图存在平台差异，不宣称逐像素一致。

| 项目 | 状态 | 说明 |
|---|---|---|
| Sell History Navigation | PASS | 复用已批准导航；返回与资产标题正确，长测试名称省略 |
| Summary Card | PASS | 粉色摘要、记录数量、趋势图标、圆角和间距 |
| Record Card | PASS | 白色卡片、阴影、字段排列 |
| Date Block | PASS | 淡蓝日期块，年与月日分行 |
| Buy Price | PASS | 买入成本快照，三位小数 |
| Sell Price | PASS | 卖出价，三位小数 |
| Quantity | PASS | 卖出数量正确 |
| Profit | PASS | 冻结计算，带符号三位小数及颜色 |
| Three-dot Menu | PASS | 小范围锚定菜单，卖出撤回 |
| Rollback Confirm | PASS | 原源码文案、警告图标、取消及粉色确定按钮 |
| Cleared Empty | PASS（只读预览） | 真实原生渲染，明确标注预览；正式空列表判断有自动化覆盖 |
| Cleared Nonempty | PASS | SOURCE-BASED IMPLEMENTATION；字段、查看记录及列表刷新实际验证 |

空态证据边界：正式区已有旧 UI_TEST_PHASE2B 清仓资产。为保留旧数据，使用 `pages/cleared-assets/index?inspect=1&preview=empty` 获取空态截图，页面显示“只读空态预览（正式区数据未改变）”。该分支不读写正式区；单独 preview 参数不能激活预览。没有将此截图当作正式区为空的证据。正式非空清仓与本轮撤回链路均实际验收。

## Computer Use E2E

所有写入通过模拟器页面交互，仅本轮测试资产 **UI_TEST_PHASE2C**（overviewId=5）。真实股票只读取；旧测试资产不撤回、不清理。

| 项目 | 状态 | 实际结果 |
|---|---|---|
| Create Test Asset | PASS | Home 新建 UI_TEST_PHASE2C，默认参数 15% / 3% |
| Create Sell History | PASS | 买入 10×1000（buy45）、9×500（buy46）；卖出 400@11（sell26）、300@12（sell27） |
| History Sorting | PASS | 同日记录按冻结 ID 升序：26、27；跨日期倒序由自动化覆盖 |
| Rollback One | PASS | 撤回 sell27：buy45 从 300 恢复到 600；历史仅 sell26、收益 +400.000 |
| Rollback All | PASS | 再撤回 sell26：buy45 恢复 1000；历史空态，收益汇总 0 |
| Full Sell | PASS | sell28 卖完 1000@11；sell29 卖完 500@10，Detail 无持仓 |
| Cleared State | PASS | 正式列表出现本轮资产：2 次、1500、+1500.000；Home 清仓计数增加 |
| Rollback Cleared | PASS | 从清仓进入历史撤回 sell29：buy46 恢复 500，buy45 保持已卖完，本轮资产移出清仓 |
| Refresh Chain | PASS | History → Cleared → Home → Detail 无需重启；Home 4 / 3 / 0 / 1，Detail 一条 500，历史一条 +1000.000 |
| Persistence | PASS | 完全退出开发者工具全部窗口、确认进程不在运行列表，再启动同工程；正式回读一致 |
| Console | CLEAN（Errors 0） | 打开 All levels 检查；DevTools Warnings / host timing 提示保留，不宣称 Warnings 0 |

### Persistence 实证

- 工程：`G:/Project/stock_wechat`；AppID：`wx97ea4f727c0f951e`；正式 namespace：`stock.wechat.v1`。
- 重启前后用户数据根目录一致：`C:\Users\admin\AppData\Local\微信开发者工具\User Data\4ee921e5245aefbf48d8a396294b8d7c`。
- GUI“项目详情”复制的文件系统路径在重启后增加了 `o6zAJs-N9aFwgIrq1G_VI3aW1pzw` 会话子目录；如实保留两份路径，没有将路径字面不同隐藏。用户数据根目录及 AppID 一致，正式 Storage 回读证实仍是同一数据。
- 用 GUI Console 的只读 `wx.getStorageSync` 获取前后快照，通过 Console 自带 Save as 保存原始日志。四张测试表、metadata 和正式完整快照 checksum 前后相同：revision **23**，checksum **39c4cf93**。
- 最终有效买入 buy46、数量 500、成本 4500；有效卖出 sell28、1000@11、收益 1000；已撤回 sell26 / 27 / 29 保持 dr=1。正式数据没有通过注入或直接修改 DevTools 文件生成。
- [机器可核对回读结果](phase2c-persistence-results.json)、[前后原始证据](visual/wechat-actual/phase2c-round-01/README.md)。离线 `node tools/phase2c-readback.cjs` 解析原始 GUI 日志，使用冻结查询核对业务汇总。

Console 检查保留 11 条 Warnings 的现场，含基础库试用、预加载、worker 不支持 reportRealtimeAction 和热重载；开启 All levels 后另见两个 host `[Violation]` timing 提示，未见运行时 Errors。保存日志的系统文件对话框曾触发模拟器“长时间没有响应”提示，关闭该提示后恢复，后续页面导航与回读成功。这是本轮 GUI 现场限制，未以关闭日志级别或改变安全设置掩盖。

## Automation

| 检查 | 结果 |
|---|---|
| Business | 120 / 120 PASS |
| Acceptance | 18 / 18 PASS |
| UI | 47 / 47 PASS |
| CSV | 18 / 18 PASS |
| Phase2B | 72 / 72 PASS |
| Phase2C | 59 / 59 PASS |
| TypeScript strict | PASS |
| Total | **334 PASS / 0 FAIL** |

新增覆盖：过滤、排序、精度与颜色、部分/完全/多次撤回、重复/过期/错归属、Storage 失败、清仓/归档/软删除、生命周期链路及只读空态预览。既有测试用例没有调整。最后代码修改后已执行全部七条命令，原始日志为 `docs/phase2c-automation-*.log`；[59 项结果](phase2c-test-results.json)。静态资源检查 PASS：6 个页面、9 个 WXML。

## Regression

Phase 2A：**PASS**。实际检查 Home / Drawer / 添加资产；既有 Home 卡片、总览、浮动按钮及已批准截图保留。

Phase 2B：**PASS**。实际完成 Detail / Buy / Sell，打开 Dividend / Parameters 表单检查后取消；回归自动化 72 / 72。没有更改冻结业务和旧验收报告。

## 修改范围与审计

既有实现修改 8 个文件：

- `miniprogram/app.json`：注册 History / Cleared。
- `miniprogram/components/flutter-drawer/index.wxml`：清仓入口，沿用现有样式。
- `miniprogram/pages/asset-detail/index.ts`、`index.wxml`：历史入口。
- `miniprogram/pages/home/index.ts`、`index.wxml`：历史及清仓入口。
- `miniprogram/services/ui-context.ts`：接入新的 UI adapter。
- `package.json`：Phase 2C 测试脚本。

新增实现：`pages/sell-history/index.{ts,json,wxml,wxss}`、`pages/cleared-assets/index.{ts,json,wxml,wxss}`、`services/ui-history-service.ts`、`view-model/history.ts`、四个简单图标 `archive-primary.svg / history-danger.svg / undo-danger.svg / warning.svg`。另新增 Phase 2C 测试、只读审计/回读/裁图工具、本报告、映射、测试日志和原生截图证据；README 更新当前状态。逐文件清单见 [安全审计](phase2c-safety-audit.json)。

Flutter Original（7175 文件）：Modified **0**；Added **0**；Deleted **0**；Git 状态一致。Frozen Core（14 文件）：Modified **0**。受保护既有文件（22 个）：Modified **0**。Phase 2A / B 已批准截图未改。基线在编码前捕获，之后未重建。

## Screenshots

目录：`docs/visual/wechat-actual/phase2c-round-01/`。均来自实际 Computer Use 微信模拟器原始截图；仅裁剪设备区域，没有重绘或生成 UI。

| 必需截图 | 状态 |
|---|---|
| [01 Sell History](visual/wechat-actual/phase2c-round-01/01_sell_history.png) | SAVED |
| [02 Menu](visual/wechat-actual/phase2c-round-01/02_sell_history_menu.png) | SAVED |
| [03 Rollback Confirm](visual/wechat-actual/phase2c-round-01/03_rollback_confirm.png) | SAVED |
| [04 Cleared Empty](visual/wechat-actual/phase2c-round-01/04_cleared_empty.png) | SAVED：只读原生预览 |
| [05 Cleared Nonempty](visual/wechat-actual/phase2c-round-01/05_cleared_nonempty.png) | SAVED：正式区 |
| [06 After Rollback](visual/wechat-actual/phase2c-round-01/06_after_rollback.png) | SAVED |
| [07 Home Regression](visual/wechat-actual/phase2c-round-01/07_home_regression.png) | SAVED：重启后 |
| [08 Detail Regression](visual/wechat-actual/phase2c-round-01/08_detail_regression.png) | SAVED：重启后 |

保留 50 张全窗口原始 JPG、原始 Console 日志、前后项目详情路径、Storage 回读及 SHA256 manifest。截图保留 Computer Use 指针提示，未修图。

## Final Status

**PHASE 2C CODE COMPLETE**  
**READY FOR USER ACCEPTANCE**

用户仍需审阅视觉，按需要在真实手机执行新测试资产的卖出 / 撤回 / 清仓 / 重启检查。Simulator PASS 不替代真机验收；保留本轮 UI_TEST_PHASE2C 供对照。本轮停止，不继续开发 Phase 2D / CSV Export / Cloud。
