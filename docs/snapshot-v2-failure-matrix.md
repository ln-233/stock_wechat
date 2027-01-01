# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

真实 FaultStorage 与 test:storage-v2 已创建。normal publish、restore、migration 的每个实际 get／set／quota operation 均注入故障并冷重建；回读、torn、persist-then-throw、Unknown、anchor／head 损坏、冲突、外部 CSV 等详见 snapshot-v2-test-results.json。fault-driver 只在独立 Map 中测试，不写用户正式 Storage。下面矩阵仍是批准的不变量，测试不能推出物理 durability。

---

# Snapshot V2 Failure / Crash Matrix

日期：2026-10-04。DESIGN ONLY / 未执行故障测试。方案B+见[snapshot-v2-architecture.md](snapshot-v2-architecture.md)。当前生产仍为V1，不把本表作为已验证V2保证。

## 模型与记号

初始：head=A/gN/r，A=C（已验证current），B=P（上一版本），anchor=S。Q为下一候选gN+1/r+1。所有错误可发生在单个get/set前、部分持久化后、完整持久化后抛错，或在函数调用之间kill。key独立且单writer是故障隔离前提；不能模拟一条候选set影响A后还宣称A不变。

F=FAILED_BEFORE_PUBLISH（没有尝试head set；本次C/head不改），U=PUBLISH_STATUS_UNKNOWN（head已尝试且不能完整确定），L=WRITE LOCKED，RO=只读保留/展示合法内容；S=SUCCESS receipt。F不承诺B/P或anchor不变。get异常=UNAVAILABLE，不能推断missing。

## 操作失败矩阵

