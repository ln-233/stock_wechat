# True Device CSV Import Bugfix

2026-10-01。代码层修复完成：**READY FOR TRUE DEVICE RETEST**。真机实际结果与退出重开持久化仍待复测；没有进入 Phase 2B，没有 UI 美化或交易功能开发。

## 根因与证据

当前实现能够确定的根因是正式菜单接错入口，而不是先猜测 CSV 损坏：修改前 `components/flutter-drawer/index.wxml` 的“导入数据库”使用 `data-action="verify"`；首页 `drawerAction` 将其导航到 `/pages/verify/index`。验证页在模块初始化时固定创建 `SnapshotStorage(..., 'stock.wechat.phase1.verify')`，文件导入调用此 Repository 的 `VerificationService.importPrepared`，显示“导入成功”。首页 `getUiContext()` 则创建默认 `SnapshotStorage`，读取 `SNAPSHOT_KEY = stock.wechat.v1`。两区刻意隔离，导入验证区不会改变正式区，因此正式首页继续为空。

验证区转正式区原本另有“导入已验证数据”入口，用户点击“导入数据库”没有经过它；正式入口不能依赖用户再找开发验收迁移菜单。

本轮还发现成功判定缺口：VerificationService 虽有 loadState 回读，但不比较候选与回读内容；VerifiedTransferService 原先没有提交后回读。Storage 静默丢写时可能仍成功。本轮一并收紧。

未发现的假设：`chooseCsvText` 只在 `readFile.success` 得到字符串后 resolve，编码明确 utf8；`WechatStorage` 使用 getStorageSync/setStorageSync；Repository 事务同步提交完整快照并处理版本/备份；首页 onShow 原本已重新读取，无旧 AppState 缓存。没有证据证明核心 Storage/Repository 有 Bug，因此没有修改它们。

## 实际调用链

修复前：

`Drawer 导入数据库 → action=verify → navigateTo 验证页 → chooseCsv → chooseMessageFile → readFile(utf8) success → VerificationService.prepareCsv → importFlutterCsv + validateState → 验证区预览 → importPrepared → Repository.transaction → SnapshotStorage.saveState → stock.wechat.phase1.verify → 同验证区 loadState → “导入成功” → 返回首页 onShow → UiAssetService.home → AssetService.getState → 正式 Repository → stock.wechat.v1 → 空`

修复后：

`Drawer 导入数据库 → action=import → home.chooseFormalCsv → await chooseCsvText → chooseMessageFile → readFile(utf8) success → FormalCsvImportService.preview → 既有 VerificationService.prepareCsv / CSV parser / 完整校验 → 首页显示四表预览、名称、警告、替换提示 → 用户 Modal 明确确认正式区 → commitCsvImport → “正在导入…” → await csvImport.commit(true) → 正式 Repository.transaction → 原 SnapshotStorage.saveState → setStorageSync(stock.wechat.v1) → await 正式 Repository.loadState → 强制一致性校验 → home.reload → UiAssetService.home 从同正式 Repository 读取并生成 ViewModel → 成功提示`

正式 namespace：`stock.wechat.v1`；实际主 key 相同，备份 key `stock.wechat.v1.backup`。

验证 namespace：`stock.wechat.phase1.verify`；实际主 key 相同，备份 key `stock.wechat.phase1.verify.backup`。未合并两区、未自动迁移验证数据。

`services/storage-namespaces.ts` 复用已有 SNAPSHOT_KEY 定义正式常量，集中定义验证常量；生产页面与 Context 不再重复手写验证 namespace。Context 只使用一个正式 Repository，正式文件导入与首页都使用该实例。原开发验收页、迁移入口继续保留。

## 修复与回读判定

1. 正式 Drawer 入口直接选择真实 CSV，预览不写数据；取消、文件读取失败、无效 CSV、过期预览都不覆盖正式区。
2. 新 FormalCsvImportService 持有内部候选快照与正式区完整指纹；确认后保持原四表替换、版本增长、上一版备份语义。页面和服务都有重复提交保护。
3. 提交后重新读取正式 Repository，校验合法 AppState、schemaVersion、revision、四表数量/全部 ID/全部行内容、nextIds、可见资产和有效持仓资产数量。完整行比较覆盖 dr/archived、关联和原始浮点，不修改任何数据或业务公式。
4. 回读错误/丢写/相同数量但内容错误均失败，不能显示成功。已提交但回读失败明确说明“已提交，但正式区回读未通过”，不会自动覆盖或回滚可能已发生的新数据。
5. 正式回读通过后立即首页 reload；首页读失败也禁止成功提示。onLoad/onShow/下拉/导航刷新均重新读取，导入不依赖多次手动刷新。
6. 原 VerifiedTransferService 增加强制正式回读；VerificationService 增加同样的比较并显示实际目标 namespace。验证页增加“不会导入正式首页”的明确说明。

核心 Storage 保持同步接口。文件选择/读取为 Promise，完整 await；页面等待提交、回读与首页刷新后才 showToast。自动化还验证延迟的异步提交桥在写入完成前不会 resolve 成功；没有将未完成的异步微信 callback 当成同步 StorageAdapter 接入。

## 临时、可控日志

`services/import-debug.ts` 默认开启本次诊断；可调用 `setImportDebugLogging(false)` 关闭，或真机稳定后把该文件初始 enabled 改为 false。无需清空 Storage 或改业务配置。

