# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

Phase2D-A 已由用户完成真机闭环；Phase2D-B 本轮实施原已批准 Snapshot V2，当前代码接线、故障验证、strict 与文档见实现报告。仅 AssetRepository 最小解冻，Flutter 零修改。没有 Cloud／Server、CSV 格式改版或其它 UI 优化。本节只更新当前授权／状态，下文原始 STOP 正文和 SHA 保留。

---

# Phase 2D-A — CSV Export & Safe Backup UX（当前执行范围）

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


日期：2026-10-04。依据用户 Safety Gate Decision，当前 **PHASE 2D-A — IN PROGRESS**，代码已完成，等待用户文件出口 / Preflight 验收；**PHASE 2D-B — BLOCKED BY TRANSACTION SAFETY CONTRACT**。不把整个 Phase 2D 再次停止，也不宣称 Phase 2D COMPLETE。

## 已实现的安全范围

1. 独立纯 serializer，复用现有 fieldMap：四表 33 列、全部原始业务值，包含 dr / archived / 清仓 / 重新开仓 / 同名不同 ID，表顺序固定、行 ID ASC；不读取 Storage、不改数组、不重算、不包含 UI / Snapshot metadata。
2. 正式 Repository 只读读取 → UTF-8 CSV → USER_DATA_PATH/stock-csv-exports → 文件回读 → 原 parser / 原关系校验 → 全字段语义比较 → 用户主动调用官方 wx.shareFileMessage。只校验成功先显示“文件已生成并校验”，原生转发成功后才显示“外部备份已就绪”；取消中性。保留最近 3 份本应用拥有的导出文件，目录内存互斥避免页面重建竞争。
3. 现有 Export 菜单接真实页面；新增“备份与恢复”。Drawer 原生 tap、Mask、锁背景 / 恢复位置、原 motion、native scroll-view 全部不变；Swipe SUSPENDED。
4. 现有正式 Import preview 前后仅增加只读展示：四表数量、dr 记录、归档资产、同名组、原 warnings，明确整体恢复 / 四表替换、保留 ID、不追加 / 不合并 / 不按名称去重、建议先导出。FormalCsvImportService、原最终确认及提交代码不修改。
5. 正式“备份与恢复”页：外部备份摘要 / 生成 / 出口；本机 previous 存在 / 不存在 / 无效 / 暂不可读。有效 previous 可“查看恢复点”，仅展示摘要；无 Restore 按钮，使用用户批准的恢复暂未开放说明。
6. 新页面复用 flutter-nav、现有卡片 / surface / radius / typography token；Drawer 新图标复用 app-icon file/action/primary。独立字体偏好仅读，不重置、不持久化。
7. test:phase2d-a 新增 91 项；保留全部已有 693 项。最终 784 PASS / 0 FAIL，TypeScript strict PASS，路由 / WXML / 资源静态检查 PASS（8 页面、13 WXML）。不以静态检查替代真机渲染验收。

## 持续阻塞的范围

Restore Previous、Recovery Commit / Rollback、Storage Architecture Changes 均属于 2D-B。未实现恢复按钮、事务重构、新 schema 或新 Snapshot commit。Frozen Core、Repository、原 CSV parser、FormalCsvImportService 不修改。

新导出 / Preview / Preflight / Previous Preview 在成功、失败、取消及页面生命周期分支均 0 current 写入、0 previous 写入、0 revision 改变、0 UI preference 写入。文件写入仅限本应用导出目录；唯一业务提交例外仍是用户已有 Formal Import 的最终明确确认。

未来 transaction result 的 SUCCESS / FAILED_BEFORE_COMMIT / COMMIT_STATUS_UNKNOWN 契约仅记录设计，不改冻结实现。旧 Import 的 post-commit readback failure → final state may be uncertain 继续保留为历史技术边界，不能借本轮声称已消除。

## 待用户验收 / 完成门槛

真机确认生成文件、聊天文件可访问、导出 CSV 重新进入原正式导入、只读 Preflight / 取消、Previous Preview、字体偏好及新增菜单可靠性。无 Computer Use，不要求 Recovery 预览确认 / 执行截图，不开发 Cloud / Server / Phase 2E。

**PHASE 2D-A CODE COMPLETE**  
**WAITING FOR USER EXPORT / PREFLIGHT REVIEW**

---
## 原始安全审计历史（以下全文保留，不代表当前 2D-A 状态）

# Phase 2D — CSV Export & Data Safety Plan

日期：2026-10-04。状态：**PHASE 2D STOPPED — DATA SAFETY GATE NOT SATISFIED**。

本文件记录源码核对、实施计划和安全阻断；不是代码交付或真机 PASS。此次只新增四份文档，未接入 Export、Preflight、Data Safety 页面或 Restore 按钮。

## 已完成的开始前核对

