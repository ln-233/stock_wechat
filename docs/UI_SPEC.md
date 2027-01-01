# 2026-10-04 Data Safety 渐进式信息披露（当前 UI 规范）

本轮用户授权仅调整 pages/data-safety。正常 VALID_ACTIVE 隐藏诊断与内部 enum，恢复点显示轻量 Chip、用户态状态、只读“查看详情”和次级描边“恢复上一版本”。异常状态才显示原核对／版本选择／外部 CSV／Legacy previous 入口；所有底层 guard 与事务语义保持。风险说明放入原 native Modal，取消零写入；CSV 生成／Share direct TAP／取消流程、Home／Drawer／Font Preference 不变。复用 token、五档字体、native 控件，Chip／标题允许 Flex wrap；不新增组件、图标或动画。测试结果与文件范围见 data-safety-ui-report.md。状态：DATA SAFETY UI OPTIMIZATION CODE COMPLETE / WAITING FOR USER TRUE DEVICE UI REVIEW；Computer Use NONE。下文 V2 实现记录及旧 UI 常驻诊断说明保留作历史，不授权回退本轮 UI 决策。

---

# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

Home／Add／Detail／Sell History 仅增加只读提示与必要保存禁用；Domain 门禁仍是最终保护。只读 Detail 入口仅读，不隐式重算；正常模式保持原规则。Data Safety 沿用当前 token／flutter-nav、native button／ActionSheet／Modal／file picker，提供重新核对、previous 新版本恢复、明确版本选择和 CSV 恢复。取消中性；恢复是新 publish，不直接覆盖 current。无新 WXSS／图标／动画／组件，Drawer 和 Font 规范保持，Swipe SUSPENDED。Export／Send CSV direct TAP 与 cancel 规范保持。

---

# UI_SPEC — 原生微信小程序 UI 规范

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


## 2026-10-04 Phase 2D-A（当前授权范围）

正式页面 pages/data-safety/index：备份与恢复；section=export 仅显示外部备份，标题导出 CSV。复用 flutter-nav、原字体 profile、外层白卡 / 浅色 2×2 摘要面板 / 既有 spacing / typography / radius / surface token，不新增组件或 UI framework。摘要包含四表全部行，生成文件和通过原生文件出口是两个不同状态；未转发 / 取消不得显示外部备份已就绪，真实文件错误保留分阶段诊断。原生 wx.shareFileMessage 主动按钮转发，取消中性，可再次转发。

Home 原正式 Import overlay 增加只读整体恢复 / 隐藏记录 / 归档资产 / 同名组及重复 warning；保留原四表计数、资产名、原 warnings、取消和原生最终确认，不另建 commit。明确四表替换、按 ID 保留、不追加 / 合并 / 按名称去重、建议先导出。

本机恢复点 VALID / MISSING / INVALID / UNAVAILABLE；有效时只有“查看恢复点”展开摘要，不提供 Restore 按钮。固定恢复暂未开放说明：为避免异常情况下的数据覆盖风险，恢复功能将在安全校验完善后开放。2D-B 事务恢复阻塞。Drawer Export 占位替换为真实路由，新增“备份与恢复”行，复用 file/action/primary；仅接线，不修改 Revision02 已批准交互。Swipe SUSPENDED。原标准图标、字体及 Home Filter Motion 保持，真机新增流程待用户验收，不写 PASS。见 docs/phase2d-report.md。


## 2026-10-04 Home Overview Filter Motion（当前授权增量）

CURRENT/HOLDING/WATCHING/CLEARED 继续原地即时筛选，四个 native button 的 tap/aria、布局、分隔线、图标和 typography 不变。将已批准的 .28 白色半透明背景 + inset 2rpx/.65 白色描边移到唯一共享 selection-indicator；radius24rpx 保持。纯装饰 absolute 层 pointer-events:none，置于按钮/分隔线下方。宽度为扣除三条1rpx分隔线后的单列宽度；位置仅由现有 filter class 控制 translate3d，transition transform 180ms cubic-bezier(.2,.8,.2,1)。不增加 JS 状态、timer、每帧 setData、WXS 或文字动画；首次 CURRENT 零偏移无入场，reload/onShow 不重播，快速点击以最新 filter 为目标。Home TS/VM/业务逻辑及 Drawer 不修改。代码与静态验证不代表真机动效 PASS；等待用户反馈 Filter Motion SMOOTH / ISSUES。见 docs/home-filter-motion-report.md。

