# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

六个新增模块与唯一 publisher 已落地；正式启动／接线使用 V2，AssetRepository 是唯一获准解冻的 Frozen 文件。下文架构正文作为批准的设计历史完整保留；字段、四 key、generation／high-water、anchor、Unknown、previous 限制按原设计实现。未改为 WAL、timestamp 或最高 candidate 自动激活。桌面容量／耗时已测，真机性能仍待测。

---

# Snapshot V2 Architecture Proposal

日期：2026-10-04。**PHASE 2D-B ARCHITECTURE DESIGN COMPLETE / WAITING FOR USER ARCHITECTURE APPROVAL**。

DESIGN ONLY。本文所有 key、结构、接口、流程均是提案，未注册生产 key、未改 schema、未解冻代码、未实现 test:storage-v2。Phase 2D-A 已由用户真机确认 COMPLETE；保留101 PASS /0 FAIL、strict PASS，不重跑测试。

## 1. 源码现状与安全目标

现有 storage/snapshot.ts：stock.wechat.v1 与 .backup；完整 next 先编码校验，backup=旧 current，再 current=next。900×1024 bytes 为当前应用单 key 安全上限；FNV checksum 覆盖 JSON payload。Repository transaction 克隆 state、执行 Domain、revision+1，再 saveState。FormalCsvImportService 在 transaction 后再次 load/assertImportReadback，因此出现“写已成功、读失败”的提交不确定窗口。recoverBackup 直接写 current，不保护恢复前数据，不能接正式 Restore。

目标是保护最后一个已验证的正式 active 内容，候选准备失败不覆盖它；发布已尝试而无法确认时明确 UNKNOWN，停止新 mutation 并核对。不是承诺不可用的 Storage 仍能写回旧数据，也不是微信数据库 ACID。

定义三种不同事实：

- SLOT_VALID：此刻完整读取，format/schema/checksum/字段/关系/metadata/generation 均通过；数据可用。
- PUBLISHED_VALID：还有合法 manifest / referenceKind=PUBLISHED 的恢复锚点精确引用此 slot 的 generation、state checksum、record checksum 与 revision；存在发布证据。RECOVERY_BASE 仅证明保护内容有效，不证明已发布。
- SUCCESS：本次发布后完整回读 manifest+active slot 并与期望 token / payload 一致。上次调用是否返回 SUCCESS，不一定能从重启后的数据证明。

完整有效的新 candidate 不自动等于正式发布。timestamp 不参与排序。读取异常不同于“已读到缺失 / 损坏”；库存尚未读全不能静默挑旧数据。

## 2. A / B / C 比较与推荐

| 方案 | 实现复杂度 | 故障隔离 / 恢复确定性 | 空间 | 迁移风险 / 微信适用性 |
|---|---|---|---|---|
| A current+previous+rollback | 最低、已存在 | active 写后错误仍不确定，rollback 同样依赖故障设备；不能补出目标契约 | 两份完整快照 | 迁移少，但已复现反例；不推荐继续补 catch |
| B 双槽+单 manifest | 中等 | candidate 失败保护旧 active；head 丢失时不能分辨已发布新槽与未发布候选 | 两份完整快照+小指针 | 匹配 get/set，小规模可控；裸三 key 的发布证据不足 |
| B+ 双槽+manifest+恢复锚点 | 中等、推荐 | 先验证旧 active 的指针副本；head 单点损坏时有已发布回退证据；残余歧义仍只读 | 两份完整快照+两份小指针 | 每提交多一次小写/读，值得保留；不要求跨 key 原子事务 |
| C append-only journal/WAL | 最高 | 已完成 record/commit marker 可重放；尾记录部分写可拒绝，但 marker 仍有歧义、checkpoint/GC 需另协议 | 多版本+checkpoint，持续增长 | 需多 key 顺序/索引/压缩/去重/截断；Storage quota 和单 key 限额明显，不适合当前最小个人应用 |

推荐 **B+**，不是认定三 key 天然可靠。额外恢复锚点只保存原已验证 head 的引用，不是第三份完整业务快照。它降低单 manifest 损坏影响，不消除所有元数据同时损坏的不可判定边界。若要求“任何失败也必须保留原 previous”或多版本长期恢复，两个槽不够，必须另批准第三槽/多版本架构；本提案只保证候选阶段保护当前 active。

## 3. 提议物理 key 与记录