- `[CSV_IMPORT] file`：source、fileName、fileSize、targetNamespace。
- `parse`：parseStatus、validationStatus；parser 与完整校验共用既有入口。
- `beforeImport` / `parsed`：schemaVersion、assetCount、buyCount、sellCount、parameterCount。
- `commit`：started、success；出错 success=false。
- `readback`：namespace、schemaVersion、四表数量、validationStatus；失败不会后续提示成功。
- `[HOME_LOAD]`：namespace、assetCount，来自正式首页刚读取的 ViewModel。

日志不输出 CSV、临时文件路径、资产名称/详情、交易价格/数量、收益或完整 AppState。文件名仅作为用户要求的来源信息。

## 自动化与审计

| 检查 | 结果 |
|---|---|
| npm run typecheck | TypeScript strict PASS |
| npm test | 原 120 / 120 PASS |
| npm run test:acceptance | 原 18 / 18 PASS |
| npm run test:ui | 原 41 + 6 = 47 / 47 PASS |
| npm run test:csv-import | 新 18 / 18 PASS |
| tools/check-ui-resources.py | PASS，4 routes、7 WXML |
| Flutter 原项目 | 修改 0、新增 0、删除 0；Git 状态不变 |
| 冻结核心 | 14 文件全部 hash 不变，修改 0 |

新增测试涵盖用户要求的九类场景及回读内容错误、过期预览、验证迁移丢写、验证页丢写、文件回调延迟、取消/错误 CSV、实际 Drawer 接线、首页刷新失败、日志关闭/内容限制。测试使用既有 Flutter oracle 生成的两资产夹具，**不把它冒充为用户 42 买入/22 卖出的真实文件**。

真实 CSV 的用户已确认基线继续作为真机复测目标：assetCount 2、visibleAssetCount 2、holdingAssetCount 2、buyRecordCount 42、activeBuyRecordCount 20、sellRecordCount 22、activeSellRecordCount 21、clearedAssetCount 0、totalHoldingQuantity 37400、holdingCost 56388.4、realizedProfit 1197.0999999999998、warnings/rejectionReasons []。本轮环境没有该 CSV 文件，未重新宣称这份真实文件已通过真机导入。

测试证据：`csv-import-bugfix-tests.json`、`test-results.json`、`phase15-test-results.json`、`phase2a-test-results.json`、`phase2ar-ui-test-results.json`、`phase2a-resource-check.json`。

审计证据：`csv-import-bugfix-baseline.json`、`csv-import-bugfix-safety-audit.json`。额外保护层中四项有意修改：UI Context、VerificationService、VerifiedTransferService、文件读取 helper；均属于本次授权的导入接线/校验。Core AssetService、Repository、Storage、CSV parser、Domain 不变。

## 真机调试证据边界

已使用 computer-use 技能尝试读取微信开发者工具。首轮 frame capture 超时；恢复发现窗口最小化，激活后再次窗口截图仍超时，未取得实际 Console 或手机画面。没有通过 Computer Use 执行上传、发布、审核、清 Storage 或删除资产；没有宣称微信实际编译或真机 PASS。

状态：**READY FOR TRUE DEVICE RETEST**。退出重开持久化：**PENDING MANUAL CONFIRMATION**。

## 用户真机复测

1. 重新预览/真机调试，记录首页当前状态；不要清空正式 Storage。
2. Drawer → 导入数据库，选择真实 `database_data.csv`。
3. 预览应显示资产 2、买入 42、卖出 22，参数数量与原 CSV 一致；检查名称及警告。
4. 明确确认导入正式区，等待“正在导入…”完成。
5. 首页应立即出现“中证红利ETF”“自由现金流”，无需再次导入或多次刷新。
6. 完全退出小程序再进入，两资产仍存在；确认后才能更新持久化状态。

Console 预期：

```text
[CSV_IMPORT] file ... targetNamespace: stock.wechat.v1
[CSV_IMPORT] parsed ... assetCount: 2, buyCount: 42, sellCount: 22
[CSV_IMPORT] commit ... started: true
[CSV_IMPORT] commit ... success: true
[CSV_IMPORT] readback ... namespace: stock.wechat.v1, assetCount: 2, buyCount: 42, sellCount: 22
[CSV_IMPORT] readback ... validationStatus: success
[HOME_LOAD] ... namespace: stock.wechat.v1, assetCount: 2
```

若失败，保留用户可理解的错误和以上计数日志用于定位；不发送完整 CSV 或金融数据日志。

## 修改文件

既有代码：`pages/home/index.ts` / `.wxml`、`components/flutter-drawer/index.wxml`、`pages/verify/index.ts` / `.wxml`、`services/ui-context.ts`、`services/verification-service.ts`、`services/verified-transfer-service.ts`、`utils/verification-file.ts`、`package.json`。

新增代码：`services/formal-csv-import-service.ts`、`services/import-readback.ts`、`services/import-debug.ts`、`services/storage-namespaces.ts`、`tests/csv-import-bugfix.cjs`。

新增工具/文档：`tools/csv-import-bugfix-audit.cjs`、本报告、审计基线/结果、Bugfix 测试结果。完整清单见审计 JSON；原测试内容没有修改。

修复完成后停止，不进入 Phase 2B。