| 故障点 | active数据 / head | candidate / anchor | 启动或reload | 用户状态 | 可继续写？ |
|---|---|---|---|---|---|
| READ old head失败 | C原文未被本次触及，指针未知 | Q未写 | 重读四key，不能用缓存猜新旧 | F+本地读取待确认 | L，读成功后再判 |
| READ old active失败 | 可能C仍在但不可证当前合法 | Q未写 | 完整盘点，损坏与不可读分开 | F/RO | L |
| old active checksum/schema/relation失败 | 不当作可覆盖empty | Q未写 | 找合法fallback/legacy，明确确认 | NO_VALID_ACTIVE | L |
| stale expected generation/revision/checksum | 保持当前合法较新state | 不写Q | reload真实token | F/数据已变化 | 对新预览可操作，旧命令禁重试 |
| candidate构建/日期/字段/关系失败 | C/head保持 | 内存Q拒绝，P未动 | head正常读C | F/输入校验错误 | 可改输入重试 |
| safe integer generation/revision溢出 | C/head保持 | 不写Q | 只读C，需新策略 | F | L，不绕回0 |
| candidate整条UTF8超过900KiB | C/head保持 | 不写Q | head正常读C | F/容量提示、允许导出 | 拒绝过大候选，较小合法操作需重新预检 |
| getStorageInfo/quota探测失败 | C/head保持 | 不写Q | 暂不可盘点容量 | F/请稍后 | L至读取成功 |
| WRITE anchor失败且未持久化 | C/head保持 | S仍旧；不写Q | head读C | F/存储错误 | 存储正常且重新核对后允许 |
| WRITE anchor部分/全持久化后throw | C/head保持 | anchor旧/撕裂/指向C | 合法head仍选C | F，不是U，尚未写head | I/O不稳定时L |
| READ anchor失败/不一致 | C/head保持 | 不写Q，anchor可能有效或坏 | 读head+C，修anchor须再验证 | F | L至完整核对 |
| WRITE inactive失败无持久化 | C/head保持 | B仍P或被撕裂，不保证P | head读C，拒坏B | F/存储错误 | 再核对C和容量后可重试 |
| WRITE inactive全/部分持久化后throw | C/head保持 | B可能Q/坏；anchor=C | head读C，不promote较新B | F；P可能已消耗 | I/O异常L，正常后可重试 |
| READ inactive失败 | C/head保持 | B可能完整Q，不发布 | head读C，B仅候选 | F/校验暂不可完成 | L至盘点成功 |
| candidate JSON截断/checksum mismatch | C/head保持 | B坏；anchor=C | head读C，坏B不参与排序 | F/候选校验失败 | 重新核对C后可重试，不拿坏B恢复 |
| candidate关系/schema/nextIds错误 | C/head保持 | Q校验不通过，即使checksum正确 | head读C | F/候选校验失败 | 数据错误先修，禁止发布Q |
| candidate回读字段被改变但行数相等 | C/head保持 | 完整语义比较拒绝 | head读C | F | 禁止该候选，C正常可读 |
| 最后head/active token核对不符 | 当前别的state可能已变化，不被本次覆盖 | Q可留，不发布 | inventory冲突/另一writer，不能猜 | F/数据已变化或writer冲突 | 冲突L，单writer重新建预览后判 |
| manifest write确定未持久化但调用已尝试 | C/head实际还是A | B=Q，anchor=C | 全读后head=A确认旧active | **先U**；本API没有可靠已未写证明 | L→核对旧状态后恢复 |
| manifest write部分持久化后throw | C和Q都在，head坏 | anchor=C | RO选有证据C，较新Q仍保留；可能发布过需选择 | U/需核对版本 | L，不能自动执行业务 |
| manifest write完整持久化后throw | A=C，head可能B；不能据throw认定旧 | B=Q，anchor=C | head=B+B完全匹配→选Q；或完整head=A→选C | U→RECOVERED结果 | 核对有证据一致后解锁 |
| manifest write返回后READ head失败 | 最终active未知 | 两槽保留 | 重读，不赌rollback | U/重新校验数据 | L |
| manifest read合法但与expectedB不符 | 不声称SUCCESS | Q留存 | token冲突或旧head，按证据核对 | U | L |
| head=B但READ active B失败 | C保留，Q可能已发布 | anchor=C | 读取恢复后核对B；不可读时不用C冒充最新 | U | L |
| head=B但B checksum/relation失效 | 最新正式内容不可用，C可能合法 | Q坏/丢失 | RO保护C，用户确认后同pipeline修复 | U/合法旧版本可读取 | L至修复SUCCESS |
| SUCCESS之后新的读取失败 | 已成功receipt事实不撤销，但现在不可读 | A是旧版本，B曾被验证 | 新read异常进入核对，不误报此前“保存失败” | 状态重新检查 | L直到新盘点完成 |
| candidate阶段Storage quota用尽 | C/head保持 | B可能旧/坏/完整Q，anchor=C | head读C；容量仍不足则禁止大候选 | F/容量提示，导出可用 | 先检查，不能删C/legacy腾空间 |
| publish阶段小head写quota失败 | head未知，即使通常旧值 | Q/C都保持 | U，完整读head再确认 | 需重新确认 | L |
| Storage持续不可用 | 至少C未被程序在候选阶段覆盖，但现在读不了；publish后状态未知 | 不强行cleanup/rollback | 保留所有key，等待API恢复 | L/暂不可确认 | 否，无有限重试保证恢复 |
| inactive slot被独立损坏 | head仍精确匹配C时当前正常 | P/孤儿坏，不作恢复点 | 读C，Previous unavailable | 不误报永久备份 | 当前重新验证后可操作 |
| active slot被独立损坏 | 当前正式内容不能用 | 若另一槽完整可保留 | RO fallback+修复流程，无empty | 需确认恢复版本 | L |
| manifest独立损坏 | 不认定最高槽必已发布 | anchor可能有已验证引用 | 如有更高无head候选则RO+版本确认 | RECONCILIATION_REQUIRED | L，无静默丢弃 |
| head与anchor同损坏 | 发布证据失去 | slots完整也只能是内容候选 | 按完整合法generation列版本，冲突不选 | RO/选择版本 | L |
| 两槽都坏 / 不支持的业务schema | 不创建新empty | 保留raw和legacy | NO_VALID_STATE，允许外部CSV只读预检 | 无法读取有效本机版本 | 否，需明确重建/恢复批准 |
| 多writer/旧客户端恢复写legacy | 无CAS，不能保证线性化 | 可能版本分叉 | 指纹/token冲突检测，冻结正式写 | writer/迁移冲突 | 否，解决来源前不merge |
| 用户/系统清空所有Storage | 两槽/锚点/legacy可能全无 | 本机唯一证据丢失 | 与真的fresh install可能不可区分；外部备份是最后路径 | 不承诺永久本地数据 | 经明确初始化/外部恢复政策处理 |

