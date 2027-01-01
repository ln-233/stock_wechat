# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

正式 snapshot publisher 已替换为新 V2 backend，旧 SnapshotStorage 原样留存用于解码／verify。SUCCESS 来自 head+active 强回读 receipt；FAILED_BEFORE_PUBLISH 不保证 inactive／anchor 零写；PUBLISH_STATUS_UNKNOWN 不等于普通失败，锁写核对。普通 g/r+1，显式恢复 H/R+1，restore 不降版本。非法／不可读／无证据不生成空 state，不默认升级 candidate。外部 CSV 预检／用户取消仍只读，明确确认发布属于授权写；业务 schema、UI preference 与 CSV 33 字段不变。以下 STOP／future-only 文字是历史正文，SHA 继续可追溯。

---

# Phase 2D-A Data Safety Model — Read-Only Export / Preflight / Previous Preview

## 2026-10-04 Phase 2D-A 最终关闭 / Phase 2D-B 本轮设计状态

**PHASE 2D-A COMPLETE**  
**TRUE DEVICE REVIEW：PASS**

依据用户2026-10-04最终真机确认，CSV Export、FILE GENERATED、Native File Outlet、External File Accessible、Export → Import Round Trip、Share Cancel 全部PASS。本节覆盖下文旧WAITING / TRUE DEVICE FAIL历史；未重新生成或捏造截图证据。用户主动取消属于NEUTRAL USER ACTION，稳定 FILE_GENERATED → TAP发送 → cancel → FILE_GENERATED，无红错、保留文件和摘要、允许同文件重发。保留最新 test:phase2d-a 101 PASS /0 FAIL、TypeScript strict PASS；本轮仅文档，不重跑或重生成测试、不改Phase2D-A生产代码。

**PHASE 2D-B ARCHITECTURE DESIGN COMPLETE**  
**WAITING FOR USER ARCHITECTURE APPROVAL**

推荐双槽+manifest+小型恢复锚点（第四条小metadata key），候选写/验证保护旧active，发布尝试后无法核对则Unknown锁住所有正式mutation。完整合法candidate不等于已发布；head丢失/冲突仍不能伪装确定，保留只读核对/用户明确选择。两槽不能同时保留active、previous、candidate三份数据，failed候选不保证旧previous不被消耗。generation普通active+1、无法确认的恢复从可信高水位+1可留gap。业务State schemaVersion仍1，V2仅存储格式；原CSV/字体/Drawer不变。

新增四份设计（均DESIGN ONLY，test:storage-v2未创建）：docs/snapshot-v2-architecture.md、docs/snapshot-v2-failure-matrix.md、docs/snapshot-v2-migration-plan.md、docs/snapshot-v2-test-plan.md。未来最小需解冻AssetRepository并新建V2backend；SnapshotStorage可原样保留作V1decoder/verify，若改它必须另外审批。当前所有Frozen/Storage/Repository/Core/keys均未改，旧STOP审计全文原字节保留。实施仍未批准，无Restore按钮/Recovery commit。本轮停止，只有用户明确批准 **IMPLEMENT SNAPSHOT V2** 后才能编码；Computer Use NONE，Swipe SUSPENDED。


## 2026-10-04 Direct User TAP 修复（当前发送基线）

用户真机确认旧分享调用因发送前 await 文件回读丢失 TAP gesture，报 can only be invoked by user TAP gesture。生成阶段原本已独立，问题发生在发送按钮 → exporter.share 的异步读文件。现删除旧 service.share 和文件适配器 Promise 分享包装；原生按钮 bindtap 的 shareFile 方法同步直接调用 wx.shareFileMessage，之前只做内存 busy / artifact reservation，不读文件 / Storage / Repository，不重新校验，不 await / then / timer / nextTick。

生成成功为 FILE_GENERATED，显示文件名、对应生成摘要及“发送 CSV 文件”。发送中 SHARING；success → EXTERNAL_BACKUP_READY，可再次发送。取消结果记录 SHARE_CANCELLED，稳定状态回到 FILE_GENERATED，无红色错误；真实失败 SHARE_FAILED，显示“文件已生成，但发送失败”，保留原文件 / 摘要并可重新发送，无需重新生成。文件校验只属于 Stage 1；最终原生发送失败由原生回调处理。目录内存 reservation 防止发送期间其他实例清理文件，回调释放且幂等，页面卸载后晚到回调不更新页面。

原 serializer / 33字段 / generation write-read-parse-compare / 三份保留 / Formal Import / Snapshot / Repository / Drawer / Font Preference 均不改。新增 16 项 TAP / 状态 / 零写入回归，Phase2D-A 91 PASS；既有 693 项全部保留，总计 784 PASS / 0 FAIL，strict PASS。真机 Native File Outlet / Share Cancel / External File Accessible 待用户复验；此前真实文件发送未通过，不能据自动化宣称已 PASS。Phase 2D-B 仍 BLOCKED BY TRANSACTION SAFETY CONTRACT。Computer Use NONE。


