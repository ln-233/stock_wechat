# Flutter → WeChat Migration Completion Audit

## 2026-10-04 Batch01批准差异更新

本文件主体是2026-10-03迁移审计的历史快照，旧百分比/358测试/批准UI结论不代表本批新视觉已验收。本批实现见 [Batch01报告](G:/Project/stock_wechat/docs/ui-optimization-batch-01-report.md)，当前自动化413 PASS / 0 FAIL、strict PASS；新截图PENDING。

**USER APPROVED DEVIATION / INTENTIONAL PLATFORM / PRODUCT DEVIATION**：Home Refresh隐藏、Detail Star隐藏、Add Search删除、Cleared chevron与逐卡副标题删除、Detail history入口改查看卖出记录/买入数量仅holding header、Home Summary变页面内四项Filter、Duplicate Name UI Guard、普通模式开发验收/空应用占位隔离。后续不得把这些与Flutter不同的位置当作Bug恢复。

名称唯一约束仅普通UI create/rename，CSV/Repository/Domain仍表达重复资产；已有重复未合并。重复Modal确认仅只读首次Detail入口0write，常规入口重算和正常交易保持。CSV导入整体恢复与Flutter合并差异、CSV Export缺失、Detail empty CTA仍保持原审计事实；本批没有重算完整迁移百分比或进入Phase2D。

审计日期：2026-10-03。方式：源码、既有自动化结果、阶段报告和用户已批准验收记录的静态审计。没有使用 Computer Use，没有重新运行测试，没有进入 Phase 2D。

结论：交易核心已迁移；尚不能宣称整个 Flutter 功能迁移完成。CSV Export 是明确缺失功能；正式 CSV 导入的整体恢复策略与 Flutter 的合并策略不同；详情空态的原版快捷买入按钮尚未还原。这些发现不撤销 Phase 2A / 2B / 2C 的既有验收，也不授权调整已批准 UI。

| 指标 | 结果 | 计算口径 |
|---|---|---|
| Overall Completion | **95.2%** | 功能矩阵中42项适用功能，39项完整/平台替代、2项部分、1项缺失：(39 + 2×0.5) / 42 |
| Core Business Completion | **100%** | F02、F03、F04–F26、F41，共26项交易/查询/精度功能完整；不包含文件导入导出与纯视觉入口 |
| UI Completion | **96.2%** | F01、F02、F03、F04、F07、F20、F24、F27、F29、F43–F46，共13项，12项完整/平台替代、空态1项部分 |
| Data Migration Completion | **87.5%** | F31、F32、F38、F39，共4项：完整恢复、字段映射、旧格式兼容完整，既有库合并接线部分完成 |
| Testing Coverage | **358 PASS / 0 FAIL；strict PASS，保留既有结果** | Business120、Acceptance18、UI47、CSV18、Phase2B72、Phase2C67、UI System16；不是行覆盖率或真机覆盖率 |
| Approved UI Baseline | **PASS WITH ACCEPTABLE PLATFORM DIFFERENCES** | 用户批准状态保持；UI百分比衡量源码功能/入口对应，不是像素相似度或推翻截图验收 |
| Final Recommendation | **READY FOR PHASE 2D PLANNING** | 推荐 Option A：CSV Export & Release Cleanup，先明确导入策略；本轮不编码 |

计分是功能项等权的迁移清单指标，不是性能、可靠性或测试覆盖率。COMPLETE / PLATFORM REPLACED = 1，PARTIAL = 0.5，MISSING = 0；INTENTIONALLY DEFERRED / NOT APPLICABLE不计入分母。各维度存在重叠，不能将四个百分比相加。全部功能ID、分母和计算结果见 [静态证据](G:/Project/stock_wechat/docs/migration-audit-evidence.json)。

## 审计来源与证据边界

Flutter `lib/` 实际只有以下7个 Dart 文件，全部纳入；没有遗漏额外业务 Dart 文件：

- [main.dart](E:/IDEA/Project/stock/lib/main.dart)：启动、Home、Drawer、名称修改/删除、详情进入重算与导航。
- [database_helper.dart](E:/IDEA/Project/stock/lib/data/database_helper.dart)：SQLite四表、升级、查询、软删除、CSV导出/导入。
- [utils.dart](E:/IDEA/Project/stock/lib/data/utils.dart)：原播种/收割价格公式。
- [add_stock.dart](E:/IDEA/Project/stock/lib/page/add_stock.dart)：名称输入、创建资产及默认参数。
- [stock_transaction_record.dart](E:/IDEA/Project/stock/lib/page/stock_transaction_record.dart)：持仓详情、买入、卖出、分红、参数、删除持仓和空态。
- [stock_history_record.dart](E:/IDEA/Project/stock/lib/page/stock_history_record.dart)：历史成本快照、收益、撤回。
- [cleared_assets.dart](E:/IDEA/Project/stock/lib/page/cleared_assets.dart)：清仓列表与返回历史。

微信当前正式实现的核对入口：

| 层 | 当前来源 |
|---|---|
| 页面 | [Home](G:/Project/stock_wechat/miniprogram/pages/home/index.ts)、[Add](G:/Project/stock_wechat/miniprogram/pages/add-asset/index.ts)、[Detail](G:/Project/stock_wechat/miniprogram/pages/asset-detail/index.ts)、[History](G:/Project/stock_wechat/miniprogram/pages/sell-history/index.ts)、[Cleared](G:/Project/stock_wechat/miniprogram/pages/cleared-assets/index.ts)、[Verify](G:/Project/stock_wechat/miniprogram/pages/verify/index.ts)，对应 WXML/WXSS/JSON |
| 原生组件 | [flutter-nav](G:/Project/stock_wechat/miniprogram/components/flutter-nav/index.ts)、[flutter-drawer](G:/Project/stock_wechat/miniprogram/components/flutter-drawer/index.ts)、[asset-card](G:/Project/stock_wechat/miniprogram/components/asset-card/index.ts)、[app-icon](G:/Project/stock_wechat/miniprogram/components/app-icon/index.ts)及各自定义/依赖 |
| 业务与查询 | [operations](G:/Project/stock_wechat/miniprogram/domain/operations.ts)、[queries](G:/Project/stock_wechat/miniprogram/domain/queries.ts)、[prices](G:/Project/stock_wechat/miniprogram/domain/prices.ts)、[AssetService](G:/Project/stock_wechat/miniprogram/services/asset-service.ts) |
| 持久化与字段 | [models](G:/Project/stock_wechat/miniprogram/models/state.ts)、[validate](G:/Project/stock_wechat/miniprogram/models/validate.ts)、[Repository](G:/Project/stock_wechat/miniprogram/repositories/asset-repository.ts)、[Snapshot](G:/Project/stock_wechat/miniprogram/storage/snapshot.ts)、[adapter](G:/Project/stock_wechat/miniprogram/storage/adapter.ts)、[migrations](G:/Project/stock_wechat/miniprogram/storage/migrations.ts) |
| CSV | [parser/fieldMap](G:/Project/stock_wechat/miniprogram/utils/flutter-csv.ts)、[formal import](G:/Project/stock_wechat/miniprogram/services/formal-csv-import-service.ts)、[verification](G:/Project/stock_wechat/miniprogram/services/verification-service.ts)、[readback](G:/Project/stock_wechat/miniprogram/services/import-readback.ts)、[file chooser](G:/Project/stock_wechat/miniprogram/utils/verification-file.ts)、[verified transfer](G:/Project/stock_wechat/miniprogram/services/verified-transfer-service.ts) |
| 展示/接线 | [Home VM](G:/Project/stock_wechat/miniprogram/view-model/home.ts)、[Detail VM](G:/Project/stock_wechat/miniprogram/view-model/detail.ts)、[History VM](G:/Project/stock_wechat/miniprogram/view-model/history.ts)、[UiAsset](G:/Project/stock_wechat/miniprogram/services/ui-asset-service.ts)、[UiDetail](G:/Project/stock_wechat/miniprogram/services/ui-detail-service.ts)、[UiHistory](G:/Project/stock_wechat/miniprogram/services/ui-history-service.ts)、[UI context](G:/Project/stock_wechat/miniprogram/services/ui-context.ts)、[forms](G:/Project/stock_wechat/miniprogram/ui-adapter/operation-form.ts)、[date](G:/Project/stock_wechat/miniprogram/utils/date.ts)、[price format](G:/Project/stock_wechat/miniprogram/utils/format.ts)、[display format](G:/Project/stock_wechat/miniprogram/formatters/display.ts) |
| 约束 | [UI_SPEC](G:/Project/stock_wechat/docs/UI_SPEC.md)、[ICON_MAP](G:/Project/stock_wechat/docs/ICON_MAP.md)、[icon inventory](G:/Project/stock_wechat/docs/icon-inventory.md)、[component inventory](G:/Project/stock_wechat/docs/component-inventory.md)、[AGENTS](G:/Project/stock_wechat/AGENTS.md) |

