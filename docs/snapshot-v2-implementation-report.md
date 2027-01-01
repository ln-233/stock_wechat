# Snapshot V2 实现报告

日期：2026-10-04。授权依据：用户明确批准 **IMPLEMENT SNAPSHOT V2** 和四份既有设计。状态：**PHASE 2D-B SNAPSHOT V2 IMPLEMENTATION COMPLETE**。本状态指代码、自动化与文档完成；V2 微信真机迁移／恢复验收仍待用户执行。Phase 2D-A 六项真机 PASS 保留，不扩展为 V2 真机 PASS。Computer Use：NONE。

## 实现与接线

| 设计职责 | 实现文件（相对项目根目录） |
|---|---|
| Store 接口、完整 publish token、不可变 receipt、共享写门禁、类型化结果 | `miniprogram/storage/snapshot-state-store.ts` |
| 纯 SHA-256、canonical、slot／pointer schema 和 integrity | `miniprogram/storage/snapshot-v2-codec.ts` |
| 原文盘点、冻结 V1 decoder、迁移种子与 provenance | `miniprogram/storage/snapshot-v2-migration.ts` |
| 启动／恢复证据判定、高水位、冲突、只读候选 | `miniprogram/storage/snapshot-v2-reconcile.ts` |
| 唯一 publisher、双槽、migration、restore、显式恢复、容量预检 | `miniprogram/storage/snapshot-v2-store.ts` |
| 只读预览、确认／取消、外部 CSV RAM 候选、UI 状态 | `miniprogram/services/snapshot-recovery-service.ts` |

仅解冻 AssetRepository：原 transaction 优先调用 V2 Store，新增发布前专用 validator 接口；真实 V1 原事务分支保留。旧 SnapshotStorage、Domain、模型、关系校验、CSV parser／serializer 均未修改。业务 `schemaVersion=1` 保持不变。

ui-context 的正式生产 Context 默认且始终使用 V2；verify namespace 继续使用 V1。App onLaunch 先启动盘点／迁移门禁。Formal CSV Import 和 developer verified transfer 使用相同 publisher，专业回读条件在 inactive candidate 发布前执行，成功采用已验证 receipt，不再增加一次服务层 post-success Storage read 来制造提交不确定窗口。

Home、Add、Detail、Sell History 增加必要的只读状态；Domain 仍由门禁强制保护，不能仅依赖 disabled 按钮。只读 Detail 入口不触发原隐式重算；正常入口业务规则保持。Data Safety 增加重新核对、恢复上一版本、明确选择合法槽、旧版 previous 和外部 CSV 恢复入口，沿用 native ActionSheet／Modal／picker。未更改 WXSS、布局体系、图标、字体、Drawer、分享 direct TAP 或取消分类。

## 物理 key 与数据格式

| Key | 用途 |
|---|---|
| `stock.wechat.state.slotA` | 完整 V2 slot A |
| `stock.wechat.state.slotB` | 完整 V2 slot B |
| `stock.wechat.state.manifest` | 当前正式发布引用 |
| `stock.wechat.state.manifest.previous` | 小型 Recovery Anchor |
| `stock.wechat.v1`、`stock.wechat.v1.backup` | Legacy 原文，长期保留，不覆盖／删除 |

V2 Store.key 继续是逻辑正式 namespace `stock.wechat.v1`，实际业务写只落在四个 V2 key。没有第三完整槽、WAL、journal、cleanup、第五个迁移标记。UI preference 和 verify namespace 不属于正式 snapshot。

Slot 包含 format、codecVersion、generation、parent token、完整 State payload、stateChecksum、recordChecksum；指针包含版本、引用种类、slot、g/r、完整 checksum、高水位、integrity 与可选迁移 provenance。摘要计算排序对象 key，保留数组和原字符串；实际 payload JSON 保持原 key／数组顺序，避免破坏现有全字段 CSV 比较。未知 schema／字段／格式、错误关系、非 JSON 值、安全整数溢出均拒绝；未支持版本保持只读，不自动覆盖。

## 发布安全与恢复

正常提交：共享 gate → 读完整库存和合法 head → 在 clone 上运行原 Domain → g/r+1 → 容量／schema／checksum 验证 → anchor 复制旧已发布 head 并回读 → inactive 写入及完整回读／专业 validator → 最后重查旧 active/head token → 唯一 head publish → 回读 head 与新 active → immutable SUCCESS receipt。

candidate 始终不覆盖受保护 active。head set 尝试之前的故障为 FAILED_BEFORE_PUBLISH；它不承诺 inactive／anchor 零写入。head set 一经尝试，throw、torn、persist-then-throw、随后回读失败或不一致全部为 PUBLISH_STATUS_UNKNOWN。共享 gate 锁定，其他 WechatStorage 实例也不能提交，不回滚 head、不自动重放原 Domain 操作、不提示盲目重新导入。只有显式完整 reconciliation 或用户确认的恢复发布才能解除。