| key（提案，未创建）| 用途 |
|---|---|
| stock.wechat.state.slotA | 一个完整 SlotEnvelope |
| stock.wechat.state.slotB | 另一个完整 SlotEnvelope |
| stock.wechat.state.manifest | 正式发布 head |
| stock.wechat.state.manifest.previous | 最近已验证 head 的恢复锚点，候选写入前更新并回读 |

slot 格式示意：

```json
{
  "format": "stock-state-slot-2",
  "codecVersion": 1,
  "generation": 42,
  "parent": {"generation": 41, "stateChecksum": "sha256:..."},
  "stateChecksum": "sha256:...",
  "recordChecksum": "sha256:...",
  "payload": {"schemaVersion": 1, "metadata": {"revision": 87, "nextIds": {}}, "stockOverviews": [], "buyRecords": [], "sellRecords": [], "parameterRecords": []}
}
```

示意 nextIds 省略四项，不能作为合法空 state fixture。实际 payload 完整采用当前 AppState；**业务 schemaVersion 仍为1**，不把存储格式 V2 误当业务 schemaVersion=2。

manifest / anchor 的小记录结构：version=1、referenceKind=PUBLISHED/RECOVERY_BASE、activeSlot=A/B、generation、activeChecksum（state digest）、activeRecordChecksum、stateRevision、highWaterGeneration、highWaterRevision、integrity、可选不可变 migration provenance。generation/revision/highWater 必须是非负 safe integer；高水位不得低于本条引用值。manifest 只保存引用和迁移指纹，单条限制4KiB，不复制业务 payload；不依赖 updatedAt，若记录时间只能作诊断。

正常anchor保存已经完整核对的当前head，referenceKind=PUBLISHED，不保存未验证候选。明确用户恢复时可以记录完整验证的RECOVERY_BASE，但它只证明保护的数据选择，不证明原先已发布；startup不得把它冒充PUBLISHED证据。正式head必须referenceKind=PUBLISHED。head / anchor 都有独立 integrity，检查自己的结构及摘要，再检查被引用 slot。pointer checksum 合法但 slot 缺失不等于 usable active；其数值高水位仍可作为经过校验的历史上界，不能把未校验的损坏字段拿来推断 generation。

## 4. Canonical checksum

stateChecksum=SHA-256(UTF-8(canonicalV1(payload)))，覆盖整个业务 AppState：schemaVersion、四表所有33原始字段、revision、全部 nextIds。不含物理 key、activeSlot、独立 UI preference、Home filter / export runtime。

recordChecksum=SHA-256(canonicalV1({format,codecVersion,generation,parent,stateChecksum,payload}))；不含 recordChecksum 自身，不含 key 或 slot位置。这样 generation/parent 被损坏也不能绕过 state checksum。manifest integrity 单独覆盖小指针所有字段（包括 activeSlot），不含 integrity 自身；这是 pointer 完整性摘要，不是把 activeSlot 纳入业务 Snapshot checksum。

canonicalV1：在复制的 checksum 表示中递归按 JS UTF-16 key顺序排序对象 key；数组顺序原样保留，绝不按 id 重排业务数组；字符串用标准 JSON escaping，原中文/空白/CRLF不 trim 或 Unicode normalize；有限数字按 JSON.stringify 表达，保持现有 JSON 数值语义；不允许 undefined/function/symbol/NaN/Infinity。编码版本固定，不声称实现全部 RFC8785。正常 State 依现有 validator 检查日期/IDs/flags/nextIds/跨表关系。

摘要计算不修改 payload 对象。实际 slot JSON 保留原 payload 对象/数组顺序，以免现有 assertImportReadback 的 JSON.stringify 比较因解码 key顺序变化误报；对象key重排的hash稳定测试必须单独存在。未知 schema 拒绝；迁移若发现当前 schema 外的未知成员，不丢弃或投影截断，保留原V1并停止自动迁移，等待审查。SHA-256是碰撞检测，不是加密/MAC、不能防恶意同源重写，不代表系统清理或全盘损坏可恢复。未来选用小型经审查的纯TS digest模块并测标准向量，本轮不引依赖。

## 5. 正常 validated publish pipeline

前提：正式数据只有一个受控 writer；所有 mutation 由同一个 Repository/gate 发起；没有旧程序/worker绕过协议写四个key。微信未提供本提案所需的 CAS，因此最后一次检查+写head依赖单writer，不能伪装可处理任意并发writer。