阶段报告按时间读取，不把旧待验收文字当作当前状态：[Phase2A原报告](G:/Project/stock_wechat/docs/phase2a-report.md) → [2A真机关闭](G:/Project/stock_wechat/docs/phase2a-final-true-device-acceptance.md)；[2B报告](G:/Project/stock_wechat/docs/phase2b-completion-report.md)及其续验记录；[2C报告](G:/Project/stock_wechat/docs/phase2c-completion-report.md) → [UI最终关闭](G:/Project/stock_wechat/docs/ui-system-consolidation-report.md) → [工程优化](G:/Project/stock_wechat/docs/engineering-optimization-report.md)。当前2C最终结果为COMPLETE，历史报告的334项/自绘菜单不是当前实现。

已批准真机结论来自用户明确确认。三张关键原PNG当前不在工作区；[approval-record.json](G:/Project/stock_wechat/docs/visual/wechat-actual/ui-system-consolidation-01/approval-record.json)记录了此事实，本轮未补造、覆盖或重新生成。旧 `unusable-captures` 不作为证据。2A真实CSV及真机持久化由用户确认；2C撤回/清仓/退出重启的完整业务链证据是模拟器，[回读记录](G:/Project/stock_wechat/docs/phase2c-persistence-results.json)明确 `trueDeviceVerified:false`。不能把三项真机视觉PASS扩大为全部交易场景的真机自动化PASS。

## 完整功能矩阵

下表 Flutter 来源使用上述文件名及真实方法/行号；微信实现指向上表当前模块。状态只使用指定的六种枚举。星标的 `PLATFORM / VISUAL PARITY` 记入差异列，保持状态枚举一致。