Storage语义不提供“抛错必然未写”，所以即使fault simulator标known-before-head-write，**只要代码调用了head set，live结果初始仍U**。故障注入允许已写后抛错；绝不能让测试只模拟先throw来假证所有失败零覆盖。

## Startup十类必需场景

| 场景 | 选择 / 处理 |
|---|---|
| manifest valid + active valid | 精确token匹配、head不落后anchor高水位则选择其slot；其他候选不盖过 |
| manifest missing | 检anchor；有合法legacy且无V2激活证据先V1，否则合法恢复版本只读，禁止仅最高g自动发布 |
| manifest corrupted | 拒head；anchor给发布回退证据；更高候选有歧义则版本选择 |
| active corrupted | 只读保护合法inactive / anchor，不改唯一好槽；明确后重新发布gH+1 |
| inactive valid newer | 合法head存在仍用head，这是未确认候选；head无证据时只读候选 |
| inactive partially written | checksum/JSON拒绝，generation不参与排序；head合法读active |
| both valid | head精确引用优先；无head证据分别列出合法版本；同g不同内容冲突 |
| both invalid | NO_VALID_STATE，不写empty/不删key，保留legacy与外部CSV路径 |
| generation mismatch | 即使state digest相同也拒不匹配pointer；完整record checksum覆盖generation；已见可信H不降序 |
| legacy current/previous存在 | 不删除，按migration provenance判断已激活/未完成/冲突；不并行两个正式writer |

## Crash Point 1–5（正常原head=A有效、anchor更新且key独立）

| crash point | 可能留下的盘上状态 | 重启读取谁 / 依据 | 写门禁 |
|---|---|---|---|
| 1 inactive write前（含构建/anchor过程中kill）| A=C/headA，B=P；anchor旧/新/撕裂 | 合法headA匹配C→A | 完整盘点一致可恢复 |
| 2 inactive write后、validation前（含during write）| headA，B旧/部分/完整Q | **A**；即使启动时B可完整验证也不把它当已发布 | 盘点一致可恢复，坏B不参与 |
| 3 validation PASS、manifest switch前 | headA，A=C，B=Q | **A**；已验证候选不等于head已切换 | 盘点一致可恢复 |
| 4 manifest write后立即kill（含during write）| head可能旧A/新B/撕裂 | headA→A；headB+slot一致→B；撕裂→anchorA只读，Q版本保留待明确 | 前两项核对成功解锁；撕裂L |
| 5 manifest已变、active reload前（含切换后立刻kill）| headB完整且B=Q，A=C | **B**，启动完整验证取代丢失的本次回读；结果RECOVERED，不伪称原调用已返回SUCCESS | 核对完整后解锁 |

4/5若设备把此前看似成功的write在掉电后丢失/重排，则不能据调用时间判旧/新；上述取盘上完整证据，不承诺fsync durability。all-key读失败时不选择A/B，不能猜。发布head损坏且Q合法这两个历史无法区分：H1=已validate Q、尚未发布就head坏；H2=head发布Q后损坏。盘上字节可相同，所以缺可靠head时无法保证“最后一次已提交”一定Q，必须保留歧义。

## 恢复/迁移中断与不变量

Restore是同pipeline，Crash1–3保留恢复前active C；Crash4不确定、锁写；Crash5按完整新head选恢复业务P，另一槽仍C，可再次正常Restore回C。候选源先复制到内存，写其inactive槽不动当前C。

迁移不动V1字节；写A后kill/校验后kill/head前kill仍legacy；head写后kill核对新head与legacy指纹，无歧义才激活V2；不确定时可以显示只读V1但不能开启另一个writer。更多见migration-plan。

这些是未来测试的oracle，不是已实现验证结果。保证边界：任意同时坏所有槽/指针或持续I/O、外部并发writer不在可确定恢复模型内。缺足够证据宁可WRITE LOCKED，不拿更多catch/rollback或较高timestamp伪造保证。