1. 运行时获得唯一 mutation gate；完整读 head / anchor / 两槽，核对 usable ACTIVE=A、expected token=(generation,revision,stateChecksum,recordChecksum)，拒绝 stale操作。load返回克隆，Domain在克隆中构建候选，不改原active。
2. Validate完整candidate，正常revision=r+1、generation=N+1；parent=A的已验证token；序列安全整数溢出、大小/quota不足时在head前拒绝。
3. anchor←已验证headA，回读anchor并核对完整token。失败不写候选、不动headA或slotA。
4. 写完整 candidate 到 inactive B；回读B；校验envelope/schema/digests/全部字段/关系/metadata，并与内存candidate做语义一致比较，import专用后置条件也在此检查。
5. 最后重新检查headA和slotA仍等于expected token；不在检查与head写入之间await、外部调度或允许运行第二个writer。
6. **唯一正式发布步骤：head←B/N+1/full checksum token**。从尝试这次set开始，任何不能核对的错误都是 PUBLISH_STATUS_UNKNOWN；不通过rollback写A假装零发布。
7. 完整回读head+其active slotB，确认与expected B token/payload一致；全部PASS才产生SUCCESS receipt（immutable verifiedState+token），更新运行时active。
8. 完成后slotA是PREVIOUS_VALID（旧正式版本N），anchor仍引用A。释放gate。后续读取错误是新的read error，不倒改已返回SUCCESS的事实；写入前仍须重新validate active。

候选失败可以改变inactive和anchor，但不得改变head或当前slotA；FAILED_BEFORE_PUBLISH不等于所有Storage零写入。两槽意味着写候选时旧inactive恢复点可能被覆盖，失败后不承诺仍有旧previous。业务current保护与previous长期保存必须区分。

```mermaid
flowchart LR
  A[已验证 ACTIVE A] --> P[构建并校验候选]
  P --> R[复制并回读小恢复锚点]
  R --> B[写 inactive B 并完整回读校验]
  B --> H[最后切换 manifest]
  H --> V[读取 head 和 active B]
  V --> S[SUCCESS]
  H --> U[PUBLISH_STATUS_UNKNOWN]
  U --> L[WRITE LOCKED / RECONCILIATION REQUIRED]
```

## 6. Result / lock 契约

| 结果 | 含义 / 后续 |
|---|---|
| SUCCESS | 发布后的head+active已校验，返回receipt；正常读写 |
| FAILED_BEFORE_PUBLISH | 此调用从未尝试发布head，旧active/head在模型内未被本次覆盖；若I/O仍不可用则仍锁写，不能以状态名自动放行 |
| PUBLISH_STATUS_UNKNOWN | head写已尝试，throw / 丢响应 / next read fail等不能确认；WRITE LOCKED，所有mutation禁止，只读核对 |
| RECOVERED_FROM_INTERRUPTED_PUBLISH | 重新完整核对得到一致active / 完成核对修复；记录resolution=NEW_ACTIVE_VERIFIED/OLD_ACTIVE_VERIFIED/USER_SELECTED_VALID_VERSION，不把它伪称原调用SUCCESS |
| RECONCILIATION_REQUIRED / NO_VALID_STATE | 缺失发布证据/冲突或无合法数据；只读保留证据，无自动空状态、无自动重试原业务操作 |

未来定义新的FAILED_BEFORE_PUBLISH / PUBLISH_STATUS_UNKNOWN，替代设计文档旧FAILED_BEFORE_COMMIT / COMMIT_STATUS_UNKNOWN词汇；当前生产服务未修改。

Unknown进入全正式Repository共享gate，所有 Buy/Sell/Dividend/Import/Recovery/Parameters/rename/delete/reopen以及Detail enter里的recalculate均禁止。按钮禁用是辅助，最终在Repository/publisher拒绝；developer transfer到正式区也要挡住，verify独立namespace不得越权。只读Detail需走现有read而非会重算的enter。

用户文案：“数据保存状态需要重新确认，正在重新校验本地数据。”核对暂不可用：“本地数据暂时无法确认，请稍后重试；已有版本不会被自动覆盖。”普通失败文案不能用于UNKNOWN；不自动再执行原Buy/Sell/Import以免重复。核对新head成功只刷新当前列表、通知状态已确认；旧head成功通知“核对后当前仍为原版本”，用户可重新操作；不声称能够证明过去任一时刻都未写成功。corrupt head / 多个可用版本的歧义显示版本摘要，明确选择后才修复 / 解锁。