| Flutter 功能 | Flutter 来源 | 微信实现 | 状态 | 差异 | 后续动作 |
|---|---|---|---|---|---|
| F01 · Home资产列表与刷新 | main.dart `_loadHomeData` / `fetchData` | Home + Home VM + UiAsset | COMPLETE | 正式Repository读；无样本自动写入；仅展示持仓/关注卡片 | 保持 |
| F02 · 四项资产总览 | main.dart overview；database_helper.dart summaries | queries + Home VM/WXML | COMPLETE | 股票、持仓、关注、清仓计数；仅清仓仍保留总览；不另增原版没有的总金额UI | 保持 |
| F03 · 资产卡汇总与排序 | main.dart StockCard；SQL summaries | asset-card + queries | COMPLETE | active买入条数、数量、加权平均成本、最低收割/播种价；ID排序 | 保持 |
| F04 · 新增资产 | add_stock.dart 保存 | Add + UiAsset.create + createAsset | COMPLETE | trim/非空、允许同名、默认15%/3%；双记录原子提交更稳健 | 保持 |
| F05 · 重命名资产 | main.dart `_showModifyDialog` | Home.saveRename + renameAsset | COMPLETE | trim/非空、更新资产时间；业务输入面板保留 | 保持 |
| F06 · 删除资产 | main.dart `_confirmDelete`；DatabaseHelper.deleteStock | Home.confirmDelete + deleteAsset | COMPLETE | stock/buy/parameter软删除；sell保留；不是归档或物理删除 | 保持 |
| F07 · 持仓详情与有效记录列表 | stock_transaction_record.dart fetch/card | Detail + Detail VM | COMPLETE | 有效买入按播种价排序；交易条数仍为active buy条数 | 保持 |
| F08 · 普通进入详情价格重算 | main.dart:404 `_openTransactionPage` | UiDetail.enter + recalculate | COMPLETE | 仅变动超过1e-6时更新；onShow/刷新仅重读；inspect跳过写回 | 保持 |
| F09 · 参数读取/默认回退 | stock_transaction_record.dart fetch / 参数头 | detailView + Domain参数读取 | COMPLETE | 首条有效参数；缺失回退.15/.97；不凭空插入参数行 | 保持 |
| F10 · 参数修改并重算 | stock_transaction_record.dart:380 参数弹窗 | UiDetail.save + updateParameters | COMPLETE | 两百分比>0且≤100；更新已有同行含软删参数；重算有效持仓 | 保持 |
| F11 · 首次买入 | stock_transaction_record.dart:487 买入弹窗 | buy form + addBuy | COMPLETE | 日期、正价格、正整数数量；新lot及两种价格 | 保持 |
| F12 · 再次买入 | 同首次买入，无合并lot逻辑 | addBuy + 页面reload | COMPLETE | 新增独立lot；不覆盖原买入 | 保持 |
| F13 · 部分卖出 | stock_transaction_record.dart:673 sellStock | sell form + sell | COMPLETE | 指定buy ID、减少余量、保存卖出时成本快照 | 保持 |
| F14 · 全部卖出 | sellStock residual=0分支 | sell + queries | COMPLETE | buy dr=1，stock不归档；多lot全部售完才可能清仓 | 保持 |
| F15 · 超量/非法卖出保护 | stock_transaction_record.dart:345 validator | formNumber + sell | COMPLETE | 1..remaining整数、正价格；错误无半笔记录 | 保持 |
| F16 · 分红 | stock_transaction_record.dart:593 | applyDividend | COMPLETE | 每十份金额/10扣有效lot当前成本；可负成本；日期不落库、历史快照不变 | 不新增分红表或撤回规则 |
| F17 · 播种价 | utils.dart 原公式 | calculatePrices + recalculate | COMPLETE | dropStep × 收割价；计算不按展示三位截断 | 保持 |
| F18 · 收割价 | utils.dart 原公式 | calculatePrices + recalculate | COMPLETE | 0–30天月收益分支，其余按天年化，天数向零截断 | 保持 |
| F19 · 删除单笔持仓 | stock_transaction_record.dart `_confirmDeleteRecord` | Detail.removeBuy + deleteBuy | COMPLETE | 软删除，保留余量与历史；没有原版不存在的编辑买入功能 | 保持 |
| F20 · 卖出历史/日期排序 | stock_history_record.dart fetch/card | History + historyView + sellHistory | COMPLETE | 仅当前资产有效sell；日期文本DESC；平序ID ASC是已冻结确定性补充 | 保持 |
| F21 · 已实现收益与清仓汇总 | SQL summaries；history profit | summarize + history/cleared VM | COMPLETE | 使用sell成本快照；分红后的live成本不重算历史收益 | 保持 |
| F22 · 撤回单笔卖出 | stock_history_record.dart:130 `_recallSellRecord` | UiHistory + rollbackSell | COMPLETE | dr=0买入加回数量；dr=1恢复并设为该笔卖出量；sell软删 | 保持特殊原规则 |
| F23 · 清仓判定 | database_helper.dart getClearedAssetSummaries | clearedAssets | COMPLETE | 有效sell存在且active buy余量SUM=0；排除stock dr/archived | 保持 |
| F24 · 已清仓列表/查看记录 | cleared_assets.dart | Cleared + clearedView + History导航 | COMPLETE | 卖出次数、总数量、收益、最近日期；另增加Drawer快捷入口 | 保持批准图标 |
| F25 · 清仓后恢复持仓 | cleared_assets.dart→History撤回 | rollbackSell + onShow链 | COMPLETE | 经原历史撤回恢复；没有另加“恢复/反归档”业务按钮 | 保持 |
| F26 · 关注中状态 | main.dart/SQL assetStatus | summarize.assetStatus=watching | COMPLETE | 没有持仓/有效卖出的自然状态，非用户收藏 | 保持 |
| F27 · 详情星标视觉 | stock_transaction_record.dart:126 `onPressed:() {}` | flutter-nav.starTap空行为 | COMPLETE | PLATFORM / VISUAL PARITY；空心星保留，零事件/零写入 | 不新增收藏字段 |
| F28 · 收藏/关注开关业务 | Flutter无回调、无数据库字段 | 无收藏字段/服务 | NOT APPLICABLE | 原版仅视觉占位，无业务待移植 | 不开发 |
| F29 · Drawer布局及菜单导航 | main.dart Drawer | flutter-drawer + Home.drawerAction | COMPLETE | Flutter主菜单保留；开发验收区是小程序临时补充 | 发布前处理开发区 |
| F30 · CSV文件选择/读取 | DatabaseHelper.importCsvToDatabase / FilePicker | chooseMessageFile + readFile(utf8) | PLATFORM REPLACED | 微信会话文件选择替代Flutter本地文件选择 | 保留微信原生能力 |
| F31 · 完整四表CSV Restore | database_helper.dart:678；四表备份 | formal import + verification/readback | COMPLETE | 校验→预览→确认→整体恢复→正式回读；更严格拒绝无效关系；真实CSV已用户验收 | 保持已确认恢复模式 |
| F32 · 导入到已有库的合并语义 | database_helper.dart import INSERT OR REPLACE | parser支持base，正式service未传base | PARTIAL | Flutter保留CSV外原记录；当前正式UI替换整个四表；也不接受缺表增量文件 | 下一阶段先决定是否接受差异/需要合并 |
| F33 · CSV Export及实际文件输出 | main.dart:370；database_helper.dart:639 | Drawer仅toast“CSV导出界面尚未迁移” | MISSING | 无CSV serializer、文件保存或用户导出能力；JSON内部API不等价 | Option A规划并实现 |
| F34 · 设置业务 | main.dart const _DrawerMenuCard无onTap | 静态菜单行 | INTENTIONALLY DEFERRED | Flutter没有偏好保存或设置页面 | 不凭空扩展 |
| F35 · 检查更新业务 | main.dart const _DrawerMenuCard无onTap | 静态行“个人测试版” | INTENTIONALLY DEFERRED | Flutter显示版本但没有检查/下载/安装逻辑 | 不开发更新服务 |
| F36 · 关于我们业务 | main.dart const _DrawerMenuCard无onTap | 静态菜单行 | INTENTIONALLY DEFERRED | Flutter没有实际About导航/逻辑 | 保留占位或发布时另定文案 |
| F37 · 本地持久化/启动加载 | SQLite getDatabase/onOpen | wx Storage + Snapshot + Repository | PLATFORM REPLACED | SQLite替换为版本化完整快照；备份、校验、revision；不是直接读取原db文件 | 保留；另规划正式恢复入口 |
| F38 · 四表33字段与关系保真 | SQLite DDL/升级字段 | AppState + fieldMap + validate | COMPLETE | 明确保留隐藏/归档/快照/时间字段；SQLiteV2与AppState schema1不是同一种版本号 | 见字段矩阵 |
| F39 · 旧CSV字段默认值/空表 | _migrateV1ToV2 / _tableColumns | CSV defaults/四表头校验 | COMPLETE | archived=0、时间=''、参数.15/.97；四个空表仍必须有表头 | 保持已冻结输入契约 |
| F40 · 日期保存/文本排序 | 三交易页日期及SQLite排序 | date util + picker + VM | COMPLETE | 新录入yyyy.MM.dd，既有点/横杠保留；TEXT排序而非强改时间排序；时间戳不重格式化 | 保持 |
| F41 · 原始价格精度/展示 | Dart double / _formatPrice | Number + format/display | COMPLETE | 价格三位、参数一位；保存不截断，卖出默认价由三位文字解析，与Flutter一致 | 保持 |
| F42 · 业务/Storage/CSV错误反馈 | Flutter validator/toast/catch | 页面error/formError + services guards | COMPLETE | 失败不伪装成功/空数据；提交后回读失败明确区分 | 原生API边界进一步加固见债务 |
| F43 · 空状态及空态快捷入口 | main.dart EmptyState；Detail:159；History/Cleared空态 | 各页WXML + VM.empty | PARTIAL | Home/History/Cleared有对应内容；Detail仅“暂无持仓记录”，缺原插图/说明/直达买入按钮；FAB仍可买入 | P2可选，需单独授权才调整批准UI |
| F44 · 危险确认/取消 | Flutter自绘删除/撤回确认 | wx.showModal | PLATFORM REPLACED | 原生Modal，取消零提交；Rollback真机PASS | 不重新自绘 |
| F45 · 三点系统菜单 | PopupMenuButton/历史自绘菜单 | wx.showActionSheet | PLATFORM REPLACED | 原生菜单，含系统取消；History深色主题已接受 | 不重新自绘 |
| F46 · 输入/日期/滚动/导航安全区 | TextField/Pickers/ListView/Scaffold | native input/picker/scroll-view + flutter-nav | PLATFORM REPLACED | WXML/WXSS页面视觉；胶囊/字体/系统交互接受差异 | 保持原生、批准基线 |
| F47 · 开发验收/验证区转正式区 | Flutter无对应开发页面 | Verify/transfer/inspect/preview | NOT APPLICABLE | 微信迁移辅助能力；不计作Flutter迁移完成项 | KEEP FOR DEV；发布清理 |

