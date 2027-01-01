# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

test:storage-v2 已加入 package.json 并实际执行；真实生产 V2 接线和 fault state machine 的结果见 snapshot-v2-test-results.json。全部既有命令已重新运行，版本化 V1 测试保留断言／fixtures；新旧 SHA 连续性独立校验，不把历史静态原文说成当前 V2。桌面测量见 snapshot-v2-desktop-measurement.json；真机 p50/p95／内存未测。下面测试设计保留作长期契约，最新实际数量与日志以实现报告为准。

---

# Snapshot V2 Test Plan

日期：2026-10-04。DESIGN ONLY。**test:storage-v2 尚未创建、未加入package.json、未执行**。本文件是未来获批实现的测试方案，不是PASS报告。

Phase2D-A最终101 PASS/0FAIL、strict PASS保留，用户Native出口/取消/文件访问/Reimport真机PASS已登记。本轮文档设计不重跑全套、不生成新的测试结果。

## 1. Fault injection driver（未来隔离测试）

建立独立FaultStorage与持久Map，读写控制按operation index / key / stage逐项指定。cold restart丢弃全部Runtime/gate/receipt/cache，重新构建Store；保留模拟持久字节。禁止wx正式key调用，不能把FaultStorage当已实现生产保证。

所有operation均可独立：

- get前throw、返回missing、截断JSON、错误对象/类型、过期值、数据字段改变；合法checksum但坏schema/relation，重新编码故障避免仅测JSON语法。
- set前throw（未写）、部分prefix/torn JSON后throw、完整persist后throw、完整persist且返回、容量拒绝；区分内部写成功与函数报告失败。
- getStorageInfo失败/容量不足；head/anchor只读结构/引用分别坏，不把header checksum合法自动当snapshot valid。
- kill在每get/set前后以及candidateValidate、tokenCompare、manifestAttempt、manifestReadback、activeReadback之间；set中kill允许old/new/torn任一留下，不能把kill实现成总是old或总是new。
- 多次连续故障、故障解除后重试核对；错误始终不改变实际fault oracle，不能用catch消除故障条件。
- manifest/slot整体独立损坏、generation字段/parent/revision/nextIds被篡改、已校验record重放、两个合法同generation不同checksum、stale writer。

计数跟踪实际key写/读与bytes，记录结果status/gate/snapshot identity；所有断言基于盘上原文和完整semantic state，不以toast/相同行数证明一致。全部fake keys使用独立test namespace，UI Preference给不同levels原字节哨兵。

## 2. 关键不变量 / oracle

| 属性 | 断言 |
|---|---|
| 发布前隔离 | 在head set尝试前，protected active slot和head字节恒等before；inactive/anchor允许变化，不假证previous完全不变 |
| SUCCESS强度 | head/active token+checksum+完整payload+metadata及专业validator均通过；receipt来自已验证state |
| Unknown语义 | head set尝试后任何不能确认分支返回U，shared WRITE LOCK，调用本次不能按普通失败重试 |
| gate范围 | 任意正式service/第二个Repository实例/Detail自动recalculate/developer正式transfer都被挡，不只是禁按钮 |
| 候选无越权 | head=A合法时较新有效B不变active；checksum合法但parent/generation/payload关系坏不参与排序 |
| 重启证据 | 启动先读完所有必需记录；UNAVAILABLE不当MISSING，valid pointer必须精确匹配slot |
| monotonic | 正常g+1/r+1；修复从经过完整校验的H/R+1，不能重用已知更高版本；溢出拒绝 |
| 无自动丢弃 | 无head且两合法版本歧义只读保留；same g/different digest冲突；不得因timestamp或更新UI版本选中后默默覆盖 |
| 避免重复mutation | reload/reconcile从不再次执行原Domain lambda，旧Buy/Sell/Import命令不自动重放 |
| Legacy零损 | 每个迁移失败点V1current/previous原文字节未改，不偷偷delete/empty；成功State原值一致 |
| 外部独立 | UI prefs全流程零写，CSV四表33列格式和native direct TAP/cancel基线不变 |
| 单writer边界 | token stale和重复submit拒绝；不可测试出不存在的跨进程CAS保证 |

## 3. 未来最低用例组

### Codec / canonical / integrity

标准SHA-256 UTF-8向量；中文/逗号/quote/CRLF/空白/空字符串/长文本；对象key order变化checksum不变，数组order变化checksum改变且decoded原数组顺序不变；raw数字高精度/负值遵守现有JSON语义；schemaVersion/revision/nextIds任一改变state checksum改变；generation/parent改变record checksum改变；物理key/slot位置/外部font profile不改变state digest；manifest activeSlot改变integrity变。

truncate/type错/format错/unknowncodec或schema/metadata缺失/nextIds<=maxID/重复ID/孤儿overview或卖出buy不匹配；candidate存在合法checksum但关系错误必须拒绝。额外成员不能静默丢失，migration应拒绝并保留原V1。900KiB±1byte、emoji/多字节、manifest4KiB边界、unsafe integer+overflow。

### 正常publish / prepublish失败

empty→first seed、A→B→A多次正常publish，业务值与Domainoracle相同、g/r单调；正确parent/checksum/receipt、previous=最后成功旧active；stale token包括同revision不同checksum拒绝。

READ old active fail；candidate构建/validate fail；anchor各write/read失败；inactive write before/torn/full-after-throw；inactive read fail；checksum mismatch/relationship mismatch；final token不符；容量失败。逐条证明head/active未被本次改且不重放Domain。另测failed candidate消耗旧inactive恢复点的真实限制，不写“两个槽永保三份数据”的假断言。