## 7. Startup reconciliation（默认只读盘点）

启动重新读取全部四条V2记录及需要的V1信息，逐项记MISSING/INVALID/UNAVAILABLE/VALID，不从timestamp选择。所有JSON/schema/checksum/关系及generation先过校验；未读全或未知版本时锁写。算法优先级：

1. head完整且精确引用valid slot，且不落后于可校验anchor的已发布高水位：选择head。inactive较新也不覆盖head，它是orphan candidate；两槽合法时同样遵循head。
2. head损坏/缺失/引用无效：若referenceKind=PUBLISHED的anchor能精确引用合法slot，将它列为最近**仍有发布证据**的protected fallback。RECOVERY_BASE anchor只能提供合法保护内容，按第4条列为只读恢复候选，不当作发布证据。若另有更高合法slot但没有可用head，不能证明它未发布还是已发布；默认只读展示fallback与候选，WRITE LOCKED，等待明确版本选择，不静默丢弃任何一个。
3. head合法却active损坏，anchor/另一slot合法：选择合法内容作只读fallback，提示回退风险。旧active不可用时不能宣称已验证最新业务内容；根据合法metadata高水位H/R，用户确认后通过同pipeline在坏槽重新发布fallback为H+1/R+1，保护唯一合法槽，完成强回读后解锁。
4. head和anchor均无可用引用：合法slots按generation排序用于只读恢复预览，最高完整验证槽作为恢复候选；它不是自动正式active。相同generation不同digest、parent冲突等保持CONFLICT；同generation相同内容可视等价但仍须发布证据/确认。确认后通过同pipeline修复，不直接set head宣称提交成功。
5. 如果head落后于anchor已验证发布高水位，判stale-pointer而不是正常回退；按anchor及其他完整证据核对，冲突时不写。generation与引用checksum不符拒绝，即使业务payload看起来可读。
6. 两槽均invalid/缺失且曾有数据：NO_VALID_STATE，只读告警，保留raw及legacy，不写empty。全V2/V1 key均确实missing才允许fresh install初始化；读取异常不可当missing。
7. 有legacy：迁移规则独立见migration-plan。没有已验证V2 head时以有效legacy为fallback，不把迁移残留candidate自动激活；已完成V2时不因旧legacy还在就自动回退。

遇到manifest write抛错但重启head=B且B校验通过，读B；若head=A合法读A；若head被撕裂只能fallback+只读，不能推测。稳定一致的head重新读取可自动解除Unknown；完整数据但发布证据不足需要用户确认，不能因“reconcile函数结束”就解锁。

正常H/R由合法发布引用/其integrity提供，损坏数字不得参与；有可靠head时未引用candidate较高g不证明发布，普通成功generation=active+1，明确FAILED_BEFORE_PUBLISH的候选generation可以重用，但token必须含完整digest以拒绝旧候选。无可靠pointer的RECOVERY mode保守把全部完整合法slot的g/r加入可能已发布上界H/R；从H+1重新发布避免复用未知可能已发布的版本，可能留gap。这不是连续无gap编号保证。若所有高水位证据也丢失，不能证明全历史最大值，必须停在人工恢复决策，不自动降序覆盖。

### 同一publisher的恢复基准

正常mode使用合法head的active；RECOVERY mode仅在用户明确选择内容后使用protectedSlot（仍保有完整合法数据），expectedInventory包含原head/anchor原文指纹、该slot完整token和可信H/R。若存在旧PUBLISHED合法槽，优先保护它；候选选择与保护槽可以不同，候选内容先克隆进内存。只在另一槽写新candidate，不先改protectedSlot。恢复anchor若不具旧发布证据，标RECOVERY_BASE，绝不伪称旧正式head；实际发布head仍走相同唯一写/强回读步骤。最后再核对inventory和protectedSlot以防用户选择后数据改变。

正常slot parent generation=targetGeneration-1，根seed g1/legacy previous g0可无parent；RECOVERY允许parent为protectedSlot实际token并且generation小于新g，不要求因缺口等于g-1。parent必须hash覆盖并与保护槽真实内容对应。修复candidate revision=可信highWaterRevision+1，普通mutation仍activeRevision+1；全部nextIds/原业务内容保持所选合法state的值。这样fallback不通过降revision/复用generation覆盖已知更新版本。core模式分支只改变基准选择与token约束，不另开直接set-active/rollback路径。

