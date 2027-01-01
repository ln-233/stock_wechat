# 2026-10-04 Data Safety 渐进式信息披露（当前 UI 规范）

本轮用户授权仅调整 pages/data-safety。正常 VALID_ACTIVE 隐藏诊断与内部 enum，恢复点显示轻量 Chip、用户态状态、只读“查看详情”和次级描边“恢复上一版本”。异常状态才显示原核对／版本选择／外部 CSV／Legacy previous 入口；所有底层 guard 与事务语义保持。风险说明放入原 native Modal，取消零写入；CSV 生成／Share direct TAP／取消流程、Home／Drawer／Font Preference 不变。复用 token、五档字体、native 控件，Chip／标题允许 Flex wrap；不新增组件、图标或动画。测试结果与文件范围见 docs/data-safety-ui-report.md。状态：DATA SAFETY UI OPTIMIZATION CODE COMPLETE / WAITING FOR USER TRUE DEVICE UI REVIEW；Computer Use NONE。下文 V2 实现记录及旧 UI 常驻诊断说明保留作历史，不授权回退本轮 UI 决策。

---

# Snapshot V2 当前实现约束（2026-10-04）

用户明确授权 IMPLEMENT SNAPSHOT V2；该授权覆盖下文旧 Phase2D-B BLOCKED／DESIGN ONLY 及禁止 Restore 的历史范围。生产正式 Context 必须使用 SnapshotV2Store；createLegacyUiContext 仅供版本化 V1 回归，禁止正式入口退回旧 writer。仅 AssetRepository 获准最小解冻，其余 13 个 Frozen 原 SHA 继续锁定；SnapshotStorage 保留作 legacy decoder／独立 verify，禁止改 Domain、schemaVersion=1、CSV 33 字段、UI Preference、Drawer 或字体。

所有正式 mutation／import／restore／migration／显式恢复必须使用同一 shared gate 和唯一 V2 publisher；candidate 不覆盖 protected active，manifest 最后发布。head publish 尝试后任何不能核对的结果为 PUBLISH_STATUS_UNKNOWN，锁写并完整核对，不做猜测 rollback、盲重导或 Domain replay。合法 head 精确引用优先；高 generation candidate 不等于已发布；没有证据则只读保留，明确确认后 H/R+1 恢复。Restore 发布新 g/r，支持立即反恢复；failed candidate may consume old previous，两槽不伪装三份历史保证。

四个 V2 key：stock.wechat.state.slotA／slotB／manifest／manifest.previous（完整前缀见实现报告）。Legacy stock.wechat.v1 与 .backup 长期原文保留，不删、不覆写、不因 quota 清理。gate 对不同 WechatStorage facade 共享；无跨进程 CAS／fsync／ACID 或物理 durability 保证。外部 CSV 恢复先解析／预览／确认再统一发布，不能绕回 set-current。

状态 UI 只允许只读提示／native ActionSheet、Modal、picker 和必要恢复入口，不重新设计 Home／Drawer。wx.shareFileMessage 仍由 native button tap 直接同步调用，取消保持 FILE_GENERATED／同文件重发／零业务写；Swipe SUSPENDED、Computer Use NONE。

验证必须区分旧 V1 版本化回归与真实 V2 suite。禁止删除、跳过或弱化旧断言／fixtures；旧静态 SHA 和新获准 SHA 分别验证，不能把历史源码回放说成所有场景跑在新 V2 上。test:storage-v2 用真实 Context／Page callbacks／publisher 和故障 adapter，覆盖每个 normal／restore／migration operation、冷重建、Unknown、quota、冲突、legacy 原文、零偏好写。代码修改后重新执行全部既有命令与 strict。精确文件和实际日志见 docs/snapshot-v2-implementation-report.md／audit.json；既有批准截图不可覆盖，Flutter E:/IDEA/Project/stock 继续 READ ONLY。完成本轮实现后停止，不开展 Cloud／Server 或其它 UX 功能。

---

# UI rules

## 2026-10-04 Phase 2D-A 最终关闭 / Phase 2D-B 本轮设计状态

**PHASE 2D-A COMPLETE**  
**TRUE DEVICE REVIEW：PASS**