## Drawer 专项与 Star / Follow

| 入口 | Flutter实际实现 | 当前微信行为 | 判断 |
|---|---|---|---|
| 导入数据库 | FilePicker读CSV，逐行INSERT OR REPLACE | 原生选会话文件，校验/预览/确认，四表恢复并正式回读 | 恢复链完整，合并语义有差异 |
| 导出CSV | 权限→目录选择→实际写database_data.csv | 只显示未迁移toast | 明确MISSING，不能因菜单存在算完成 |
| 检查更新 | 无onTap，显示1.12.0 | 无业务回调，个人测试版文案 | 有意不迁移不存在的更新业务 |
| 设置 | 无onTap | 无业务回调 | 同原版占位 |
| 关于我们 | 无onTap | 无业务回调 | 同原版占位 |
| 已清仓资产 | Flutter从Home总览进入，Drawer无此行 | Drawer增加同一个Cleared路由 | 导航扩展，未新增规则 |
| 导入已验证数据 | 无 | 开发区预览/确认搬运四表，源区不变 | 开发辅助，正式发布前隐藏/隔离 |
| CSV导入/开发验收 | 无 | 独立namespace验证页 | 开发辅助，不是正式CSV入口 |

“关注中”是查询推导状态，与空心星无关。Flutter星标没有onPressed逻辑、收藏表或favorite字段；微信starTap同样不触发操作。`star-selected` 图标是统一Icon System的预留配对资源，不表示已实现收藏，也不需要开发收藏。

## CSV Export：真实原行为与下一阶段需求

原版确实支持导出。证据：`main.dart:370`调用权限检查后进入 `database_helper.dart:639 exportDataToCsv`，不能归类为原版占位。

| 项目 | Flutter实际行为 | 下一阶段兼容目标（本轮未实现） |
|---|---|---|
| 导出范围 | 查sqlite_master全部用户表，排除sqlite_sequence/android_metadata；正常数据库为四业务表 | 导出AppState四个完整集合，包括dr=1/archived=1，不能只导出首页可见行 |
| 表排序 | sqlite_master查询无ORDER BY；通常建表顺序stock→buy→parameter→sell，但不作保证 | 明确稳定四表顺序；当前import允许换序 |
| 行排序 | db.query(table)无ORDER BY | 可稳定按ID排序；这是确定性策略，不冒称原版保证 |
| 列/表头 | 非空表用SELECT *首行keys；空表由PRAGMA table_info；字段顺序为实际物理列顺序 | 使用下面33字段规范及原SQL字段名，不输出camelCase |
| 文本格式 | `Table: name` + LF；CSV段内默认CRLF；段尾LF；逗号，必要时双引号、双引号转义 | parser支持混合LF/CRLF、引号、逗号和多行文本；避免手工简单split |
| 编码 | `File.openWrite()`默认UTF-8，不显式写BOM | UTF-8；BOM可选择但不必添加；不能转GBK或按Excel显示格式改价格 |
| 文件名 | 固定database_data.csv | 保留兼容名称；如增加防覆盖命名必须在规划中明确 |
| 保存 | Android权限检查→FilePicker.getDirectoryPath→openWrite；取消toast；同名FileMode.write会截断重写 | 微信沙箱文件生成及可被用户保存/分享的原生文件出口；不能照搬Android目录/权限 |
| 成功/失败 | await sink.close后成功toast；catch显示错误 | 实际文件生成及出口完成状态清晰；取消不误报成功，不影响Storage |
| 精度 | 导出数据库原始数值和字符串，不调用三位展示formatter | 保留Number原始数值、日期原文本、dr/archived/关联；不生成新业务字段 |
| 不导出内容 | 索引、sqlite_sequence、android_metadata | 不导出微信revision/checksum/schemaVersion到Flutter业务列；metadata不属于原CSV33字段 |

编码与CSV默认值已读取本机真实依赖源码核对：`.dart_tool/package_config.json`解析到 `csv-5.1.1`；[csv.dart](C:/Users/admin/AppData/Local/Pub/Cache/hosted/pub.flutter-io.cn/csv-5.1.1/lib/csv.dart:16)的默认分隔符/CRLF，[converter](C:/Users/admin/AppData/Local/Pub/Cache/hosted/pub.flutter-io.cn/csv-5.1.1/lib/list_to_csv_converter.dart:106)的默认构造参数，[Dart File.openWrite](E:/Android/flutter/bin/cache/dart-sdk/lib/io/file.dart:474)的UTF-8/FileMode.write。没有凭记忆假定编码。

新建/正常升级四表规范：

```text
Table: stock_overview
id,stock_name,dr,archived,created_at,updated_at
Table: buy_record
id,overview_id,buy_date,buy_price,sell_price,residual_quantity,next_buy_price,dr,created_at,updated_at
Table: parameter_record
id,overview_id,annual_percentage_rate,drop_step,dr,created_at,updated_at
Table: sell_record
id,overview_id,buy_record_id,sell_date,buy_price,sell_price,sell_quantity,dr,created_at,updated_at
```

兼容性结论：上述有效四表CSV格式与当前微信解析器字段契约对应，空表、表顺序变化、软删和归档均已覆盖。不是任意SQLite导出都保证成功：Flutter额外未知表会被警告跳过；SQLite允许的NULL、坏数值/关系、超JS安全整数、缺表或重复ID输入会整份拒绝。原Flutter导入逐物理行解析，对CSV内嵌换行并不稳健；微信解析器对此更完整。不能承诺未来微信导出任意多行名称可被旧Flutter导入器无损读取，双向兼容需在规划中确定范围。

当前没有生产CSV exporter。测试里的 `csvFor` / `quote` 是fixture生成器，不是用户功能；`SnapshotStorage.exportJson`也没有正式文件导出UI。必须增加四表序列化、原生文件出口、空表/引号/中文/软删/归档/精度 round-trip 验证和实际文件验收，才可关闭F33。本轮没有实现或运行这些未来测试。

### 正式导入的恢复/合并区别

Flutter `importCsvToDatabase` 不清表，用INSERT OR REPLACE逐行写入；CSV外的现有ID继续存在，可接受部分表文件。微信 `importFlutterCsv(csv, base)` 已有按ID替换/追加能力，但 `VerificationService.prepareCsv` 调用时未传base；`FormalCsvImportService.commit`把候选完整四表写入正式区。确认Modal明确告诉用户“替换四表、保留上一版快照”，并非静默合并。

例如已有资产A，CSV只含资产B及四表头：Flutter保留A并导入B；当前正式小程序恢复结果只含B。底层合并测试PASS不证明正式Drawer合并完成。CSV18项的“重复导入仍为明确确认后的四表替换，无追加重复”恰好验证当前恢复契约。两者不是异常记录遗漏；是产品策略差异。

后续先选择：接受当前备份恢复策略并明示差异，或规划正式合并模式及明确冲突/校验规则。不能在本轮把base接入或放宽缺表校验；这些涉及已冻结CSV契约。没有证据证明用户希望把当前已验收恢复功能自动改成合并。

## 数据字段与语义