## 2026-10-04 Drawer Revision02 最终真机基线（覆盖下文历史等待/失败状态）

**DRAWER INTERACTION FIX REVISION 02 COMPLETE**。用户最终真机确认 Menu Reliability（Settings/Import/Export）、Mask Close、CSV Cancel、Background Scroll Lock、Scroll Restore 五项全部 PASS；Drawer Interaction Fix Revision02 PASS，True Device Review PASS。

Hamburger OPEN；Menu native tap → Component TS → Page Action；Mask tap CLOSE；Drawer 打开时背景双向 LOCKED，关闭时原位置/普通上下滚动/下拉刷新 RESTORED；Drawer 自身纵向滚动继续 native scroll-view。

Swipe-to-Close **SUSPENDED**，属于 Optional Enhancement，不是 Drawer 完整性必需能力。只有用户明确再次要求才允许恢复 live binding，基础验收通过不构成恢复授权。禁止 WXS 接管菜单 tap；dormant 实现/测试结果不得写成真实功能已启用。

choose-file / pick-media / picker 等用户主动取消默认属于 **NEUTRAL USER ACTION**，不显示红色错误；真实 API/权限、读取、解析、校验失败才进入 Error。该约束用于后续开发，本次不扩大代码修改。

本次只做文档闭环，保留已有 Automation672 PASS / 0FAIL、TypeScript strict PASS；不重跑/重生成测试、不修改 Drawer 代码、不移除开发日志、不进入Phase2D。详见 docs/drawer-interaction-revision02-report.md。

## 2026-10-04 Drawer Revision02 实现记录（最终验收以上节为准）

Revision01 真机复验 FAIL：Settings 偶发只关闭、Mask 不关闭、选择取消显示错误、背景双向隔离不全。普通菜单仍 native bindtap，Panel catchtap noop 在菜单执行后阻止向上冒泡；Mask 只 tap/move，不接 start/end/cancel。Settings 合法动作先捕获，由 Home 同一 owner 确认关闭/位置恢复后执行，不被 busy 或 observer 吞掉，无动画 timeout。明确 Mask z0/Panel z1/Open pointerauto，原宽度、圆角、字体和 motion 不变。

用户本轮允许 fixed freeze 代替已真机失败的单纯 overflow：开启瞬间一次 selector query 捕获 viewport scrollTop + Home height，Home fixed top=-scrollTop、同高 spacer、page-meta first-root fixed/hidden；关闭 render commit 后一次 native pageScrollTo duration0 恢复原位，closed root overflow:auto。原 native Drawer scroll-view 纵向滚动与 Home closed 下拉保留；禁止 per-frame setData/scroll/query、global disableScroll。CSV picker cancel 只在新 UI adapter 中变为 undefined + silent return，原 CSV parser/validation/Storage 不变，真实失败仍显示错误。临时 develop/userMode 隔离日志记录 page-lock:on/off，无拖动日志。最终 DRAWER INTERACTION FIX REVISION 02 COMPLETE，五项用户真机验收 PASS，Swipe SUSPENDED，Computer Use NONE。

## 2026-10-04 Drawer 真机交互修复历史（最终验收以上节为准）