依据用户2026-10-04最终真机确认，CSV Export、FILE GENERATED、Native File Outlet、External File Accessible、Export → Import Round Trip、Share Cancel 全部PASS。本节覆盖下文旧WAITING / TRUE DEVICE FAIL历史；未重新生成或捏造截图证据。用户主动取消属于NEUTRAL USER ACTION，稳定 FILE_GENERATED → TAP发送 → cancel → FILE_GENERATED，无红错、保留文件和摘要、允许同文件重发。保留最新 test:phase2d-a 101 PASS /0 FAIL、TypeScript strict PASS；本轮仅文档，不重跑或重生成测试、不改Phase2D-A生产代码。

**PHASE 2D-B ARCHITECTURE DESIGN COMPLETE**  
**WAITING FOR USER ARCHITECTURE APPROVAL**

推荐双槽+manifest+小型恢复锚点（第四条小metadata key），候选写/验证保护旧active，发布尝试后无法核对则Unknown锁住所有正式mutation。完整合法candidate不等于已发布；head丢失/冲突仍不能伪装确定，保留只读核对/用户明确选择。两槽不能同时保留active、previous、candidate三份数据，failed候选不保证旧previous不被消耗。generation普通active+1、无法确认的恢复从可信高水位+1可留gap。业务State schemaVersion仍1，V2仅存储格式；原CSV/字体/Drawer不变。

新增四份设计（均DESIGN ONLY，test:storage-v2未创建）：docs/snapshot-v2-architecture.md、docs/snapshot-v2-failure-matrix.md、docs/snapshot-v2-migration-plan.md、docs/snapshot-v2-test-plan.md。未来最小需解冻AssetRepository并新建V2backend；SnapshotStorage可原样保留作V1decoder/verify，若改它必须另外审批。当前所有Frozen/Storage/Repository/Core/keys均未改，旧STOP审计全文原字节保留。实施仍未批准，无Restore按钮/Recovery commit。本轮停止，只有用户明确批准 **IMPLEMENT SNAPSHOT V2** 后才能编码；Computer Use NONE，Swipe SUSPENDED。


## 2026-10-04 Share Cancel Classification Fix（当前事实，覆盖旧取消/待验收记录）

用户真机已确认 Native File Outlet / CSV生成 / 文件访问 / Reimport PASS；Share Cancel TRUE DEVICE FAIL，实际iOS errMsg是 shareFileMessage:fail canceled。真实 Page fail 原正则漏掉单l canceled。新增纯 isShareFileCancel，normalize errMsg并严格限定shareFileMessage:fail + cancel/canceled/cancelled，live callback直接调用。取消沿用原settle释放reservation，busy=false / exportState=FILE_GENERATED / lastShareOutcome=SHARE_CANCELLED / error=''，保留原文件/生成摘要，无删除、重生成、Toast或业务/偏好写入，可立即重发；非取消保留SHARE_FAILED与原diagnostic。只新增classifier与Page import/判断，生成/33字段/readback/同步native TAP/Storage/Repository/Import/Drawer/fonts不变。

本轮 strict PASS、Phase2D-A 101 PASS /0 FAIL（保留91+新增10），全部取消案例走真实Page fail callback并检查重发/释放锁/零写入；其他既有693项记录保留，不重复重跑未改动套件。下文旧自动化总数和待验收状态为上一轮历史，以本节和 docs/phase2da-share-cancel-fix-report.md 为准。SHARE CANCEL CLASSIFICATION FIX CODE COMPLETE / WAITING FOR TRUE DEVICE CANCEL RE-REVIEW。Phase2D-B BLOCKED BY TRANSACTION SAFETY CONTRACT，Swipe SUSPENDED，Computer Use NONE。不自行标取消PASS或Phase2D COMPLETE。


## 2026-10-04 wx.shareFileMessage direct user TAP（当前发送约束）