6 + 10 + 7 + 10 = **33字段，33字段均有映射**。下表集合前缀是AppState实际数组。Match=YES表示字段/有效数据语义对应，不表示SQLite对非法数据的宽容性也要复制。

| Flutter Field | WeChat Field | Semantic Match | Notes |
|---|---|---|---|
| stock_overview.id | stockOverviews.id | YES | 原ID保留；创建使用该表nextIds |
| stock_overview.stock_name | stockOverviews.stockName | YES | 原文本保留；新增/改名trim，允许同名 |
| stock_overview.dr | stockOverviews.dr | YES | 0有效/1软删除，不改成物理删除 |
| stock_overview.archived | stockOverviews.archived | YES | 独立归档标记，列表排除；旧CSV缺失补0 |
| stock_overview.created_at | stockOverviews.createdAt | YES | 原时间字符串/空串，不改写历史精度 |
| stock_overview.updated_at | stockOverviews.updatedAt | YES | 资产操作touch时间；原导入文本保留 |
| buy_record.id | buyRecords.id | YES | lot身份及sell关联目标 |
| buy_record.overview_id | buyRecords.overviewId | YES | 所属资产；验证关系存在 |
| buy_record.buy_date | buyRecords.buyDate | YES | 原买入日期；分红/撤回不覆盖 |
| buy_record.buy_price | buyRecords.buyPrice | YES | 当前单位成本，分红会变；不是永久原始成本 |
| buy_record.sell_price | buyRecords.sellPrice | YES | 存储的收割价，不是已发生卖出价格 |
| buy_record.residual_quantity | buyRecords.residualQuantity | YES | 当前剩余数量；整数；卖出减少/撤回恢复 |
| buy_record.next_buy_price | buyRecords.nextBuyPrice | YES | 存储播种价；没有另造实时行情价 |
| buy_record.dr | buyRecords.dr | YES | 删除或全卖都可为1；不能从dr反推出原因 |
| buy_record.created_at | buyRecords.createdAt | YES | 原文本/旧版空串 |
| buy_record.updated_at | buyRecords.updatedAt | YES | 余量/成本/重算等更新记录时间 |
| parameter_record.id | parameterRecords.id | YES | 原参数行ID；不强制合并重复行 |
| parameter_record.overview_id | parameterRecords.overviewId | YES | 对应资产 |
| parameter_record.annual_percentage_rate | parameterRecords.annualPercentageRate | YES | 存比例.15，界面15.0%；非百分数15 |
| parameter_record.drop_step | parameterRecords.dropStep | YES | 存乘数.97，界面下跌3.0%；非下跌比例.03 |
| parameter_record.dr | parameterRecords.dr | YES | 读取第一有效行；原更新行为覆盖已有同行 |
| parameter_record.created_at | parameterRecords.createdAt | YES | 原文本/旧版空串 |
| parameter_record.updated_at | parameterRecords.updatedAt | YES | 参数更新时间 |
| sell_record.id | sellRecords.id | YES | 单笔历史/撤回身份 |
| sell_record.overview_id | sellRecords.overviewId | YES | 所属资产 |
| sell_record.buy_record_id | sellRecords.buyRecordId | YES | 原lot关联，即使lot已软删仍保留 |
| sell_record.sell_date | sellRecords.sellDate | YES | 原成交日期文本，不强制统一后排序 |
| sell_record.buy_price | sellRecords.buyPrice | YES | 卖出发生时成本快照，后续分红不回写 |
| sell_record.sell_price | sellRecords.sellPrice | YES | 该笔实际卖出单位价 |
| sell_record.sell_quantity | sellRecords.sellQuantity | YES | 该笔卖出数量；撤回不删数量 |
| sell_record.dr | sellRecords.dr | YES | 撤回后1，历史查询只取0 |
| sell_record.created_at | sellRecords.createdAt | YES | 原文本/创建时刻 |
| sell_record.updated_at | sellRecords.updatedAt | YES | 撤回时更新 |

必须保留的解释：

- `cost`不是独立原字段：持仓成本=Σ有效buy.buyPrice×residualQuantity；平均成本=总成本/总余量；清仓时平均成本为0。卖出收益=Σ有效sell.(sellPrice-buyPrice)×sellQuantity。
- 原版没有永久 `original_cost` / `original_quantity` 字段。买入成本被分红改写后，只能从已有卖出快照得到当时成本；微信不得为了“完整”新增原始成本模型。
- 原版没有 `verified`业务列，校验结果/预览状态只属导入服务；没有分红日期表、收藏字段、行情更新时间。createdAt/updatedAt是文本元数据，不是逐笔审计日志。
- SQLite schema version=2，微信AppState schemaVersion=1是各自容器版本；字段对应完整不要求数字相等。未来未知schema会拒绝而不覆盖。
- nextIds/revision为微信元数据；CSV恢复按文件最大ID重建序列，原版sqlite_sequence本就未导出。不能从CSV恢复一个已不在文件里的更大SQLite自增历史。
- SQLite INTEGER范围大于JS安全整数，微信拒绝超安全整数而非损失精度；SQLite NULL/松散类型/坏关联不冒充合法迁移。这些是既有校验契约，真机已通过的是用户有效四表数据。

## 九类行为语义与既有证明

| 场景 | Flutter → 微信语义核对 | 已有证明 |
|---|---|---|
| 首次买入 | 默认参数/输入日期/独立lot/两价格/原精度一致 | Business `Dart ↔ TypeScript buy`、`Flutter SQL ↔ TypeScript buy`；2B“新资产首次买入：日期、原始精度、数量、正式命名空间” |
| 再次买入 | 追加lot，不合并旧lot，汇总按当前余量 | Business `multiple_buy`两oracle；2B“再次买入保留原记录并刷新 detail / home” |
| 部分卖出 | 指定lot扣余量，成本快照，实际价/量保存 | Business `partial_sell`两oracle；2B“部分卖出保留 active lot，历史成本快照和收益一致” |
| 全卖 | buy余量0、dr=1；资产不自动archived | Business `one_lot_full` / `all_cleared`；2B“全部卖出 qty==remaining：dr=1，overview不归档，Domain判定已清仓” |
| 撤回 | dr=0加回、dr=1复活并覆盖余量；选中sale dr=1；不重算成本/价格 | Business `rollback_older_partial_after_full` / `rollback_full` / `rollback_all`两oracle；2C partial/full/multiple/duplicate/stale测试 |
| 分红 | 所有active成本减perTen/10；日期不持久化；允许负成本；卖出快照不变 | Business `dividend`两oracle；2B“分红不改变已经卖出历史的成本和收益”“分红选择日期不会改变价格，基于原买入日期重算” |
| 参数修改 | annual=input/100；drop=1-input/100；更新并重算active；无参数行也用输入重算 | Business `parameters`两oracle、参数缺失测试；2B“参数表单读取正式值，更新两参数并重算全部 active，首页同步” |
| 清仓 | 排除dr/archived，有有效sell，余量SUM=0，不是买入记录数=0 | Business清仓边界；2C `Zero-quantity active buy permits cleared (quantity, not active count)` |
| 恢复持仓 | 清仓→历史撤回→清仓列表移除→Home/Detail onShow回读；无另行恢复业务 | 2C `Two buys fully sold; rollback last restores only that lot/Home`、生命周期链及持久化回读记录 |

