# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

V1 复制／验证／回读／provenance／最后 head 发布已实现。纯迁移保持完整 State、revision、nextIds；current→A/g1，合法 previous→B/g0；两个 legacy key 长期原文保留。head 未确认则 gate 锁定，不能启动旧 writer。异常 previous／current 只读，明确恢复走同 publisher。用户设备实际迁移仍待验收；以下原批准流程保留。

---

# Snapshot V2 Legacy Migration & Integration Plan

日期：2026-10-04。DESIGN ONLY，未执行迁移、未创建key、未解冻或改生产代码。实施前必须收到用户明确批准 IMPLEMENT SNAPSHOT V2；不能因架构文档完成自动进入编码。

## 1. 来源 / 目标 / 零损含义

来源保持stock.wechat.v1和stock.wechat.v1.backup原始字节；目标为两槽+head+anchor（全部见architecture）。stock.wechat.ui.preferences.v1不读作迁移源，不写、不删、不参与checksum/recovery。verify namespace也不迁成正式数据。

State业务schemaVersion=1、四表全部原始行/ID/flags/时间/数值、metadata.revision和nextIds在**纯迁移**中保持相等，不用迁移当一次交易recalculate，不trim同名、不merge/过滤dr/archived。不承诺损坏源的未知字节能自动变为合法state；拒绝时保存原文，而不是清空或悄悄删成员。

V2 envelopeVersion与State schema分离。用原SnapshotStorage+read-only缓存adapter读取V1 checksum/schema/关系，沿用旧FNV验证，不要求旧记录具有新SHA-256。不搬动或修改冻结V1私有decoder；V2独立codec。未知schema/未知额外成员/不合法关系要求停止自动迁移，保留V1，记录具体原因。

## 2. 启动模式与盘点

每次冷启动先共享WRITE LOCK，完整读取V2四key及需要的legacy，区分missing/invalid/unavailable。未核对前任何正式业务写都不能跑。

| 数据情况 | 模式 / 处理 |
|---|---|
| V2合法head精确匹配active，migration来源指纹一致 | V2_ACTIVE；依startup规则核对其他证据/高水位后解锁，legacy只作保留副本 |
| 无V2已发布head，legacy current合法，previous读取完成 | LEGACY_SOURCE；验证复制后再bootstrap，不采纳旧孤儿slot |
| V2head疑似已写但无法完整读/validate | RECONCILIATION_REQUIRED；可展示合法legacy只读，不开启Legacy和V2两个writer |
| legacy current损坏/缺失且previous合法 | 不是自动current，不当empty；LEGACY_RECOVERY_REQUIRED，明确用户选择后同publisher bootstrap恢复 |
| legacy current合法，previous损坏 | 保留两旧raw；可迁合法current，previous状态明确INVALID不假造有效恢复点；不得删除损坏历史 |
| legacy current合法，previous I/O不可读 | 不把它当不存在；迁移暂缓/只读current，稍后重试盘点 |
| V2/V1全部确实missing | fresh install种合法空State到A/g1/r0，再回读/发布；不写虚假的legacy源 |
| 有孤儿V2槽但head/legacy都无可靠证据 | 不是fresh install；只读列合法候选，等待版本选择，不创建empty覆盖 |
| V2已激活，但保留legacy current内容不同于migration来源指纹 | 可能旧版本客户端写入造成分叉，MIGRATION_CONFLICT；不以更高revision/timestamp擅自选或merge |

正式UI可以“继续使用旧架构的数据”作只读fallback。不能把“任一步失败仍可旧架构继续写”当绝对承诺：head已经尝试写入时V2可能已生效，立即允许V1写会分叉。这是用户零损目标必须保留的边界，不用较弱fallback绕过Unknown；明确未发布且盘点无冲突时可以继续原V1模式，但它仍带原V1安全契约，不能声称已经有V2保证。

## 3. 首次纯迁移流程

M0：复制并固定legacy原文与SHA-256原文指纹、原current完整state、previous校验状态。固定所有V2 raw库存指纹；任何读异常暂缓。保留原文不删除。

M1：再次校验current：schema/关系/原字段/nextIds/revision；构造seedA g1，payload与原current完整相等。如果previous合法且revision不比current更高，可构造seedB g0、payload与原previous相等；其parent=null，seedA可引用该B的digest。若previous revision异常更高，视为来源冲突，停止自动迁移，不假设backup一定更旧。

M2：容量预检（全部编码大小、现有Storage与新槽预算）；空间不够保持V1并提示外部备份，不能先删legacy“腾空间”。seed例外保持原revision，不走正常交易revision+1；业务State完全不改。

M3：若有合法previous，先写seedB/g0并完整回读；然后写seedA/g1并完整回读、语义比较所有State字段。无previous可只种A；不要把缺失/坏previous伪造empty B。任何candidate写/读失败不发布head，legacy仍是源。g0/g1是新storage时间线，不等于原revision。

M4：再次读legacy current/previous原文指纹和V2库存，确认没有发生Legacy mutation或另一个迁移；固定迁移provenance包含sourceCurrentRawDigest、sourcePreviousRawDigest（若有）、sourceStateChecksum、sourceRevision、seedGeneration。只有候选/源全验证才进入发布。

M5：以RECOVERY_BASE记录已完整验证的seedA恢复锚点并回读；此时只证明复制的数据可用，不标已正式发布。最后写正式head referenceKind=PUBLISHED/active=A/g1/migration provenance，沿用publisher的唯一发布步骤。

M6：回读head+activeA，核对原current完整State相等和provenance；全部PASS后才runtime migrationComplete/V2_ACTIVE、解除gate。没有单独“先标记迁移成功再写head”的flag；合法head/slot/provenance的完整证据即激活标记。随后业务正常交易从g2和原r+1开始。