Native button bindtap → synchronous wx.shareFileMessage invocation. All path / filename / CSV readback / parser / semantic validation must finish in Stage1; no await, Promise/then, timer/nextTick, file/Storage/Repository reads or CSV revalidation before sending. CsvExportService reserveForSend is only an in-memory reservation/authenticity/busy guard; native API lives directly in the page handler, not a Promise file adapter. Cancel outcome SHARE_CANCELLED returns to stable FILE_GENERATED, silent/no red error, same file retry. Real fail SHARE_FAILED retains generated artifact and offers retry; success EXTERNAL_BACKUP_READY allows repeat-send, never promises permanent/cloud backup. Runtime generated summary belongs to that file even if onShow refreshes current preview. Directory reservation releases on callback/throw exactly once; late unloaded callbacks do not update UI. Serializer/33 fields/FormalImport/Snapshot/Repository/schema/Drawer/fonts unchanged; Phase2D-B BLOCKED, Swipe SUSPENDED, Computer Use NONE. 784 PASS/0 FAIL (693 +91), strict PASS; user native outlet/cancel/accessibility re-review pending. See docs/phase2da-share-gesture-fix-report.md.


## Phase 2D-A Safety Gate Decision (2026-10-04, current authorized scope)

User explicitly permits CSV Export / Safe Backup UX while Phase 2D-B remains BLOCKED BY TRANSACTION SAFETY CONTRACT. This overrides prior scope-only no-Phase2D / full STOP instructions for this read-only increment; original audits remain history, not erased. New serializer is pure four-table/33-field raw export; files only in USER_DATA_PATH/stock-csv-exports, bounded to 3 owned files, readback + existing parser + all-field comparison before generated status; wx.shareFileMessage success alone enables external-ready result, cancel neutral. Export/Preview/Preflight/Previous preview must write neither current/previous/revision nor UI preferences. Only existing user-confirmed Formal Import may commit. Do not modify FormalCsvImportService, Frozen Core, Repository transaction, Snapshot schema, CSV parser, or add Restore/Recovery buttons. Previous preview reuses frozen validation through a read-only adapter, no recoverBackup. Additive Drawer safety menu and export routing only: retain Revision02 tap/mask/lock/restore/native scroll/motion and Swipe SUSPENDED. New Data Safety page uses existing tokens/flutter-nav/app-icon, independent fonts read only. SUCCESS/FAILED_BEFORE_COMMIT/COMMIT_STATUS_UNKNOWN is documentation-only future terminology; existing Import post-commit uncertainty remains explicitly recorded. Preserve original STOP audit verbatim. Historical test normalization may remove only exact authorized UI wiring and must preserve all other guards. 693 existing +75 new =768 PASS/0 FAIL, strict PASS; true-device file/Preflight review pending. Do not start 2D-B, Cloud/Server/Phase2E, restore Swipe, or use Computer Use. See docs/phase2d-report.md. Final status PHASE 2D-A CODE COMPLETE / WAITING FOR USER EXPORT / PREFLIGHT REVIEW.


## Home Overview Filter Motion (2026-10-04, current authorized increment)

Home retains immediate CURRENT/HOLDING/WATCHING/CLEARED filtering and unchanged TS/VM. Selected .28 white background + inset 2rpx/.65 border now belong to one pointer-events:none selection-indicator below the existing native buttons. Only translate3d transitions: 180ms cubic-bezier(.2,.8,.2,1), with existing 1rpx divider gaps accounted for. Initial CURRENT has no entrance; repeated reload/onShow does not animate an unchanged target; rapid taps retarget the same mounted indicator. No timers, WXS, per-frame setData, text/layout animation or Drawer changes. Motion true-device review remains pending. Exact new motion normalization is test-only and must not exempt other source changes. See docs/home-filter-motion-report.md. Do not resume Phase2D features.

## Drawer Revision02 final closure (2026-10-04, authoritative current baseline)