Business oracle并非只比页面字符串：`tests/run.cjs`按fieldMap反向映射四表，与 `flutter-expected.json`的Dart快照逐字段对比，同时对照Flutter SQL汇总。夹具保留原源码哈希，当前匹配情况记录在静态证据JSON。本轮仅读取这些证明，没有重新生成oracle或执行测试。

原版两个边界保持：手工删除lot后撤回，dr=1分支按选中sale数量覆盖，不加回旧隐藏余量；较早部分卖出在全卖后撤回，也按相同dr规则处理，不替换成新会计规则。同日历史/同价lot平序、重复参数首行的确定性排序沿用已冻结小程序选择；原Flutter SQL没有完整声明这些平序，不能写成原版保证。

## Approved Differences

| 项目 | 已接受的平台实现 | 后续约束 |
|---|---|---|
| 胶囊与顶部导航 | flutter-nav读取胶囊/状态栏尺寸，原生按钮，长标题省略 | 不隐藏胶囊或用整页图片模拟Flutter |
| ActionSheet | wx.showActionSheet；深色微信/系统主题已用户接受 | 所有三点系统菜单保持原生；不补画自绘Popover |
| 危险Modal | wx.showModal，原业务标题/提示/确认取消 | 不恢复自绘系统确认框 |
| 日期 | 原生picker，ISO选择值转换为原点分隔日期保存 | 保持原生日期选择，不改业务日期规则 |
| 输入/键盘 | 原生input，平台软键盘/光标差异；2A用户键盘验收PASS | 不用H5输入模拟 |
| 滚动/安全区 | 原生scroll-view/页面滚动及底部安全区 | 不为Android截图遮挡iPhone安全区 |
| 字体 | 系统字体与栅格化不同 | 不把细微平台字体差异列为待修 |
| 标准图标 | app-icon/TDesign统一语义，特殊Flutter图形KEEP | 不用Unicode/emoji/手写标准SVG或新图标家族 |

Detail简化空态是源码对应差异，单独列F43；不能用“系统字体/安全区差异”掩盖缺少内容，也不能在没有授权时据此重开已批准UI。

## Technical Debt / Release Cleanup

| 项目/来源 | 分类 | 事实、风险与动作 |
|---|---|---|
| import-debug.ts默认enabled=true | REMOVE BEFORE RELEASE | 注释要求真机复验后关闭；生产Home每次读取及导入输出namespace/文件名/计数。未输出CSV内容；开关无生产调用。发布时关闭或明确开发限定 |
| “Phase2B只读验收”编译条件 / inspect=1 | KEEP FOR DEV | Detail禁止重算/提交/删除，History禁止撤回；Home只保存和传递标记，新增、改名、删除、正式导入/transfer未被inspect禁止。不能称全工程只读隔离或安全模式；发布前移除开发条件/入口或限定开发环境 |
| Cleared inspect=1&preview=empty | KEEP FOR DEV | 明示只读预览、不读取正式数据；preview单参数不生效。不是正式空数据证明；发布前去除公开预览入口/限定开发环境 |
| pages/verify及开发Drawer区 | KEEP FOR DEV | 验证区初始化/清空/恢复/业务回归均是开发能力；独立namespace保持，但不应长期暴露给普通用户 |
| verified-transfer-service | KEEP FOR DEV | 迁移期两区搬运，明确预览+确认后可覆盖正式四表；保留测试/文档用途，发布需隔离入口 |
| Storage正式区显式恢复 | SAFE TO KEEP | recoverBackup底层能力与故障测试已存在；正式用户界面没有恢复入口，Verify恢复仅验证区。错误提示“显式恢复”当前不能在普通正式UI直接完成；P1规划受控恢复流程，不宣称已交付正式恢复UI |
| 快照容量与外部备份 | SAFE TO KEEP | encode限制900KiB完整envelope，含payload转义；超限失败保持旧快照。但提示先导出备份，而当前CSV导出缺失。F33闭环能解决外部备份出口；单份本地backup不等价长期外部备份 |
| 快照校验/revision | SAFE TO KEEP | FNV校验用于损坏检测，非加密/身份认证；先写backup再主key，单主key完整提交，不宣称两个key跨写原子或多进程锁。保留现有边界，无证据要求重构 |
| 原生API失败边界 | REMOVE BEFORE RELEASE | History有API fail、重复回调、卸载回调测试；Home/Detail部分ActionSheet/Modal调用没有fail分支，错误可见性未统一覆盖。P1按实际需要补原生取消/失败及卸载边界，不改Domain |
| Detail空态快捷按钮缺失 | SAFE TO KEEP | 买入可从FAB进入，非交易阻断；F43如要求逐入口一致才另授权补齐，不能擅改批准视觉 |
| 17个deprecated标准SVG | SAFE TO KEEP | 当前运行源码0引用，资源仍保留；7个特殊业务SVG实际使用。发布清理可复核零引用后删除旧标准资源，本轮没有删除 |
| Icon语义预留/变体 | SAFE TO KEEP | 29语义/33PNG包含star-selected/delete等预留；不是业务功能。删除须按语义/动态绑定复核，不能因静态字面未命中盲删 |
| 原Home删除confirmColor=#bf3d3d | SAFE TO KEEP | 与统一danger #FF4D67不同的既有常量；批准UI未授权重调，列为规范例外/P2，不做全局替换 |
| Add页面JSON的旧导航标题 | SAFE TO KEEP | navigationBarTitleText实际为“娣诲姞璧勪骇”，UTF-8读取确认不是终端解码假象；navigationStyle=custom，当前可见flutter-nav标题为正确“添加资产”。P2发布配置清理时修正无效旧标题，本轮不改配置 |
| 仅测试使用的导出/格式辅助API | SAFE TO KEEP | Snapshot.exportJson / parseJsonBackup / defaultSellPrice当前无生产调用，既有测试使用。属于未接用户界面的兼容辅助，不等于CSV导出完成；仍在Frozen Core，不能作为普通dead-code清理直接删除 |
| 老阶段报告/描述 | SAFE TO KEEP | phase2a-report仍有placeholder/旧总金额UI/待验收；phase2b-report尾部仍有旧code-complete及“历史未实施”；phase2c-report仍描述自绘菜单/334项；component inventory是整改前。历史内容保留，读者应先看当前UI最终关闭和本审计；后续文档索引标历史 |
| 三张真机PNG归档缺口 | SAFE TO KEEP | 用户验收已完成，本地原图未保存。可归档用户原文件并登记哈希，绝不重新生成或拿旧无效图代替；不因此撤销真机PASS |
| 调试资源/发布配置说明 | REMOVE BEFORE RELEASE | app描述、projectname/package仍有Phase1命名；公开菜单暴露namespace/开发迁移解释。发布准备再收敛文案和可见入口，不影响当前个人测试版业务 |
| 遗留测试资产 | KEEP FOR DEV | 2B/2C证据保留UI_TEST资产；本轮不读取或清理实时Storage。将来仅明确测试资产经备份后受控清理，不把真实数据当测试fixture |