## 8. Previous / Restore可逆性

健康成功时ACTIVE=B/g42，PREVIOUS_VALID=A/g41（要满足parent对应关系和完整校验，不能拿更高orphan充previous）。Restore先在内存完整固定P=A的payload，重新核对current token；其业务四表/nextIds使用P，revision改为当前r+1，generation=43、parent=B；把新候选写inactive A，回读后按同pipeline发布。绝不复制A直接覆盖active B。

成功后ACTIVE=A/g43（旧P业务），PREVIOUS_VALID=B/g42（恢复前C）；立即再次Restore可发布C为g44，实现健康Storage下可逆。后续正常mutation会消费inactive，因此不是永久历史。中途失败保护C；UNKNOWN锁写/重启核对，不能自动再Restore或赌rollback。nextIds沿用完整候选且保持现有validator的合法性，不擅自加max/current规则；Formal Import同样保留现有nextIds语义。

## 9. 未来接线与最小解冻范围

提议新增6个小模块：snapshot-state-store.ts（接口/result/gate）、snapshot-v2-codec.ts、snapshot-v2-store.ts（publisher）、snapshot-v2-reconcile.ts、snapshot-v2-migration.ts、services/snapshot-recovery-service.ts。无WAL库/Cloud/Server。

**最少需要解冻14项manifest中的 AssetRepository 一个文件**：接受StateStore接口、shared gate、expected token和SUCCESS receipt，在失败前抛明确结果，在UNKNOWN抛类型化错误并全局锁写；Domain函数/AssetService现有业务返回值不变。当前SnapshotStorage可作为原样V1 decoder/verify store保留，V2用新实现，故snapshot.ts/adapter.ts/migrations.ts/state.ts/validate.ts并非必须修改。如果实现选择直接重写旧snapshot.ts，则它必须另外获准解冻，不能扩大授权。旧Frozen历史hash不可偷偷改成新值；批准后新增有范围说明的新baseline，Domain/模型/CSV等继续原hash保护。

必要既有集成点（未来批准后）：ui-context.ts选择backend/共享gate；FormalCsvImportService.commit使用统一publish receipt并把assertImportReadback移为publish前slot验证，保留原Preflight/stale/replace语义，不再用独立post-success Storage read重新制造不确定窗口；data-safety-service.ts改为backend只读previous能力（当前hardcode .backup）；app.ts/启动入口协调只读盘点与迁移。FORMAL_STORAGE_NAMESPACE仍作为逻辑正式namespace，不用改服务目标检查为任意物理slot；未来Store.key明确定义为逻辑namespace，diagnostic另输出backendFormat和物理引用。

还需小型UI接线：Home的CSV commit catch不把Unknown冠以普通“导入失败”；Home/Add/Detail/SellHistory/DataSafety响应共享write gate，提示核对/禁用提交；Detail在lock模式不调用enter重算；Recovery preview/native确认与receipt显示。页面视觉、Drawer、字体、CSV parser/serializer/export-file/direct TAP全部不改。不能声称只换storage一个文件便已完成安全UI。

Import/Buy/Sell/Dividend/Parameter/Rollback/Reopen/Restore和任何正式写入最终只走publisher。未来CSV接口保持四表33字段external格式，不把slot/manifest/generation写CSV。当前FormalCsvImportService仍未改，历史边界未被本次设计自动修复。

## 10. 平台容量 / 性能 / 保证边界