- 原 Flutter `E:/IDEA/Project/stock/lib/main.dart` 的 Drawer 导入/导出入口，以及 `lib/data/database_helper.dart` 的 `exportDataToCsv()` / `importCsvToDatabase()` 已重新读取；原项目只读。
- Flutter 使用 csv 5.1.1：记录分隔默认 CRLF；表标记及表末追加 LF；UTF-8 文件，没有显式 BOM。读取 SQLite 四表全部行，未保证表顺序或 ID 排序。
- 微信原有 CSV fieldMap 覆盖四表共 33 列；正式导入保持整体 REPLACE / RESTORE，不能改成 Flutter 的 INSERT OR REPLACE 合并。
- 已核对正式 Snapshot、backup 轮转、Repository transaction、FormalCsvImportService 的强回读、独立字体偏好 namespace。
- 官方 `wx.shareFileMessage` 及安装的 miniprogram-api-typings 4.1.0 均提供文件转发 API；最低基础库 2.16.1，项目配置 3.17.3。实际 CSV 文件转发仍需真机验证，不能据此宣称 EXTERNAL BACKUP READY。

## 安全门及停止理由

用户本轮明确要求：“如果某个方案无法明确证明：失败不会覆盖当前 Snapshot，必须 STOP 并报告。”同时禁止修改 Frozen Snapshot Core、Repository、schema。

已用隔离 MemoryStorage 复现：正常 transaction 先保护旧 current，再写入新 current；随后回读失败，服务层仍会报失败。如果 Storage 持续不可用，回写旧 current 也会失败。旧 current 仍在 previous 中，但不能保证失败返回时主 key 未改变。正式 CSV Import 现有 pipeline 同样存在“已提交，但正式区回读未通过”的明确分支。

正常成功路径可以通过 transaction 轮转保留恢复前 current，不能把它说成不可逆；阻断点是**包含提交后回读失败、且回滚也失败的失败契约**。直接给 recoverBackup 接 UI，或者承诺 best-effort 回滚一定成功，均不满足要求。详见 [data-safety-model.md](data-safety-model.md) 和 [phase2d-report.md](phase2d-report.md)。

不擅自解除 Frozen，也不把“提交后状态无法确认”静默归类为成功。本阶段功能开发停止，先确定该失败边界的产品与持久化契约。

## 安全门解决后才能实施的计划（尚未执行）

1. 独立纯 serializer：四表全部行、33 原始字段、ID ASC、无重算/过滤/业务写入；格式见 [csv-export-format.md](csv-export-format.md)。
2. native 文件适配器：只写 USER_DATA_PATH 中本应用导出文件；UTF-8 写入后读回，通过现有 parser、关系校验及全部字段语义比较。区分 FILE GENERATED 与 EXTERNAL BACKUP READY；官方文件出口运行时能力检查，取消中性，文件/回读/转发错误分别诊断。导出文件设有界保留策略，只清理本应用拥有的导出文件。
3. Drawer 只添加真实 Export 和“备份与恢复”菜单及 action 路由。保留 Settings、普通用户/开发模式隔离、原生 tap、Mask、页面锁定/恢复、native scroll-view 和批准 motion；Swipe 继续 SUSPENDED。
4. 正式 Import Preflight 复用 FormalCsvImportService，不另建提交管线：文件名、四表数量、隐藏记录、归档资产、同名组及 warnings；明确整体替换、保留原 ID、不会合并、建议先外部备份。选择器/预览/确认取消均 0 business writes。
5. Data Safety 页区分外部 CSV 与本机 previous。只读 preview 校验 checksum、schema 和 relationships；在失败边界经过证明前不开放 Restore。恢复确认 native Modal，展示 current/previous 摘要及替换风险；保留恢复前版本和明确返回路径，提交后强回读。
6. 新页面复用现有组件、token、app-icon 及字体偏好；字体偏好仍只在独立 UI key，所有数据操作不得重置它。无 Cloud / Server / Account / Merge / Phase 2E。
7. 新增 test:phase2d，至少覆盖用户列出的 56 项及提交后失败边界；保留全部 672 项，顺序执行 strict + 全部已有 scripts + 新 suite，0 FAIL。当前没有新增该 script 或测试代码。

## 后续验收（当前不要求用户执行）

代码与安全验证完成后，按用户要求提供 9 张截图清单：Export preview、生成结果、正式文件出口、Import Preflight、同名 warning、Data Safety、Recovery preview、native confirmation、恢复后 Home；再验证文件可访问、重新导入、取消零写入、恢复及字体偏好。不得在此前标 PHASE 2D CODE COMPLETE 或 PHASE 2D COMPLETE。

## 当前保留基线

Automation：此前已完成 **672 PASS / 0 FAIL**；TypeScript strict：此前 PASS。本次无代码修改，不重复整套测试；两项隔离故障探针不计入自动化套件。

Flutter Original / Frozen Core / Business Core / CSV Core / Drawer / UI：本次 0 modified。Computer Use：NONE。