TODO/placeholder扫描没有发现另外一套未接线交易实现；明确生产占位是CSV Export与原版无逻辑的三个静态应用行。没有 `asset-placeholder` 残留注册路由。六条已注册路由均有入口，verify是开发路由，不是无人使用的孤立路由。没有证据将现有共享服务/适配器整体认定为dead code；未引用SVG与预留图标应分别处理。

## 测试覆盖审计

仅保留上轮最终结果，未执行npm命令。完整358个既有名称/结果及报告哈希附于 [migration-audit-evidence.json](G:/Project/stock_wechat/docs/migration-audit-evidence.json)。

| Suite | 既有结果 | 实际覆盖重点 | 来源 |
|---|---|---|---|
| Business | 120 / 120 | Dart四表快照/SQL汇总oracle、公式边界、所有核心命令、字段、CSV、Storage故障/恢复 | [run.cjs](G:/Project/stock_wechat/tests/run.cjs)、[results](G:/Project/stock_wechat/docs/test-results.json) |
| Acceptance | 18 / 18 | CSV预览计数/警告/拒绝、四表→Storage→新Repository、wx文件API模拟、验证页/CLI | [phase15.cjs](G:/Project/stock_wechat/tests/phase15.cjs)、[results](G:/Project/stock_wechat/docs/phase15-test-results.json) |
| UI | 41 + 6 = 47 | Home/创建/改名删除/转正式、导航胶囊回退与Drawer；不是自动像素对比 | [phase2a](G:/Project/stock_wechat/tests/phase2a.cjs)、[phase2ar](G:/Project/stock_wechat/tests/phase2ar.cjs) |
| CSV | 18 / 18 | 正式namespace、异步读取/丢写、正式强回读、替换/过期/取消、Home刷新失败 | [csv-import](G:/Project/stock_wechat/tests/csv-import-bugfix.cjs)、[results](G:/Project/stock_wechat/docs/csv-import-bugfix-tests.json) |
| Phase2B | 72 / 72 | Detail四表单、格式、输入边界/故障、防重复、详情进入/生命周期、星标零写 | [phase2b.cjs](G:/Project/stock_wechat/tests/phase2b.cjs)、[results](G:/Project/stock_wechat/docs/phase2b-test-results.json) |
| Phase2C | 67 / 67 | history/rollback/cleared、ownership/revision、防重入、原生ActionSheet/Modal及失效callback | [phase2c.cjs](G:/Project/stock_wechat/tests/phase2c.cjs)、[results](G:/Project/stock_wechat/docs/phase2c-test-results.json) |
| UI System | 16 / 16 | 统一Icon、官方源哈希、PNG尺寸、依赖声明、无文字/emoji/SVG绕过、策略负例 | [ui-system.cjs](G:/Project/stock_wechat/tests/ui-system.cjs)、[results](G:/Project/stock_wechat/docs/ui-system-test-results.json) |
| TypeScript strict | PASS | 既有最新配置后tsc --noEmit | [typecheck log](G:/Project/stock_wechat/docs/engineering-automation-typecheck.log) |

逐功能覆盖索引：

| 功能ID | 已有具体测试/证明 | 未覆盖边界 |
|---|---|---|
| F01–F03 Home/总览/card | UI“首页字段与现有 Domain 汇总一致”“首页卡片按 ID 排序，仅包含持仓和关注资产”“仅清仓时保留总览，显示暂无当前资产”；Business SQL各stage | 任意字体/系统像素差异靠已批准视觉，不是测试覆盖率 |
| F04创建 | UI“添加保存 trim 名称、默认参数、成功反馈和返回”“同名资产沿用 Flutter 允许规则，各自参数独立”“添加导航失败后只重试返回，不重复保存” | 无新业务缺口 |
| F05改名/F06删除 | Business rename/delete_asset两oracle；UI“改名空值拒绝，成功刷新，隐藏资产阻止改名”“删除取消不写入，确认隐藏资产并刷新首页” | Home原生API fail/卸载回调未如History全面测试 |
| F07–F10详情/参数 | 2B“详情 count 为active买入数量，排序播种ASC并列ID，与日期无关”“首次进入价格变化只提交一次；再次进入/读取不重复写”“详情参数缺失使用冻结默认值，读取不插入参数”；参数oracle/故障测试 | 日期推进重算有固定clock证明，非当前真机重新验收 |
| F11–F18买卖/分红/价格 | 九场景表；2B买卖输入矩阵、主快照/备份失败、分红/参数持久化；Business0/30/31/365/-1/-365日、负半天 | 交易表单四类真机视觉/所有设备输入组合无自动证明，不伪称覆盖 |
| F19删lot | Business delete_buy；2B“删除买入软隐藏，菜单不提供编辑，保留历史”“提交中防重入，删除取消无写，确认只删除指定buy ID” | 无买入编辑能力，原版也没有 |
| F20–F25历史/收益/撤回/清仓/恢复 | 2C过滤/精度/排序、partial/full/multiple rollback、零余量active buy、清仓→恢复、onShow全链；既有模拟器E2E与重启回读 | 真机原生视觉已用户PASS；九场景完整真机E2E尚无逐项证据 |
| F26关注/F27星标 | Business“默认参数/状态 watching”；2B“导航星标不产生任何事件或Storage写，320/430宽度避让” | 收藏业务不适用，不新增测试伪造需求 |
| F29Drawer/F30文件入口 | UI A-R“汉堡侧栏开关及 CSV 验收/导出入口保持原接线”；CSV“Drawer正式导入接线：实际菜单import事件选择文件，不进入验证页”；Acceptance真实wx选文件API模拟 | 导出入口测试仅证明toast/路由，不是CSV文件生成 |
| F31 Restore/F38字段/F39旧CSV | Business四表多行/软删/归档/关系/BOM/旧元数据/空表/33字段测试；Acceptance完整新Repository回读；CSV静默丢写/数量相同内容不同必须失败 | 真实文件原内容未在此审计重读；以既有用户验收为证 |
| F32合并 | Business“CSV 合并遵循相同 ID 替换及追加”只测parser(base)；CSV“重复导入仍为明确确认后的四表替换，无追加重复”测正式恢复 | 正式UI合并模式未接线/未覆盖；部分表增量不在冻结契约内 |
| F33导出 | 无生产实现，无生产导出测试 | serializer→文件→保存/分享→重导入全链未覆盖 |
| F37持久化/恢复 | Business“所有字段重启持久化，无缓存依赖”、主/备份失败、revision、损坏/容量/未来schema、JSON恢复；2A用户重启PASS，2C模拟器一致快照 | 正式用户恢复备份UI没有实现/没有测试；内存新上下文不能单独冒充真机重启 |
| F40日期/F41精度 | Business TEXT混合格式排序/Dart三位边界；2B“页面表单字段局部更新，日期picker保存点分隔，未提交不写” | CSV双向字节完全相同不是既有目标；未来导出须另测 |
| F42错误/F43空态 | UI损坏快照不假空态；2B空持仓/非法资产，2CHistory0/Cleared0/preview隔离 | Detail原空态插图/说明/快捷CTA未恢复；测试只证明空态/0条，不证明逐控件一致 |
| F44–F46原生交互/Icon | 2C8项新增native边界；UI System16；导航320/375/430、fallback | 系统权限/主题/文件出口需实际平台验收，静态/API mock不替代设备 |