Menu / Background Scroll / Swipe 真机均 FAIL。可靠性按 Menu → Mask → page scroll lock → native Drawer vertical scroll → 原动效 → Swipe 排序。普通菜单 bindtap 直接进 Component TS，不再由 WXS 允许/拒绝。当前 WXS 已从实际 WXML 断开，先验收 Menu，再验收 Scroll，两关真机 PASS 后再修 Swipe。Home 首节点 page-meta 只动态控制根 overflow，不改变 font/layout/scrollTop；关闭恢复空 page-style，保留原下拉刷新，打开时回调禁止 reload。Drawer scroll-view 不安装吞掉纵向触摸的 handler；Mask 捕获完整 touch lifecycle，菜单/样式/字体/动效不变。仅开发版且非 userMode 输出临时状态 console，无高频日志或 Storage。详见 docs/drawer-interaction-fix-report.md。当前 CODE COMPLETE / WAITING FOR TRUE DEVICE RE-REVIEW；Computer Use NONE。

## 2026-10-04 Font Size Settings（最新授权字体偏好）

正式设置页支持小/较小/标准/较大/大五档原生 Slider 和固定 demo Mini UI Preview；只显示字体大小设置。Draft 只影响 Preview（含显式标准 profile，以隔离 saved 父级变量），保存才影响正式页面。独立 UI Preference key，不进入交易数据/CSV/备份；退出无确认，丢弃未保存修改。Drawer“偏好设置 → 设置”是真实入口，覆盖旧占位删除要求；使用原 app-icon `setting`，不恢复更新/关于/清仓入口，不改变 Drawer 菜单关闭和左滑动效。

字体唯一来源 ui-adapter/font-profiles.ts 的预计算语义表，详见 docs/font-size-profiles.md。标准档不覆盖生产根节点 token；25 个字号 + 7 个像素行高基准精确一致。各正式页根节点与共享组件显式 fontStyle，维持原 isolated 样式边界，不依赖 page 变量自动穿透。仅非标准档字号/对应行高改变；输入文字高度允许增长但不低于原44/52rpx；持仓数字允许换行避免裁切，标准档保持原显示。Overview4列、清仓2×2、导航胶囊避让/ellipsis、图标尺寸、间距、安全区、触摸范围不变。原生 ActionSheet/Modal/Picker/键盘等系统外观不受偏好控制。Verify 仍标准档。真实布局与 Slider 对齐待用户六图，禁止提前宣称真机 PASS。

## 2026-10-04 Batch02 Revision01：总览选中态与重新开仓

本轮只增强既有四列selected：白色半透明背景 .16→.28，inset 2rpx白色描边透明度 .65，统一用于CURRENT/HOLDING/WATCHING/CLEARED。不新增TabBar，不改渐变、尺寸、间距、图标、数字含义或字号/字重；内描边不参与布局、不使用scale。实际视觉待用户截图，不声称Selected PASS。

共享清仓卡头部新增轻量“重新开仓”，复用compact button/label token与现有app-icon add/sm/primary，无底部CTA。按钮使用catchtap、hover-stop-propagation与独立触摸反馈；其余资产名、数据区及内边距继续整卡history跳转。2×2数据层级和Drawer清理继续保留。只在清仓组件新增按钮字体声明，不改变其数据字体或全局token。

重新开仓是原overviewId新增Buy，不是恢复旧Buy、Rollback或手工status。两页用现有cleared query重新核对ID、有效性、dr/archived与持仓，导航防双击；进入Detail通过`openBuy=1&source=reopen`只读加载，ready后一次性调用既有openForm('buy')，复用原native picker/input、validation、saving guard与context.detail.save/addBuy。取消/返回0 write，intent不进Storage；onShow不重新弹，提交前再次核对清仓。成功保留当前Detail并reload，既有查询自然从CLEARED变HOLDING，历史Sell/Parameter/旧Buy保留，不新增Overview或手工状态。inspect继续只读。

Drawer动效、Loading150ms、所有服务/Domain/Repository/Storage/CSV冻结。Computer Use NONE。最新状态为**UI OPTIMIZATION BATCH 02 REVISION 01 CODE COMPLETE / WAITING FOR USER SCREENSHOT REVIEW**；下文“无按钮”仅指第一版/底部查看记录，不禁止本轮明确批准的header action。

## 2026-10-04 Batch02：清仓卡片与 Drawer（最新批准产品决策）