日期：2026-10-04。当前 **PHASE 2D-A — IN PROGRESS（CODE COMPLETE / WAITING FOR USER REVIEW）**；**PHASE 2D-B — BLOCKED BY TRANSACTION SAFETY CONTRACT**。原完整安全审计全文保留在下方。

## 当前实际流程

| 流程 | 读取 / 写入 | 结果 |
|---|---|---|
| Export Preview | 仅读正式 Repository | 四表全部原始记录摘要 |
| Serializer | 纯 AppState → CSV | 四表 33 列，无 Storage / UI metadata |
| File Generate | 读正式数据，只写 USER_DATA_PATH/stock-csv-exports | UTF-8 回读 + 原 parser / 关系校验 + 全字段一致后 FILE GENERATED |
| File Outlet | 用户原生 button bindtap 同步调用分享 API，路径 / 文件名已在生成阶段准备 | success → EXTERNAL BACKUP READY；cancel 中性；fail 保留诊断并可重试 |
| Import Preflight | 原 Formal Preview + 原 parser 只读补充摘要 | 四表 / dr / archived / duplicate / warnings，整体恢复风险；取消无写入 |
| Previous Preview | 读 stock.wechat.v1.backup，复用冻结 Snapshot decoder | VALID / MISSING / INVALID / UNAVAILABLE；有效时展开摘要，无修复 / commit |
| Formal Import 最终确认 | 保留既有用户确认与提交逻辑 | 本轮唯一既有业务写入例外，未修改 Core |

新增流程不调用 transaction / replaceState / recoverBackup / saveState，不清理正式 namespace，不保存字体偏好。成功、异常、取消、页面重建 / 卸载均不改变 current / previous / revision / preferences。异常读取不伪装为有效空备份；主 key 缺失但存在 previous 时沿用原 Core 拒绝覆盖语义。

导出文件最多保留 3 份，仅处理专有目录匹配 database_data_YYYYMMDD_HHmmss.csv 的本应用文件。清理失败中止新生成，失败文件尽力移除；沙盒导出文件不是永久外部备份。跨页面文件操作仅用内存目录锁，避免读写 / 清理竞争，未新增 Storage key。转发 success 表示通过正式文件出口完成交付流程，长期保存到微信之外仍由用户执行，实际聊天可访问性待真机验证。

有效恢复点只允许“查看恢复点”。未提供 Restore 按钮 / recovery method。页面固定文案：

> 恢复功能暂未开放
>
> 为避免异常情况下的数据覆盖风险，恢复功能将在安全校验完善后开放。

## 未来 Commit Result Terminology（仅设计，未修改 Frozen Core）

| 名称 | 必须满足的含义 |
|---|---|
| SUCCESS | 正式提交完成，强回读 / 一致性校验通过 |
| FAILED_BEFORE_COMMIT | 能证明正式 current 尚未改变的拒绝 / 提交前失败 |
| COMMIT_STATUS_UNKNOWN | 正式 write 已开始或可能完成，后续 readback / Storage 故障使最终状态无法确认 |

不得把 COMMIT_STATUS_UNKNOWN 展示为普通“导入失败”或“恢复失败”，不得承诺该状态等同零写入，也不得伪装 SUCCESS。未来如何保护旧 current、限制后续提交和完成核对，须在单独批准的事务安全设计中解决。当前命名只进入文档；未修改服务返回类型、错误文案、事务协议或冻结实现。

当前 FormalCsvImportService 仍存在 post-commit readback failure → final state may be uncertain 的历史边界。2D-A 不重构它；Preflight 仅读且不绕过原最终确认。2D-B Restore / Commit / Rollback / Storage Architecture Changes 继续阻塞；不以“备份仍保留”替代“全部失败 current 原值不变”的标准，不新增假证明测试。

验证：新增 91 + 既有 693 = 784 PASS / 0 FAIL；strict PASS。测试内正式快照 / previous / revision / UI preference 字节保护，以及冻结生产文件哈希保护通过。无用户正式 Storage 操作、无 Flutter 修改、无 Computer Use / Cloud / Server。

---
## 原始安全审计历史（以下全文保留，不代表当前 2D-A 状态）

# Data Safety Model — Current / Previous / Recovery

日期：2026-10-04。状态：**PHASE 2D STOPPED — DATA SAFETY GATE NOT SATISFIED**。此文件描述现状、候选服务层流程及未满足的失败契约；当前没有新增 Recovery 用户入口。

## External CSV vs Internal Previous Snapshot

| 存储 | 当前能力 / 性质 |
|---|---|
| External CSV | 规划中的四表 33 字段外部文件；用户通过官方文件出口保留副本，能携带出小程序沙盒；本轮尚未实现 |
| CURRENT | `stock.wechat.v1`；正式 AppState 的 schema、revision、nextIds 和四表，包装在 stock-snapshot-1/checksum/payload 中 |
| PREVIOUS | `stock.wechat.v1.backup`；正常 saveState 在写新 current 前复制旧 current，通常是最近一次正式提交前的完整 Snapshot |
| UI preference | `stock.wechat.ui.preferences.v1`；独立字体偏好，不能写进业务 Snapshot/CSV，恢复业务数据不得清理或重置 |