未覆盖的用户可见功能集中在：生产CSV Export、正式导入的Flutter合并模式、正式备份恢复入口、Detail原空态快捷CTA，以及Home/Detail原生系统API异常/卸载边界。前三项分别是缺失功能、策略差异、小程序发布硬化能力；不是358项失败或要求当场增加业务规则。更新/设置/关于/收藏无原业务，不能当作遗漏的自动化。

## 工程代码质量（只检查，不修改）

| 检查 | 当前结论 | 依据与边界 |
|---|---|---|
| JS Minification | ENABLED | project.config.json setting.minified=true；private无覆盖 |
| Required Components Lazy Loading | ENABLED | app.json lazyCodeLoading=requiredComponents；既有工具实际Console确认true，基础库3.17.3 |
| WXML Minification | UNCHANGED / ENABLED | minifyWXML=true |
| WXSS Minification | UNCHANGED / ENABLED | minifyWXSS=true |
| 路由/组件 | 6页、4个标准Component；依赖路径存在 | 所有usingComponents静态复核；无全局注册；nav/drawer/card依赖统一app-icon；verify不消费这四组件 |
| runtime npm | 0 | package无dependencies；miniprogramRoot=miniprogram/，无miniprogram_npm；未引入UI框架/Flutter Runtime/WebView整页/Canvas整页 |
| dev dependencies | 4项均有用途 | typescript用于strict/test编译；miniprogram-api-typings用于原生类型；tdesign-icons-svg与@resvg/resvg-js用于离线icon构建；不当作runtime包 |
| Icon build resources | 29语义、33PNG，88,476 bytes；192×192；MIT保留 | 构建工具是离线开发能力；当前只拷贝选定子集，不将全部npm资源打入小程序 |
| 旧SVG | 24个总5,414 bytes；7使用、17零运行引用 | 7个业务特殊图形仍保留；弃用标准SVG可后续受控删除 |
| bundle敏感项 | 源码目录245,092 bytes，无单文件>200KiB | 是源文件实测，不是上传包压缩大小；verify及其回归辅助在miniprogramRoot内，按需注入不等于从包中删除 |
| packOptions | ignore/include均空 | docs/tests/tools/node_modules在miniprogramRoot外；开发页/旧SVG在root内，当前无发布排除策略 |
| 代码质量重新扫描 | 尚无最新PASS证据 | 前轮配置与最小编译已确认；开发者工具“代码质量→重新扫描”的两个最终结果仍需用户提供，不能以配置启用冒称扫描通过 |

Flutter pubspec中dio/open_file/path_provider/clipboard在当前7个lib文件中无实际引用；原工程只读，不清理其依赖，也不因它们存在发明云端/更新/网络业务。微信四个开发依赖均被构建或类型检查使用，没有证据需要删除。没有运行npm安装、icon重建或开发者工具构建npm。

## Gap List

### P0 — 完成原版功能迁移必须补齐

1. **F33 CSV Export**：包含完整四表/33字段/隐藏归档数据、原精度、实际文件和用户可用出口，以及取消/错误反馈、空表/转义/再导入测试。当前个人测试版交易不是因此不能运行，但若目标是原版完整迁移，不能绕过这个实际已有功能。

未发现另一项有证据的P0交易阻断；本轮为静态审计，不作无条件零风险承诺。

### P1 — 建议补齐/发布前决定

1. **F32导入策略决定**：明确接受已验收整体Restore，还是要求Flutter合并。若接受，记录有意差异；若要求，先规划冲突/既有数据保留与新测试，再经授权接线。不盲改冻结parser。
2. **Release Cleanup**：关闭生产诊断日志，隔离Verify/transfer/inspect/preview及自定义编译验收条件；尤其不能将Home inspect误当全局只读。
3. **Release Hardening**：普通正式区的可用备份恢复操作/错误指引；Home/Detail原生API失败及callback生命周期；仅使用现有Storage能力，不重构Domain。
4. **发布证据补齐**：取得工程质量重新扫描结果；未来文件导出在微信实际出口验收。九场景真机端到端如用于长期发布承诺，应补明确测试资产记录，不能把本轮视觉PASS转述为完整E2E。

### P2 — 可选，需独立授权

1. F43详情原空态说明/图形/直达买入CTA：交易仍可完成，当前批准视觉保持；只有明确要求逐入口还原才做。
2. 再核对动态引用后删除17旧SVG；复核预留图标是否继续保留。清理字节量小，不为压缩重构Icon System。
3. 标注历史阶段文档、收敛Phase1命名/公开说明；登记现有颜色规范例外；发布配置清理时修正Add JSON的旧乱码标题，当前自定义可见标题正常。
4. 将用户原始三张真机PNG归档并保存哈希；不得重生成，不替换批准证据。

### DEFER — 不建议现在做

收藏/关注开关、更新检查服务、设置偏好、About业务页面、分红流水/撤回、原始成本新字段、买入编辑、归档切换、云/Server、行情同步、大型UI框架、已批准UI重设计。原版无相应实际逻辑，或已超出迁移范围。

## Recommended Next Phase

| 选项 | 判断 |
|---|---|
| Option A：Phase 2D — CSV Export & Release Cleanup | **推荐**。补唯一完整缺失的原版业务功能；先明确F32恢复/合并差异；适量纳入发布入口/日志清理与恢复指引 |
| Option B：Phase 2D — Release Hardening | 单独做不能关闭真实CSV导出缺口；适合作为A的有限子范围，不扩为新业务 |
| Option C：Migration Complete | 当前不适用：F33明确MISSING，F32/F43仍为部分对应 |

建议规划边界：CSV导出及其已有字段格式、原生文件出口、导入策略书面决定、必要开发能力发布隔离、对应有意义回归及实际文件验收。继续遵循现有UI_SPEC/ICON_MAP/AGENTS、原生系统交互、Frozen Core和Flutter只读约束；不得借发布清理扩展交易规则。

**Final Recommendation：READY FOR PHASE 2D PLANNING。** 本轮停止；等待用户决定范围，不开始Phase 2D编码。

## 本轮修改与安全记录

只新增docs内本报告、静态证据/范围/安全JSON及两个审计辅助脚本。脚本读取项目与已有报告，只把清单写到新项目docs；没有执行业务测试、写入Storage或调用设备API。

审计前记录Flutter7175文件与微信docs外176文件SHA-256。最终结果见 [migration-audit-safety.json](G:/Project/stock_wechat/docs/migration-audit-safety.json)；最新工程优化后生产文件同时与既有ui-system-closure-scope比较。

Business Logic Modified：**0**；Frozen Core Modified：**0**；UI Modified：**0**；Project Configuration Modified：**0**；Flutter Original Modified：**0**。Automation：**保留358 PASS / 0 FAIL；TypeScript strict PASS，未重跑**。Computer Use：**NONE**。

## UX Addendum实施补充（2026-10-04）

OPT-017/018/019只调整Typography aliases、Drawer motion、Loading presentation，旧基准字号/字重/行高/字体解析值保持。当前443 PASS / 0 FAIL、strict PASS，业务/Flutter/冻结服务0修改，动效/无闪屏仍待真机。原迁移百分比为历史审计，不重算；Phase2D未开始。详见docs/ux-polish-report.md。