本节覆盖下文 Batch01 的清仓按钮、整卡不可点击和 Drawer 清仓入口要求；旧截图保留作历史证据，不得据此恢复已删除控件。用户明确批准清仓卡片视觉重排，本次仅其排版采用现有 token，其他页面字号、全局 token 和交互规范不变。真机视觉验收：**WAITING FOR USER SCREENSHOT REVIEW**。

Home CLEARED 与独立已清仓页复用同一 cleared-asset-card。整张白卡绑定既有 history `{id}` 事件，保留父页面的清仓查询、过期状态保护及 inspect 传播。取消“查看记录”按钮、专用图标、footer 和占位；原生 view hover-class 提供轻微 opacity 反馈，不增加 CTA、计时器或 setData。

资产名置顶；浅色数据面板使用两列两行，依次为卖出次数、累计卖出数量、累计盈亏、最近卖出日期。面板内部居中，标签在上、值在下。复用 card/panel radius、card shadow、border/surface、spacing 和 typography token：名称34rpx/500，标签24rpx/400，普通值28rpx/500，盈亏32rpx/600，日期24rpx/400且 muted。盈亏继续正红粉、负绿；所有格式化 VM 字段原样显示，大数字允许换行，不裁切数值。

Drawer 仅移除重复“已清仓资产”行及 action；首页 CLEARED 原地筛选、独立 cleared-assets 路由保留。导入数据库、导出 CSV 原占位、数据管理标题、开发验收隔离与 Drawer 动效保持。无新增框架、图标资源或系统控件自绘；Computer Use：NONE。

## 2026-10-04 UX Polish Addendum（OPT-017/018/019）

用户批准Typography token consolidation、Drawer motion、Loading presentation。`--type-*`统一语义来源，全部原font-size/font-weight/line-height/font-family解析值保持Approved Baseline；不用建议范围机械缩字号，不引入字体文件，系统sans-serif fallback保持。详见docs/typography-inventory.md与docs/ux-polish-report.md。

唯一Drawer保持mounted、open class控制，transform220ms/mask opacity200ms；关闭即禁用pointer、visibility延迟到退出结束，CSS当前状态处理反向切换，无逐帧setData/JS固定卸载timeout。不得借动效修改菜单或品牌视觉。

统一FAST_LOAD_THRESHOLD_MS=150，initial ready=false/loading=false，内容/真empty仅ready后展示；未完成且过阈值才显示现有loader。已有内容reload保持可见，成功替换VM、失败显示错误并保留旧数据；saving按钮busy防重不变，不增加全页overlay/中间Loading路由。UI adapter计时器不进入Domain/Storage，unload取消、拒绝过期回调。同步读取不人为延时，同步JS阻塞不能靠timer绘制loader。

目前UX POLISH CODE COMPLETE / WAITING FOR USER MOTION REVIEW；字体截图、Drawer SMOOTH/ISSUES、Loading FLASH YES/NO待用户真机确认，不能提前标记动效或无闪屏PASS。

## 2026-10-04 用户批准 Batch 01 差异

**USER APPROVED DEVIATION**，详细结果见 docs/ui-optimization-batch-01-report.md。以下覆盖旧版基准对应位置，不得误当 Flutter parity bug 恢复：Home nav Refresh、Detail无业务Star、Add input Search、清仓chevron/逐卡副标题隐藏；Detail入口改“查看卖出记录”，持仓数仅holding header；Home总览四列变CURRENT/HOLDING/WATCHING/CLEARED原位filter，白色半透明selected，不加独立Tab、不改gradient/tokens/typography。

Add整体主视觉/底部Save保持，标准search/star/refresh资源与映射保留备用。清仓Info Banner/独立页面/Drawer入口保留，两页共享cleared-asset-card及原四统计/查看记录。Home chips保留。普通模式隔离开发验收和无业务应用占位。普通create/rename采用Application exact duplicate guard，原生Modal确认打开已有资产且首次入口0write；CSV/底层不去重。