2026-10-04重新读取[官方setStorageSync](https://developers.weixin.qq.com/miniprogram/dev/api/storage/wx.setStorageSync.html)：单key最大1MB，所有Storage共10MB；官方[getStorageInfoSync](https://developers.weixin.qq.com/miniprogram/dev/api/storage/wx.getStorageInfoSync.html)提供currentSize/limitSize（KB）。[存储说明](https://developers.weixin.qq.com/miniprogram/dev/framework/ability/storage.html)描述同用户同小程序隔离与本地清理。未找到包含跨key发布/强回读/崩溃durability的事务保证，本文不假定setStorageSync或batch API是ACID。

保持整条slot编码≤900KiB，两个槽≤1800KiB≈1.76MiB；保留两条legacy各≤900KiB后4份共≤3600KiB≈3.52MiB，再加两条≤4KiB指针≈3.53MiB。独立verify/backup若也各接近900KiB额外≈1.76MiB；其他app key/prefs同占10MB，不能假定“本项目一定够”。这些是源码cap预算，不是用户真实快照测量。每次先评估实际UTF8完整envelope大小、getStorageInfo剩余、覆盖已有inactive的空间预算与暂存余量；建议保留至少512KiB安全余量，不够则拒绝候选、提示外部备份，不清理legacy/唯一合法槽来腾空间。USER_DATA_PATH导出文件有独立文件系统约束，不将3份CSV当作此Storage预算的一部分。

每正常提交3次同步写（anchor、candidate、head）和各自回读，加起始/最终token核对。全量JSON复制/validate/hash通常随数据量增长；现有sell关系find校验可为O(sell×buy)，不因存储优化重构Domain。本轮不虚构耗时，test-plan要求真机测decode/hash/write/read/publish p50/p95和峰值内存，接近quota时测试。优先正确性，可用receipt减少无意义重复回读，但不能削弱发布校验。

可证明范围：单受控writer、独立key行为、设备Storage最终恢复可读取、至少一份合法数据及足够证据未被清理/全盘损坏。候选失败/多数单点中断能保持旧active字节，head完整时重启确定选取。无法承诺所有记录同时损坏、恶意同源写、缓存整体删除、任意延迟/重排持久化、持续I/O不可用下仍确认最新提交。读取API返回成功不证明物理flush；高generation完整槽也不证明历史发布。四key提高故障隔离，不提供数据库ACID或永久备份。

## 11. 必须明确回答的15项

| # | 问题 | 结论 |
|---|---|---|
| 1 | Dual Slot比current/previous安全？ | 是，候选写不触active，UNKNOWN明确锁写；不是全部故障可恢复保证 |
| 2 | Manifest write失败？ | 一旦尝试就UNKNOWN，保留两槽+锚点，重读核对；不赌rollback |
| 3 | 写成功读失败如何判断？ | 当前调用不能判断，只有之后合法head+完整slot匹配才能确认新/旧active |
| 4 | 每个crash点读谁？ | head=A读A，head=B匹配读B；撕裂head锚点/只读核对；见failure-matrix逐项 |
| 5 | 两槽均合法？ | 一致合法head优先；无发布证据按generation列候选但不自动发布 |
| 6 | active invalid/inactive valid？ | 唯一合法槽作只读fallback，确认后同pipeline重新发布，保护它 |
| 7 | manifest invalid？ | 验anchor，若有更新候选歧义则只读；无anchor只提供完整验证候选 |
| 8 | 防旧generation覆盖新？ | expected完整token+shared gate、checksum覆盖generation、合法高水位与冲突锁写，无timestamp选择 |
| 9 | Restore可逆？ | 将旧业务重新发布g+1，保留恢复前active，立即再次Restore可回去；非永久历史 |
| 10 | Legacy零损迁移？ | 原文保留两旧key，验证复制并强回读V2head，四表/flags/nextIds/revision完全相等后激活 |
| 11 | 迁移中断？ | 未发布用legacy，发布不确定锁写核对；不混用两个writer、不删旧key |
| 12 | V2坏了CSV可用？ | 已发外部CSV继续可访问/预检；有合法可读内容才能导出，均坏时不能伪造CSV，未来确认候选仍经publisher |
| 13 | State schema需改？ | 不需要，业务schemaVersion=1；仅storage envelope/manifest版本不同 |
| 14 | 必需解冻哪些？ | 最小AssetRepository；SnapshotStorage可原样保留，若选择改它另审批，Domain/模型/CSV不解冻 |
| 15 | 最小实现范围？ | 6新模块+Repo/Context/Import/Previous/启动集成及少量mutation状态UI；不是只改一个文件；详见第9节 |

还需批准的政策：B+第四条小锚点；无可靠head时不自动提升candidate；恢复从合法高水位+1可留generation gap；两槽不保证failed候选保留旧previous。若要求更强“最后一次已返回SUCCESS及previous永远可确定”，本Storage能力/两槽容量不能证明，应继续设计而非编码。

详见[snapshot-v2-failure-matrix.md](snapshot-v2-failure-matrix.md)、[snapshot-v2-migration-plan.md](snapshot-v2-migration-plan.md)、[snapshot-v2-test-plan.md](snapshot-v2-test-plan.md)。本轮停在架构完成，只有用户明确批准 **IMPLEMENT SNAPSHOT V2** 后才能实施相应解冻。