### manifest publish / Unknown / runtime lock

manifest set前throw也初始U（API不能证明未写）、persist后throw、部分write、head read fail/old/new/invalid、active B read fail、校验差异。U时阻止buy/sell/dividend/parameters/import/recovery/reopen/create/rename/delete/Detail enter recalculation，允许纯read/export尝试（可读合法state时）。恢复API后head=B/合法B确认new，head=A确认old，head坏两槽合法保持RO等选择，回调用户文案不是普通“保存失败/导入失败”。重复点击/并发Repository实例不再发布；重新启动无Runtime锁仍必须inventory gating。

publisher已SUCCESS后服务的其他read失败不是反向把提交变失败；import专用readback校验发布前执行，receipt后不加无意义Storage读。仍检测所有业务读异常并适当重新锁写。

### Restart / Crash矩阵

failure-matrix全部Startup十类；CrashPoint1 inactive前、2 inactive后validate前、3validate后head前、4head write后立刻kill、5head changed reload前，各组遍历old/new/torn留下；断言合法headA→A、合法headB匹配→B、head损坏按anchor只读保留候选。

head/anchor单损坏或双损坏、active坏/inactive好、inactive坏/active好、both valid/both invalid、valid newer orphan、两槽同g不同内容、pointer过旧比anchor高水位小、generation mismatch、parent conflict；get异常不能选到empty。不用timestamp决定；无证据时不能为了“重启通过”自动升候选。Storage恢复之前test应保持L，而不是要求有限重试必成功。

### Legacy migration

真实V1格式FNV envelope fixtures + rich四表所有33字段、dr/archived/清仓/重新开仓/同名/nextIds/revision；有效current+previous、current唯一、previous invalid/missing/unavailable、previous比currentrevision高、currentinvalid previousvalid、unknownschema/extra成员、fresh所有missing、无head孤儿slot。

每个M0–M6 storage operation fail/kill、source指纹变化、迁移retry/restart、head ambiguous、配额不足；失败V1字节恒等，head+A+provenance全部一致后才标complete；激活后legacy变动判冲突，不并行写。cold restart后旧key仍在，不自动cleanup。

### Restore / Import / Core回归

CURRENT=C、PREVIOUS=P，Restore→P新g/r，原C保留为previous，立即再Restore→C；原四表及nextIds语义按源候选，revision不回退；用户取消预览/native modal为0写；预览后stale防护，Restore各crash点同一般publisher，不能直接set活跃槽。

Formal Import只读preflight、取消和整体替换、same-name independent IDs、invalid flags/关系拒绝、candidate专用readback、publisher receipt，Unknown不提示盲重导。Buy/Sell/Dividend/参数/软删/撤回/reopen与现有Flutter oracle一致；lastShare direct TAP/cancel三拼写仍实走Page callback，不因存储迁移重引await。Detail正常enter原重算规则保持，Unknown只读模式另有不写检查。

UIFont level1/3/5 raw preference sentinel完整不变，不出现在slot/manifest/checksum/CSV；现有101 Phase2D-A外部export/readback/share/reimport全部保留；只有合法state才能新导出CSV，both invalid时不伪造新数据，已保存聊天CSV仍能只读解析。

## 4. 系统性覆盖而非case数量堆砌

对一次publish、一次restore、一次migration的每个operation编号i，遍历fail-before/read-fail/torn/full-write-then-throw/kill-after；对head publish阶段重点跑连续故障和下一cold restart。seed随机合法State，批量生成mutation序列+中断点，断言上述属性；seed写入报告可复现。fault-driver测试自身必须证明persist-then-throw真的改变fake bytes，否则整套安全测试无效。

每条安全断言由对应真实publisher/reconciler接口执行，不能只测测试helper或画流程图。数学说明/设计oracle不替代实测，test结果不能推出微信物理durability或多writer隔离。加入一个超出假设的“set B同时损坏A”案例，正确结果是边界报告/NO_VALID_STATE，不假装C可恢复。

## 5. 集成/性能/真机验收门槛

未来test:storage-v2接npm build:test后执行隔离fake驱动；确切文件/script待实施审批，不在本轮创建。全部既有scripts（现有693项+Phase2D-A101=794记录基线）不得删case、放宽Domain/CSV/关系或Frozen范围来通过；获准解冻的Repo使用独立新baseline、旧审计保留，其他14-item manifest中13项原hash继续锁住。新增case总数待实现计，不写虚假PASS数。

strict、新codec标准向量、全部fault/crash/roundtrip、新旧接线回归PASS后才能进真机。真机用可恢复测试数据+已确认外部CSV备份；验证冷启动迁移/成功后重启/恢复与反恢复/unknown UI锁写/取消零写入/外部CSV导入与字体/原Drawer基线，保持native controls；不拿Computer Use长期动画或模拟Map代替存储重启行为。

性能测完整envelope字节、总Storage currentSize/limitSize、decode/validate/hash/write/read/head发布耗时p50/p95、最大内存；小/典型/近900KiB样本，多轮normal/restore/migration和低quota。单keycap与保留legacy风险单独记录，无测量不承诺毫秒指标。不为了减少一次write删除anchor或弱化candidate/readback；必要优化优先复用已验证receipt，仍在每正式写前重查。

本轮停止：未实现storage-v2 suite、未生成V2 PASS、未接Restore/UI，不解冻源码。完成四文档后等 **IMPLEMENT SNAPSHOT V2** 明确授权。