| 盘点结果 | 行为 |
|---|---|
| VALID_ACTIVE | 精确合法 head 引用优先；较新孤儿 candidate 不升级为 active |
| MIGRATION_REQUIRED | 合法 legacy 先验证复制；首次安装要求相关记录确实全部 missing |
| LEGACY_MODE | 可读旧版源，正式写锁定 |
| MANIFEST_CORRUPTED／ACTIVE_CORRUPTED | 保留合法 fallback／候选，只读核对 |
| RECOVERY_REQUIRED／CONFLICT／MIGRATION_CONFLICT | 不猜版本，不用时间戳或 max generation 宣称发布 |
| WRITE_LOCKED／NO_VALID_STATE | I/O 不可用不当作 missing；不创建假 empty 数据 |
| PUBLISH_STATUS_UNKNOWN（错误／共享 gate） | 发布结果未知；读取合法数据可尝试，正式 mutation 全部阻止 |
| RECOVERED_FROM_INTERRUPTED_PUBLISH | 重新核对 old/new active；不是倒改原调用为 SUCCESS |

普通 g/r 取合法 active+1。没有可靠 head 的显式恢复使用经过校验的指针与完整合法槽形成 H/R 上界，再 H/R+1 发布，可以有 gap；不能拿损坏数字或 wall clock 参与。选内容和保护槽分离，优先保护仍有发布证据的合法槽。

Restore previous 通过同一 publisher 形成新 generation/revision。原当前版本留下作为 previous，可立即反向恢复；取消和过期预览为零写入。外部 CSV 先用原 parser 校验／展示数量和警告，候选只保存在 RAM，用户确认后同 publisher 整体恢复。两槽皆不可用时，明确 bootstrap 将用户选择且已验证的外部内容种入既有 B/g0，再在 A 发布 H+1；B 不是历史发布证明，也不是额外槽。全部高水位证据丢失时，确认文案明确无法证明全历史最大版本号。Legacy previous 显式恢复遵循相同流程，两个 legacy key 原文不动。

## V1 → V2

用原 SnapshotStorage + 只读缓存 adapter 验证旧 FNV envelope。合法 current 的四表全部字段、数组顺序、flags、revision、nextIds 原值迁入 A/g1；合法且 revision 不高于 current 的 previous 迁入 B/g0。纯迁移不重算，不变 revision；未知成员不投影丢失。来源 current／previous 原文指纹在发布前再次核对；seed、RECOVERY_BASE anchor、head 都按唯一 pipeline 验证。完整合法 head+active+provenance 才构成激活证据。V2 激活后发现 legacy 漂移，锁写核对，不开启第二个 V1 writer。

各迁移中断点均实测：未尝试／无可确认 V2 发布时继续保留并读取合法 legacy；已尝试 head 但结果未知锁写，冷启动依完整库存判断。迁移成功也不 remove legacy，不以腾空间为由清理原文。

## 本次实际执行的验证

| 项目 | 结果 |
|---|---|
| 全部 16 个既有 npm 回归命令 | **794 PASS / 0 FAIL** |
| `npm run test:storage-v2` | **266 PASS / 0 FAIL** |
| `npm run typecheck`（strict） | **PASS** |
| 实际 WXML／页面／组件资源静态检查 | **PASS：8 pages / 13 WXML** |
| 微信真机 V2 持久化／恢复／性能 | **待用户验收** |

既有测试的 V1 physical-key fixtures、断言、case、预期均保持原样。它们通过显式版本适配运行真实 V1 SnapshotStorage/Repository（不是假的 transaction machine）。旧静态源码／Frozen SHA 断言读取不可变的本轮起始源码；本地 fs 适配器先核对当前文件是否恰好等于批准的新 SHA，再核对历史原 SHA，未全局替换 fs。新增 V2 suite 使用真实 fs、真实生产 V2 Context／Page callbacks／publisher／reconciler，独立核对每个修改源码的新 SHA，以及其余 13 个 Frozen 原 SHA，并逐字验证旧测试去掉两个适配声明后完全未变。**794 是版本化 V1 回归结果，不能表述为 794 项全部在新 V2 backend 上运行。** 新 V2 页面业务与存储安全由 266 项补充覆盖。

新 fault adapter 按真实 get／set／quota operation 编号注入 before、torn、persist-then-throw、kill、连续读取异常和返回篡改；独立验证 remove fail 驱动，但生产 publisher 从不 remove。正常 publish、migration、restore 遍历所有实际读写边界，随后丢弃运行时 gate/cache、按持久字节冷重建。覆盖 old/new/invalid head、合法高 generation 孤儿、anchor、same-g 冲突、parent、高水位、quota、stale、反恢复、零损迁移、外部 CSV、原 Domain oracle、多实例门禁、真实 App onLaunch、Detail 只读、Home Import Unknown、History 撤回、native Modal cancel、share TAP 和 CSV picker cancel。额外验证超出模型的“双槽同时被故障损坏”只能锁写，不能假装恢复成功。