PREVIOUS 不是永久备份、版本档案或云端副本。之后的成功业务提交会更新它；卸载、用户清理或系统清理可能影响本地缓存。未知/缺失/损坏的 current 不得自动当作空数据覆盖。

## Existing validation and commit

Snapshot load 校验 envelope format、payload checksum，upgradeState 校验 schemaVersion、四表字段、ID/nextIds 和跨表关系。checksum 是当前 FNV 校验格式，不是加密认证。

`SnapshotStorage.saveState(next, expectedRevision)` 校验 next，读取 current 并核对 revision，编码 next，再顺序执行：

1. PREVIOUS ← 原 CURRENT。
2. CURRENT ← 完整 NEXT，revision = 原 revision + 1。

backup 写入失败会中止后续 active-key 写入。两次独立 set 与之后的 readback 不构成已证明的跨步骤原子事务。不能推断任何失败都未修改 CURRENT/PREVIOUS。

`recoverBackup()` 校验 previous 后直接写 CURRENT；没有先保护恢复前 current，也没有正式回读，且使用 previous 的原 revision。**不得直接给它接正式 Restore UI。**

## Candidate service-level recovery — normal path

下面只描述候选流程，未接入生产：先只读加载/完整校验 previous 为 P、current 为 C，固定预览内容，用户 native Modal 确认后检查是否过期，再用现有 Repository transaction 整体替换业务内容。

| 阶段 | CURRENT | PREVIOUS | 说明 |
|---|---|---|---|
| BEFORE | C，revision r | P | 预览只读；取消 0 business writes |
| 保护已完成 | C | C | P 的已验证候选已保留在本次服务内存；旧 current 已保护 |
| 正常提交 | P 的业务内容，revision r+1 | C | 保持单调 revision；previous 成为恢复前 current |
| 正常强回读成功 | P 的业务内容，revision r+1 | C | 校验全部四表原值、IDs、flags、relationships 及 metadata 规则 |
| 立即反向恢复成功 | C 的业务内容，revision r+2 | 上一步 CURRENT | 可返回恢复前业务内容，revision 不倒退 |

正常路径可逆；但可逆性依赖 Storage 恢复正常、previous 尚未被后续交易轮转。页面必须只读预览并重新检查状态，不能承诺长期保留或把重复点击变成意外反复切换。

## Failure boundary — blocking counterexample

隔离 MemoryStorage 故障注入，现有 Repository/Snapshot 不改：

1. 保存有效 C/P。
2. 按上述候选 transaction 提交 P：backup=C、CURRENT=P，写入成功。
3. 随后 get(CURRENT) 抛错，强回读失败。
4. 服务层尝试写回原 C，但 set(CURRENT) 同样抛错。

结果：主 key 已改变，旧 C 仍在 previous，但此时不能读取确认或完成回滚。**“保留旧数据可在故障解除后尝试恢复”不等于“失败返回时 CURRENT 未被覆盖”。**这是模拟的存储不可用场景，不是真机已发生丢失，也没有操作用户正式 Storage。

现有 FormalCsvImportService 同样先 transaction，再 loadState / assertImportReadback；提交后回读异常明确返回“已提交，但正式区回读未通过”。追加服务层 catch/rollback 不会使持续失败的 adapter 自动恢复可靠。

临时 candidate key、额外恢复点或 journal 可以增加诊断/恢复机会；它们不能保证发布新 CURRENT 后 Storage 持续不可用时必然写回旧 CURRENT。调整为逻辑指针/新 commit 协议涉及现有读写契约，当前不能绕过 Frozen 约束，更不能无证据承诺消除全部 I/O 失败。

## Official API check

已检查 [wx.setStorageSync](https://developers.weixin.qq.com/miniprogram/dev/api/storage/wx.setStorageSync.html) 和 [wx.batchSetStorageSync](https://developers.weixin.qq.com/miniprogram/dev/api/storage/wx.batchSetStorageSync.html) 的当前官方文档及 typings。batch API 基础库 2.25.0 起存在；已读取的文档说明批量存储和覆盖行为，没有给出“发布后 readback 失败自动回滚”的契约。不能因为名字带 batch 就把它当成包含读回和恢复的事务保证。当前冻结 adapter 仍只暴露 get/set。

## Required decision before resuming

目前无法证明用户要求的“失败不会覆盖当前 Snapshot”，按本轮指令 STOP。不新增 Restore 按钮、不接原始 recoverBackup、不改 Frozen Core，不把恢复前数据仍有副本描述为所有失败零覆盖。

需先明确是否允许区分以下状态：

- 提交前拒绝/校验失败/取消：CURRENT 未改变。
- 提交并通过强回读：SUCCESS，旧 current 被保护。
- 已提交但回读无法确认：COMMITTED / UNVERIFIED，旧 current 保留，阻止后续提交直至完成核对；不能显示普通失败并承诺零写入，也不能宣称成功。

上述是待确定契约，不是本轮擅自采用的替代标准。若仍要求全部失败返回都使主 key 保持旧值，应先重新审查持久化架构与可证明的故障假设；解除 Frozen 本身不能保证不可用的 Storage 可以回滚。