HOLD OPT-007/010/011/013；REJECT OPT-012/014。已批准旧真机证据不覆盖。Batch01实际截图仍PENDING，不能声称新视觉PASS；其余规范继续约束后续开发。

适用：本轮 Phase 2C UI Bugfix 和之后所有用户可见 UI 工作。先读本文件与 ICON_MAP.md，再改 UI。已批准页面不重新设计；业务及 Storage 冻结。

## 1. Visual Source Priority

Flutter Screenshot > Approved WeChat Baseline > Flutter Source > UI_SPEC > Inference。

Flutter 六图在 docs/visual/flutter-baseline；微信已批准 round-02 / phase2b-round-01，以及Phase 2C的phase2c-round-01。2026-10-03用户明确完成真机验收并批准 docs/visual/wechat-actual/ui-system-consolidation-01/ 为 APPROVED UI SYSTEM BASELINE。三张关键真机证据06_sell_history_action_sheet_true_device.png、07_rollback_modal_true_device.png、08_cleared_nonempty_true_device.png不得覆盖或重新生成；unusable-captures不属于批准证据。真机裁切/残缺图标属于 Bug，不可称为平台差异。

## 2. Color Tokens

兼容保留 styles/tokens.wxss 全部旧名称和值。页面 #F6F7FB；primary #4F63F6 / dark #4054E8 / light #6A7BFF；text #172033；muted #7B8499；border #E9ECF3；danger #FF4D67；success #12A66A。白色卡片，soft-blue #F0F3FF / soft-green #EFFAF4 / soft-red #FFEEF2；输入 #F8F9FD；data-panel #FAFBFF；Drawer #F5F5FD。原有 Home 渐变保留。

新增语义 alias 指向旧值，不全局改名。图标构建配置的调色板必须与这些 token 相同，静态检查防漂移。disabled 用原有保存按钮 opacity .55，不发明新颜色。正收益含零 danger，负收益 success；价格业务语义不改。

## 3. Typography Levels

| 语义 | 当前 rpx | 规则 |
|---|---|---|
| Navigation / Add 标题 | 38 | 既有 --font-nav / --font-add-title |
| Home 卡片名 | 34 | --font-asset-name |
| History 摘要 / Detail section | 36 | 与总览标题同数值，保留不同语义 |
| Cleared 名称 / 表单标题 | 32 | 不机械改成 Home 卡片名字号 |
| Summary label | 30 | --font-overview-label |
| 卡片 Label / Value / Chip | 24 / 28 / 24 | 既有 tokens |
| Detail / History Label / Value | 28 / 30 | 更密集交易字段，新增 record aliases |
| Cleared Label / Value（Batch02） | 24 / 28；盈亏32、日期24 | 2×2 汇总板，复用当前卡片 typography；旧20/26 token保留但本卡不再引用 |
| Helper | 28 | 既有 --font-helper；表单辅助 24 保留 |
| Primary Button / FAB | 36 / 32 | 既有 tokens；小 action / modal form 28 |
| Drawer 标题 | 44 | 既有 --font-drawer-title |

保留 approved weight 与 line-height，尤其 form heading 800 与 Home 名称 500 不做全局重排。显示精度属于 view-model，不能写回原值。

## 4. Spacing Scale

基础辅助 8 / 10 / 12 / 16 / 20 / 24 / 28 / 32 / 40 / 48 rpx；card gap 24、普通页面左右 32、Add 左右 40。旧 --space-xs=10 与 --space-sm=16 保留。28 是卡片内 padding，32 是页面 gutter；30 是 Home 总览上 padding，非相同语义，不机械合并。Add 的 44 / 60 / 72 / 76 和 Drawer section 的 52 属已批准特殊布局，记录为例外，不擅改。

## 5. Radius Scale

旧 card 36、overview 40、panel 28、input 24、button 28、FAB 32、Drawer 48、menu 36、pill 999 全保留。Detail / History record 32、date 24、Cleared notice 20 / action pill 40 是已批准语义例外。新增 alias 指向稳定值。

