# Phase 1.5 手工验收

准备状态 READY：工程配置检查、TypeScript strict、原120项回归、新增18项验收测试均通过。这里的 READY 指导入和操作所需代码已准备，不代表已经看到真实模拟器或真机结果。停止在 Phase 1.5，不进入 Phase 2。

## 1. 工程识别

在微信开发者工具导入 `G:/Project/stock_wechat/`。

- `project.config.json`：miniprogramRoot= `miniprogram/`、compileType= `miniprogram`、useCompilerPlugins 包含 `typescript`。
- `app.json` 的首个页面是 `pages/verify/index`，四种页面资源齐全，sitemap 存在。
- `tsconfig.json` 开启 strict/noImplicitAny；npm 包只作为编译/类型依赖。小程序运行没有 npm 业务依赖，不需要“构建 npm”。
- 保留你已在开发者工具中配置的 AppID 和 private config，不用改回 touristappid。新环境需要自己的测试 AppID，不需要正式发布。

配置字段参考 [微信官方示例](https://github.com/wechat-miniprogram/miniprogram-demo/blob/master/project.config.json)。本次实际检测到开发者工具进程和外部更新的配置，但没有读取真实模拟器画面。

## 2. 启动与 Storage

1. 编译，确认显示“验证页启动成功”、Schema Version 1、Storage 初始化/读取状态、Repository loadState 状态、四表数量、Business Tests 状态。
2. 点击“写入测试数据”，记录四表数量和提交版本。点击“运行业务测试”，应显示通过；页面内是8项开发检查，不等同命令行120项测试。
3. 关闭小程序后重新打开，点击“读取测试数据 / 重新加载”，确认提交版本、四表数量、持仓数量和成本仍一致。只重绘页面不算关闭重开验收。
4. 点击“清空测试数据”，确认四表归零；再点“恢复上一版测试数据”，确认恢复清空前数据。
5. 所有验证均使用 `stock.wechat.phase1.verify`，不触碰 `stock.wechat.v1`。恢复只恢复最后一次成功提交之前的快照；原有完整快照层未改。

模拟器验证后，还需要在真实微信中关闭重开验证一次。

## 3. 真实 Flutter CSV

从 Flutter App 原有导出功能取得 `database_data.csv`。本 Agent 不修改原 Flutter 工程，也不在原工程创建辅助文件。

验证页有两种入口：

- “选择微信会话中的 CSV 并校验”：通过 wx.chooseMessageFile 和 UTF-8 readFile。文件选择 API 在模拟器/权限受限环境可能不可用。
- 粘贴完整 CSV 文本，再点“校验粘贴的 CSV / 预览报告”。不要仅粘贴一张表。

预览不会写入任何 Storage。报告显示 source、四表 counts、invalidRecordCount、说明、warnings、rejectionReasons 和业务 summary。正常文件无效记录数为0。若原解析器遇首个错误就停止，invalidRecordCount=null 并显示“未完整统计”；不是0，也不代表只存在一个错误。记录数是可扫描的输入行数；引号语法破坏时 counts=null，不猜测数量。整份失败不导入任何记录。

有效预览后点击“将已校验 CSV 写入验证 Storage”。此操作替换验证命名空间当前数据，保存上一版快照。写入完成后通过新 Repository 读取路径回读，并生成导入结果。预览后数据若改变，需要重新预览，不接受过期导入。

未知表、未知列和表分段之外的内容均显示警告；不静默忽略。若报告有警告，先检查它们再做人工一致性核对。分红、交易、软删规则和日期计算均不修改。

## 4. 本机 CSV 验证方式

在新工程目录运行：

```powershell
npm run verify:csv -- --file "C:/你的备份/database_data.csv" --out "docs/real-csv-report.json"
```

只读输入；可选报告只允许写在新工程内，不能覆盖输入文件。CLI 走同一解析/校验/AppState/Repository/Snapshot 链路，但使用 MemoryStorage 模拟并明确标注，所以它不能代替真实 wx Storage 验证。拒绝或读取失败退出码为1；成功退出码0。

合成样本仅可用来检查入口：

```powershell
npm run verify:csv -- --file "tests/fixtures/flutter-sample.csv"
```

不要把合成样本结果登记为真实 Flutter CSV 已验证。

## 5. 与 Flutter 人工对照的口径

- 四表 counts 包含 dr=1、archived=1 的行，保留备份完整状态。
- assetCount 是所有资产数；visibleAssetCount 是原首页口径的未删除/未归档资产数。
- holdingAssetCount 是原首页可见资产中持仓数量>0的资产数，避免把资产个数误当持仓份数。
- buyRecordCount/sellRecordCount 是全部行数；activeBuyRecordCount/activeSellRecordCount 单独统计 dr=0 行，包括仍保留的关联已删除资产历史。
- clearedAssetCount、totalHoldingQuantity、holdingCost、realizedProfit 使用现有 Domain 查询的首页/清仓口径，排除已删除、已归档资产。
- 报告不重算买入收割/播种价格，保留 CSV 原值，也不通过显示舍入改动数据。

导入后记录报告，再关闭重开并对照数量、持仓总数、已实现收益、清仓数量和四表关系。若存在差异，保留报告与拒绝信息，不去修改原 Flutter 工程。

## 待登记

- 工程实际导入/模拟器启动：待用户验证。
- 真实微信 Storage 关闭重开：待用户验证。
- 真实 Flutter CSV 与 App 手工对照：待用户提供文件/验证。

只有这些验收得到实际结果后，才决定是否进入 Phase 2；本阶段不会自动继续。