User completed true-device review: Menu Reliability (Settings/Import/Export), Mask Close, CSV Cancel, Background Scroll Lock and Scroll Restore all PASS. Drawer Interaction Fix Revision02 PASS; True Device Review PASS; DRAWER INTERACTION FIX REVISION 02 COMPLETE. This supersedes historical failure/waiting statuses and staged acceptance instructions below. Baseline: Hamburger opens; menu native tap -> Component TS -> Page Action; Mask tap closes; open locks background page in both directions; close restores original scroll position, normal scroll and pull-down; Drawer vertical scroll stays native scroll-view. Swipe-to-Close remains SUSPENDED as an optional enhancement, not a completeness requirement. NEVER restore live WXS or WXS-gated menu taps unless the user explicitly requests Swipe again; passing the basic gates alone is not authorization. Dormant code/tests may remain but must not be described as enabled Swipe or native PASS. User cancellation of choose-file/pick-media/picker is NEUTRAL USER ACTION by default, no red error; genuine API/read/parse/validation failures remain errors. This closure changes documents only: retain recorded 672 PASS / 0 FAIL and TypeScript strict PASS without rerunning/regenerating tests; Flutter Original/Frozen Core/Business Core/CSV Core 0 modified. Do not adjust Drawer, remove debug code, resume Swipe or enter Phase2D in this closure. See docs/drawer-interaction-revision02-report.md.

## Drawer Interaction Revision02 implementation history (2026-10-04; final closure above supersedes pending status)

Revision01 true-device review FAILED: intermittent Settings close-without-navigation, Mask tap unresponsive, CSV picker cancel shown as error, root overflow only partially blocking scroll. Only fix those four issues; Swipe stays SUSPENDED even after this code delivery. Component captures immutable action; native menu bindtap -> TS -> Home-owned close/execute via actual render/scroll completion, no guessed animation timers. Settings is read-only navigation and must not be swallowed by Home busy; original mutating actions retain busy protections. Panel catchtap noop stops bubbling after child menu; Mask ONLY catchtap close/catchtouchmove noop, no start/end/cancel gesture state. Explicit Mask/panel z/pointer rules preserve approved dimensions/motion. User expressly authorizes robust fixed freeze: query viewport scrollTop and Home rect once at opening, freeze Home at negative captured offset with a height spacer + first-root page-meta fixed/hidden style, closed root explicitly overflow:auto; close commits unfreeze then pageScrollTo exact offset duration0 once. No per-move query/setData/scrollTo, global disableScroll or Drawer vertical catch; native scroll-view remains enabled. ui-adapter/drawer-presentation.ts owns UI-only epochs/pending/completion guards; unload cancels callbacks. ui-adapter/import-file-picker.ts classifies ONLY native picker cancel as neutral, so Home skips parser/commit/error; genuine API/read/CSV failures stay errors. Original shared verification-file.ts and CSV Core stay frozen, Verify behavior unchanged. Develop/non-userMode console logs only menu/mask/page-lock state transitions. See docs/drawer-interaction-revision02-report.md. DRAWER INTERACTION FIX REVISION 02 CODE COMPLETE / WAITING FOR TRUE DEVICE RE-REVIEW. Gate A Menu5/5 + Mask5/5 + silent CSV cancel first; only then Gate B both-direction freeze/restore. Do not claim native PASS, restore Swipe, modify Settings/Typography/Reopen/Cleared/Core/Flutter or enter Phase2D. Computer Use NONE.

## Historical Drawer Interaction failure and revised priority (2026-10-04; superseded by Revision02 closure)

User reports Drawer Menu, Background Scroll Isolation and Drawer Swipe all TRUE DEVICE FAIL. These facts supersede prior waiting/automated-model conclusions. Priority is Menu > Mask > page scroll lock > native Drawer vertical scroll > approved motion > Swipe. Live menu buttons use ordinary WXML bindtap="action" -> Drawer TS -> existing Home action; WXS MUST NOT gate normal menu taps. Swipe is temporarily disconnected from WXML, with its old source/model regression retained only as dormant history. Do not re-enable it before true-device Menu and Background Scroll gates PASS. Home's first root page-meta dynamically binds pageScrollLocked to overflow:hidden; open/close update that flag with drawerOpen, no scroll position resets or global disableScroll. Pull-down callback cannot reload while locked, and closed Home retains enablePullDownRefresh. Home acknowledges menu close before busy guarding the original business action, preventing stuck pending locks. Drawer menus/visuals/native scroll-view/motion and Settings/Typography/Core remain unchanged. TEMP develop + non-userMode diagnostic logs only menu/close transitions, no move loop or Storage; remove after confirmation. See docs/drawer-interaction-fix-report.md. DRAWER INTERACTION FIX CODE COMPLETE / WAITING FOR TRUE DEVICE RE-REVIEW. Gate A Menu first, then Gate B Scroll, then restore/investigate Gate C Swipe. Computer Use NONE; no Phase 2D.