## 6. Icon Levels / Containers

主要标准图标家族：TDesign Icons SVG 0.4.7，官方资源预生成本地透明 PNG。只有 app-icon 渲染标准 UI 图标，不使用文本符号、emoji、手绘 SVG 或第二图标库。详见 ICON_MAP.md。

等级取自 baseline：xs 32（提示）、sm 36（行内/交易菜单/小按钮）、control 40（业务选择行）、md 44（卡片菜单）、action 48（Drawer/FAB）、lg 52（Navigation/Input）、xl 68（清仓空态）。History 空态 display 104 属空态主视觉等级。Navigation 保留 max 28px 平台限制。尺寸由语义 level 决定，页面不可写任意图标尺寸。

app-icon 的 host 与内部 container 统一 flex 居中、flex-shrink:0；image aspectFit，占满容器；图标不自行设置 margin/translate 对齐。按钮仍负责点击范围，Navigation 44px、卡片菜单 88rpx、交易菜单 48/64rpx 既有范围保留。图标与文字间距由按钮 gap / leading 容器负责。

普通图标统一 outline / 2-unit 源 stroke；info-circle-filled 是提示语义例外；star 与 star-filled 是明确未选/已选配对，不新增星标业务。保留的特殊 illustration 必须在 inventory 的 KEEP 清单中，不能将新标准图标伪装成插画。

## 7. Button System

普通原生 button：min-height 96、radius 28、font 28；Add 保存 104 / font36，Detail 表单保存 88 / font28，紧凑 action 80 / font28；Home FAB 112。这些语义不同，不全局统一高度。

统一 tokens：button default / form / compact / add / FAB height，以及 icon-gap=16（紧凑）/20（FAB）。清仓“查看记录”使用 action-primary / button-icon 容器；颜色、font、min-height、gap 从同一 token 系统读取，不新增独立设计。Danger 用 danger token/native confirmColor；Secondary 白底 primary 文本；Text Action 无装饰；Icon Button 透明且具有可访问名称。disabled 保留 approved opacity，不通过 disabled 图标实现禁用。

## 8. Input System

全部 native input / picker。Add：padding28、radius24、字38、输入内容高52，search leading52；整体约108rpx，是名称输入。Buy / Sell / Dividend / Parameters：容器 min96、padding24×28、字30、内容高44、suffix28、placeholder muted。Home rename 内容高56/padding24 保留。focus primary，invalid danger；数字 precision/validation 属业务，不能因统一 UI 改动。

## 9. Card System

优先复用 asset-card（Home）；交易 record 的 date block 与 metrics 相似但布局不同，本轮仅统一低风险 tokens，不抽大组件。白卡 border 1rpx + 原 shadow-card，按语义 radius 保留。新增卡片需证明 Flutter 来源，不随意添加装饰。

## 10. Navigation

唯一 flutter-nav。沿用 navigation-layout 的胶囊避让、安全区和固定导航，不创建平行导航。导航按钮旧 translateY(-50%) 是相对 50% 的正确居中，不是图标 offset hack；标题 translate(-50%,-50%) 同理保留。

## 11. Drawer

唯一 flutter-drawer：宽84.5%、原渐变/banner/menu card、scroll-view 和遮罩保持。负位置 glow 是裁剪装饰，保留。标准 leading 图标统一 app-icon；业务品牌 auto-graph 保留。导出仍占位，不借 UI 改造新增功能。

2026-10-04 用户授权 Drawer Interaction Polish：已打开 Drawer 支持左向跟手关闭，仍只由 Hamburger 打开，不增加页面边缘/全局手势。WXS 直接更新 transform/opacity；拖动时两者临时关闭 transition，释放后恢复原 Drawer 220ms cubic-bezier(.2,0,0,1) / Mask 200ms ease。10px 左移且水平位移 > 垂直位移 × 1.2 才接管；垂直/右向优先手势不消费，保持原生 scroll-view。位移限制 [-Drawer width,0]，遮罩剩余展开比例同步变化。28% 宽度或最近100ms左向速度至少 .65px/ms且距离至少32px关闭，否则回弹；取消总是回弹。菜单轻微手抖仍可点击，明确拖动后的尾随 tap 被过滤，下一次独立点击恢复。菜单、图标、宽度、布局不变。代码测试不能证明真机跟手/滚动流畅度，按 docs/drawer-swipe-report.md 等待用户 A–D 验收。