此流程是publisher的bootstrap mode：除没有原V2active，基准来自经验证legacy且两旧key始终不写之外，候选write/read/validate、head发布/回读、UNKNOWN锁写同一实现。原physical legacy current不是被新seedA覆盖，仍可核对/导出。

## 4. 中断 / 重试

| 中断点 | 重启行为 |
|---|---|
| M0–M2 | 旧两key完全保留；重新读取旧源，不缓存上次“空状态” |
| seedB/seedA写中或回读前 | 无可靠head则仍选有效legacy，候选不自动激活；只在新盘点确认来源与库存后重建 |
| A验证成功 / head前 | 依然legacy，不能以slotA合法就标migrationComplete |
| anchor写后 / head前 | RECOVERY_BASE不是激活证据；legacy继续为源，重新检查指纹 |
| head部分/完全写后throw/kill | UNKNOWN；完整head+A+来源相等可确认激活；不可证时保持只读legacy/候选，等待核对，不立即写V1 |
| head有效且下一次cold restart验证通过 | V2_ACTIVE；legacy原文仍保留，记录startupValidated事件，只作为未来清理必要条件 |
| retry时legacy已有新合法内容 | 不沿用旧seed/旧预览，用新来源重建；若有已激活V2则是分叉冲突而非自动再迁移 |
| retry时Slot/generation/来源矛盾 | 冲突锁写；保留raw，不删key后重来 |

迁移若尚未形成可靠V2head且legacy完整，失败可以继续显示原数据；明确未尝试head的失败不会改legacy。头写之后的不确定失败不能要求“回滚删除V2一定成功”，不delete、不给双writer。不让旧代码/回滚版本在V2激活后直接写V1；通过发布版本控制与raw来源漂移检测共同限制，跨进程强锁/CAS当前Storage不能保证。

## 5. Legacy删除策略

默认**长期保留**current和previous，UI preference/verify不在清理范围。迁移成功不立即remove任何旧key；以后至少cold restart一次并完整验证V2active才可讨论独立清理。即使满足必要条件也不自动清：要确认外部CSV可访问、足够新恢复点和用户批准的保留策略，特别不能删除用户唯一历史previous。

本方案不新增清理定时器、clearStorageSync、自动quota压缩或legacy删除flag。若保留空间过高，停止迁移/候选并报告，而不是先毁唯一fallback。Cold restart验证不需要本轮新持久化标记；由于不实现cleanup，没必要增第五个key来记录重启次数。

## 6. 后续实现分段（当前均未执行）

1. 用户批准B+四key和保守Unknown/只读策略，明确单writer/同key持久化保证边界；批准最小AssetRepository解冻。StageA production不动。
2. 新codec/StateStore接口/result/gate、publisher/reconciler及fault driver隔离MemoryStorage，无wx正式key操作；通过storage-v2计划用例。
3. 新migration/recovery模块；复用原V1decoder，健康/中断迁移zero-loss测试及配额边界；V1旧类保留用于verify，不改Domain/模型/schema/CSV格式。
4. 正式ui-context/backend切换和app启动门禁；所有正式Repository共享同gate，禁止手工set active、developer transfer绕过。只在cold inventory验证完使用正式backend。
5. FormalCsvImportService未来使用新的transaction receipt，原assertImportReadback可在slot候选已回读且发布前校验；去掉额外post-commit读造成的普通“导入失败”，UNKNOWN不提示盲目重导。Preflight/整体替换/nextIds/stale规则不变。
6. Previous Preview改为backend previous capability而非hardcode .backup；Restore native确认固定两版本摘要+token，再经publisher。Home/Add/Detail/History/DataSafety接write-lock状态；Detail只读时不recalculate。已批准布局/系统组件/Drawer/Font/direct TAP不改。
7. 既有全部自动化+storage-v2 fault/crash计划，再由用户真机验证迁移/恢复/中断/外部CSV。批准与测试通过前不解冻其他文件或开放Restore按钮。

最小新增模块/集成名单见architecture第9节。生产key只是提案，逻辑FORMAL_STORAGE_NAMESPACE维持现有接口鉴别，physical slots由backend管理；不把FormalImport的namespace保护改成无条件通过。需要解冻的frozen文件最少只有Repository；若修改SnapshotStorage而不是新实现必须另审查。

## 7. CSV与损坏后的退路

Phase2D-A serializer/file生成/回读/direct TAP/share cancel维持真机PASS基线。外部CSV是独立文件，不包含V2envelope、manifest或UI preference，V2异常不会让聊天中的CSV失效。有完整合法可读State才可经原serializer生成新CSV；只有损坏raw时不虚构有效导出。

已有外部CSV可先走原parser/只读preflight作恢复候选。未来在新publisher上明确确认整体恢复，才写候选/发布；两槽皆坏时属于明确的bootstrap恢复，不绕回旧set-current，不静默清空。若高水位证据也丢失，不承诺全历史revision/generation可证明连续，需人工恢复政策确认。不能把同名merge或CSV字段改动混进migration。

## 8. 完成验收与边界

将zero-loss定义为源完全合法、Storage成功并通过回读时四表33字段/原数组顺序/revision/nextIds一致；失败任一步源V1字节不变，迁移不显示假成功。对损坏或无法读取的源只保留、告警、只读；不能宣称未知内容已经零损恢复。

所有migration/recovery测试必须证明UI preference字节未改，且未写Flutter/verify namespace。V2 activation后正式transactions只有一个publisher。流程因UNKNOWN不能解锁时等待读取恢复或明确版本选择，这种安全暂停是预期状态，不是自行继续旧写架构的授权。