## User-authorized Font Size Settings (2026-10-04)

Real Settings is now a public Drawer preference entry (existing app-icon semantic `setting`), not the historical removed placeholder. Use pages/settings/index + flutter-nav and native 1..5 step-1 slider. FONT_PROFILES in ui-adapter/font-profiles.ts is the sole discrete typography source; Level 3 uses no production override and exactly preserves approved token values. Constrained overview/nav/chip/button semantics are capped; input line-height floors retain original touch minimums. Explicit fontStyle props reach isolated nav/drawer/asset/cleared roots; app-icon dimensions and all layout/safe-area/motion tokens remain fixed. Settings draft changes only literal mock preview; Restore affects draft only; Save persists validated `{version:1,fontSizeLevel}` under `stock.wechat.ui.preferences.v1`, updates current UI cache and saved presentation, duplicate/error guarded. Never place preference in AppState, business snapshots/backup/CSV/schema; do not trigger business recalculation/revision or reload on Settings return. DEV Verify stays standard. Nonstandard holding values wrap rather than truncate; standard retains approved formatting. Preserve Drawer WXS and native system controls. See docs/font-size-profiles.md and docs/font-size-settings-report.md. FONT SIZE SETTINGS CODE COMPLETE / WAITING FOR USER SCREENSHOT REVIEW, no true-device PASS or Phase 2D.

## Historical Drawer Swipe-to-Close implementation (2026-10-04; dormant, not live)

Only the already-open flutter-drawer handles left drag; Hamburger remains the sole opening gesture. Native WXS view-layer handlers apply transform/opacity directly, with zero per-move setData or logic bridge calls. Intent: 10px left and horizontal > vertical × 1.2; vertical/right-first gestures remain unconsumed. Clamp to [-84.5% viewport width, 0]; release closes at 28% width or recent left speed >= .65px/ms with >=32px distance. Cancel snaps open. Preserve Drawer 220ms cubic-bezier(.2,0,0,1), Mask 200ms ease, native scroll-view, menus/developer isolation and close/action events. Suppress only gesture-derived trailing taps; epoch/detach guards reject stale callbacks. No edge opening, global gestures, Storage writes or Home/business changes. See docs/drawer-swipe-report.md. User true-device review has FAILED Menu, Background Scroll Isolation and Swipe. Live WXS is now suspended; follow the latest Drawer Interaction priority/gates above and docs/drawer-interaction-fix-report.md. Do not infer true-device PASS from automated tests.

## UI Optimization Batch 02 Revision 01 (2026-10-04)

User authorized stronger shared Overview selected state (.28 white translucency + 2rpx inset white outline; no dimensions/typography/TabBar change) and Cleared header 重新开仓. Keep whole-card history tap and 2×2 panel; header native button catchtap/hover-stop-propagation emits reopen `{id}`, existing app-icon add/sm/primary only. Both lists recheck existing cleared query and use exact ID, never stockName/merge. Navigate to Detail `openBuy=1&source=reopen`; this entry reads instead of normal entry recalculation so cancel/back = zero writes. Consume intent once after ready and call the existing buy form/save/addBuy; no new form/validation/transaction/status field. Recheck cleared on submit, preserve stale/busy/readonly/failed-readback safeguards; success stays in Detail with new holdings. Reopen is NEW BUY, never rollback. Domain/services/Repository/Storage/CSV/schema/sell/dividend/parameters remain frozen; stop if addBuy rule changes become necessary. Drawer motion/loading threshold/global tokens stay fixed. See docs/ui-optimization-batch-02-revision-01-report.md. CODE COMPLETE / WAITING FOR USER SCREENSHOT REVIEW; Computer Use NONE, Phase 2D/Export/Merge not started.

## User-approved UI Optimization Batch 02 (2026-10-04)