## 12. Floating Action Button

保留 Home / Detail 各自已批准位置与 padding、安全区；同一 add 图标使用 TDesign add + white，图标48、文字32、min112、radius32、shadow-fab。不新增 FAB component，两个布局差异仍由各页容器处理。

## 13. Empty State

清仓空态严格沿用 Flutter 文案、背景圆和边框；标准 archive semantic 映射为 TDesign folder（官方没有 archive 名称）。History 空态 history / danger / display104。Home wallet 属当前 approved 插画例外。明确区分读取失败与空态，禁止错误时展示空列表。开发视觉空态预览必须标注且只读。

## 14. Dialog / Modal

危险确认使用 wx.showModal，正文保持原文，confirmColor danger。Sell History 撤回用 title“撤回卖出”、正文“确定要撤回这条卖出记录吗？撤回后将恢复买入记录的剩余数量。”、cancel“取消”、confirm“确定撤回”。确认后保留既有 revision/relation/duplicate/Storage/inspect 保护。

已批准的数据输入表单、名称修改和导入预览是业务内容面板，继续 native input / picker + WXML，不强行改成系统 Alert；不增加自绘危险确认弹窗。

## 15. ActionSheet

标准三点菜单必须 wx.showActionSheet。History itemList 仅“卖出撤回”；Detail 保留“卖出/删除”；Home 保留既有条目。取消为 0 write、无业务错误。API 非取消失败需可见错误，禁止悄悄退回自绘 Popover。原有“添加操作”是有说明和图标的 approved 业务选择面板，保留，区别于三点系统菜单。

## 16. Status Chip

asset-card 原 pill、24字、padding10×20、holding soft-green/success 与 watching soft-blue/primary 保留。archived / cleared 判定属于业务，不更改。

## 17. Data Card

Home 3列 + 2列，Detail 2×2，History 日期块 + 2×2，Cleared 独立2×2。共享 data panel surface/border/radius token，禁止为了复用改变信息结构。

## 18. Date Block

Detail / History 共用112×136、radius24、背景soft-blue、gap8、year28/day30；可抽 token，不创建仅包装两个 text 的深层组件。日期解析不修改。

## 19. Danger Action

菜单与确认是原生 UI；执行只调用既有 service，不在页面更新多张表。取消不提交；操作时按钮 busy；确认 token 在成功或失败后消费，读回失败不可再执行同一命令。服务层冻结。

## 20. Platform Difference Rules / Change Risk

可接受：系统胶囊、安全区、原生 ActionSheet/Modal/Picker 的 iOS/Android 样式、字体栅格化。不可接受：残缺/裁切/乱码图标、点击范围错位、信息缺失、按钮不可用。Simulator PASS 不等于真机 PASS。

本轮用户真机结论：PASS WITH ACCEPTABLE PLATFORM DIFFERENCES。Sell History微信原生ActionSheet的深色主题属于微信/系统主题差异，接受；Rollback原生Modal与Cleared完整图标均PASS，Add Asset作为额外视觉回归PASS。页面视觉跟随Flutter / Approved WeChat Baseline，系统交互跟随WeChat Native，不重新自绘系统控件。

LOW：标准图标替换、token alias、flex container；MEDIUM：仅稳定重复语义的 app-icon。HIGH：approved layout、navigation、全局spacing/typography重排；不擅改。代码修改后按影响范围编译、截图复核并执行要求的回归与test:ui-system；默认Screenshot-Driven，Computer Use仅用于必要的单一验证。只有文档/状态闭环且无代码修改时，记录已有通过结果，不重复跑整套测试。