证据：`snapshot-v2-regression-results.json` 和各命令 log、`snapshot-v2-test-results.json`、`snapshot-v2-storage-regression.log`、`snapshot-v2-typecheck.log`、`snapshot-v2-resource-check.json`。版本连续性与精确文件清单见 `snapshot-v2-implementation-baseline.json`／`snapshot-v2-implementation-audit.json`。没有引用 101 项历史结果冒充重新执行；本次 Phase2D-A 101 项确已重跑。

## 容量、成本与限制

完整 slot 上限 900KiB，pointer 4KiB；发布前读取 currentSize／limitSize，计入本次增长，预留 512KiB，不够则拒绝且保留原文。两槽加两个接近上限的 legacy 与两个指针约 3.53MiB；verify 等其他 key 仍占共同 Storage 额度，外部 CSV 文件保留 3 份策略不变。测试覆盖 900KiB／4KiB 精确 UTF-8 边界和容量拒绝。

桌面实测（Node v16.16.0 / Windows / Map adapter；小样本 7 次、合成 400 buys 5 次、895KiB 3 次）：

| 样本 | 完整 envelope | publish p50/p95 | restore p50/p95 |
|---|---:|---:|---:|
| 小 | 950 bytes | 4.18 / 25.88ms | 6.86 / 27.04ms |
| 合成 400 buys | 76,070 bytes | 152.39 / 160.94ms | 255.51 / 263.67ms |
| 合成近上限 | 916,480 bytes | 1,177.64 / 1,180.93ms | 2,125.32 / 2,234.31ms |

近上限样本观察到 heap 约 198.88MiB、RSS 约 252.79MiB；这是各阶段采样最大值，不是严格峰值或平台内存保证。完整 clone／validate／hash／回读的同步成本明显，接近上限可能卡顿；容量通过不等于流畅。详见 `snapshot-v2-desktop-measurement.json`。微信真机 p50/p95 和峰值内存未测，不承诺桌面值等价于真机；没有为优化耗时删掉 anchor 或弱化验证。

必须保留的限制：

1. **failed candidate may consume old previous**。两槽不能永远同时保住 active／previous／candidate 三份；失败 candidate 可消耗旧 previous，但本模型内保护当前 active。
2. **manifest 和 recovery evidence 均不足时，合法新 candidate 仍不能证明已经 published**。保留原文、只读核对，等明确选择，不假装恢复确定。
3. Storage 没有本方案需要的 CAS／fsync／数据库 ACID。共享 gate 保护当前受控 app writer，不保证任意旧客户端／独立 worker 并发写的线性化；checksum 不防恶意同源改写。跨 key 同时损坏、全盘清理、微信卸载／系统清理没有物理 durability 保证；外部可访问 CSV 仍有独立备份价值。
4. previous 仅支持当前可验证恢复点和立即反向恢复，不是永久历史；损坏或缺失来源的未知内容不宣称零损恢复。safe integer 上限拒绝回绕。

## 审计与下一步

新增 6 个生产模块、16 个生产接线文件；Frozen Core 仅 AssetRepository 1 个获准修改，其余 13 个原 SHA 完全相同。SnapshotStorage、Domain、CSV Core、UI Preference、Drawer、Font、Flutter 原项目本轮写入 0。所有写入在 `G:/Project/stock_wechat/`。没有删除既有文件、修改历史审计 JSON 或覆盖批准截图。旧四份 STOP 正文 SHA 已重新验证可追溯。

`snapshot-v2-git-audit.log` 保存完整 `git diff --stat` 和 `git status`。仓库本轮开始已存在大量历史改动／未跟踪文件，Git 输出是累计状态，不能当作本轮全部改动；审计 JSON 用本轮开始的 785 文件 SHA 清单区分新增／修改，并逐项列出 before/after。

建议用户在已有外部 CSV 备份、可恢复测试数据下执行最少真机验收：

1. 保留 V1 的现有设备冷启动，核对四表摘要／资产与字体，关闭小程序后重开；确认两个 V1 key 未删除。
2. 正常买入／卖出后重启，核对最新业务数据；取消导入／恢复无变化。
3. Data Safety 恢复上一版本 → 重启 → 立即反向恢复，核对前后资产、数量和收益；正常 Export → 手动发送 → cancel／重发路径保留。
4. 需要异常验收时仅在隔离测试环境验证只读提示／重新核对／明确版本或外部 CSV 恢复，勿直接破坏唯一正式数据；记录真实设备耗时及大数据响应。

完成实现后停止；不继续 Cloud／Server、不重启 Drawer Swipe，不把自动化 PASS 声称为新 V2 真机 PASS。