Batch02 supersedes Batch01's Cleared footer CTA/non-tappable card and retained Drawer cleared entry. Home CLEARED and independent cleared-assets share the whole-card history tap, light native hover feedback and 2×2 summary panel; no 查看记录 button/icon/footer. Reuse existing history event/route/query and stale-state guards. Cleared typography alone now uses existing holding-card tokens (title34, label24, ordinary value28, profit32/600, date24/400 rpx); global tokens and all other typography remain unchanged. Remove Drawer cleared row/action only; Home CLEARED filter and independent cleared-assets route remain. Import/export placeholder/developer isolation/Drawer motion are preserved. See docs/ui-optimization-batch-02-report.md. Computer Use: NONE; visual status: WAITING FOR USER SCREENSHOT REVIEW. Do not restore removed controls from historical specs/screenshots or enter Phase 2D.

UX Polish Addendum OPT-017/018/019 (2026-10-04) is authorized: use semantic --type-* aliases without changing approved computed typography, mounted Drawer open-class transform/opacity transitions, shared 150ms delayed loading/readiness. Preserve business/services/Storage/CSV and Batch01 decisions. See docs/ux-polish-report.md and docs/typography-inventory.md. Existing content reload must stay visible, initial empty must wait for ready, unload cancels UI timers; no arbitrary waits, full-page saving overlay or Loading route. Motion/flash acceptance is pending user review, not automatic PASS.

Before modifying user-facing UI, read:
- docs/UI_SPEC.md
- docs/ICON_MAP.md
- docs/icon-inventory.md
- docs/component-inventory.md

Do not invent new visual styles or hand-draw standard UI icons.
Use app-icon and the approved TDesign icon system for standard UI actions.
Reuse existing components and design tokens; preserve approved Flutter/WeChat visual baselines.
Prefer native WeChat interaction for system menus, confirmations, pickers, and inputs.
The approved UI system baseline is docs/visual/wechat-actual/ui-system-consolidation-01/ (approved by the user's true-device review on 2026-10-03).
Never overwrite or regenerate its approved true-device evidence: 06_sell_history_action_sheet_true_device.png, 07_rollback_modal_true_device.png, 08_cleared_nonempty_true_device.png. Historical unusable-captures are excluded from approval.
Standard UI icons must use existing app-icon semantic mappings. No handwritten standard SVG, Unicode or emoji icons, or redesigned icons for existing semantics. Approved business illustrations remain allowed.
Page visuals follow Flutter / approved WeChat baselines. Three-dot menus use wx.showActionSheet; dangerous confirmations use wx.showModal; dates use native picker; input uses native input. Do not redraw system ActionSheets or Modals.
Documentation-only status closures retain the recorded passing automation results; do not rerun the full suite without code changes.
Keep Flutter E:/IDEA/Project/stock/ READ ONLY / REFERENCE ONLY.
Business models, Domain, Repository, Storage, CSV, schema and namespace remain frozen.

## User-approved UI Optimization Batch 01 deviations (2026-10-04)

Read docs/ui-optimization-batch-01-report.md before restoring Flutter differences. Home Refresh, Detail Star, Add Search, Cleared chevron and per-card subtitle were deliberately removed. Detail history strip says 查看卖出记录; buy count appears only in the holding header. These are USER APPROVED DEVIATIONS, not parity bugs.
Home overview is an in-place CURRENT/HOLDING/WATCHING/CLEARED filter, default CURRENT, session-only, no navigation on selection. Reuse existing cleared query/shared cleared-asset-card; keep independent cleared page/Drawer entry, Info Banner and Home chips.
UI/Application trimmed exact duplicate-name guard applies to normal create/rename. CSV/Domain/Repository continue expressing historical duplicate names without dedupe. Duplicate confirmation opens existing Detail with read-only initial fromDuplicate=1 and zero writes; normal operations remain available. Existing Duplicate Merge is PLAN ONLY, never automatic.
Verify/transfer/inspect/empty preview/diagnostics require develop and no session userMode=1. Trial/release/unknown must not activate via query; guard deep links/callbacks. Formal CSV Import stays available.
HOLD OPT-007/010/011/013; REJECT OPT-012/014. No Detail empty CTA, compact Add redesign, History summary redesign, Export placeholder redesign, global compression or chip removal without new authorization. Batch 01 screenshots are pending, never label visual PASS.
