# Drawer Interaction Fix — Revision 02

2026-10-04 · **DRAWER INTERACTION FIX REVISION 02 COMPLETE**

**Drawer Interaction Fix Revision 02：PASS** · **True Device Review：PASS**

Swipe **SUSPENDED** · Computer Use **NONE** · 基础交互正式关闭。

## 真机事实

用户已完成 Revision02 真机复验并明确确认以下五项全部 PASS；此结论来自用户真机反馈，不由自动化推断。

| 真机验收 | 最终结果 | 用户确认的行为 |
|---|---|---|
| Menu Reliability | PASS | Settings / Import / Export 点击可靠，无“只关闭不导航” |
| Mask Close | PASS | 右侧灰色区域点击稳定关闭 Drawer |
| CSV Cancel | PASS | 取消静默返回、无红色错误、不改正式数据，后续仍可导入 |
| Background Scroll Lock | PASS | Drawer 打开时 Home 上下方向均不滚动，Mask 拖动不滚 Home |
| Scroll Restore | PASS | 关闭后恢复原位置，普通上下滚动及下拉刷新恢复 |

Revision01 的四项失败保留为历史问题，已由上述 Revision02 真机结果关闭。Swipe 的旧失败不纳入基础交互 PASS；它继续 SUSPENDED。

## 问题与具体修复

### Menu / Settings

可直接确认的错误路径：Home 在关闭后检查 busy，导致合法 Settings tap 在 busy 时只关闭、不导航。Settings 为既有只读导航，现在单独保留其执行权限，其他既有动作仍受原 busy 保护。未修改 Settings UI、字体偏好或 navigateSettings 的返回标记逻辑。

Component 校验后以 immutable `pendingAction` 发送 action；Home 捕获字符串，把关闭/执行交给唯一 presentation owner。执行顺序：accepted action → commit drawerOpen/pageScrollLocked=false、解除 fixed → 原位置 native restore complete → execute captured action。CSS 动画独立，不等220/200ms timeout。setData 是真实 render-commit callback，不用“看 data 已变”猜视图提交。observer 重置组件防重锁不会删除 Home 所持 action。

UI owner 对 pending/epoch、旧回调、重复完成、unload 和恢复期防重复做保护。同步 Component delivery throw 释放其 WeakSet；导航 API fail 仍走原错误反馈、返回标记清理；同步导航 throw 也释放 action pending；位置恢复异常不能吞掉 accepted navigation。用户最终真机复验 Menu Reliability PASS，“只关闭不导航”问题关闭；这不将 busy 分支认定为历史问题的唯一根因。

Panel 添加 catchtap noop：先执行子菜单 bindtap，再在 Panel 阻断向上冒泡。Mask 为 sibling，不在菜单 bubble path；测试真实 WXML tree 的目标→祖先顺序，不再只调用独立 handler。

### Mask

删除上一轮 catchtouchstart/end/cancel，保留最简单的 catchtap close + catchtouchmove noop。额外 lifecycle 接线与 tap 生成的实际平台关系未拿到设备事件 trace，不以静态模型断言“唯一根因”；本次直接移除该不必要风险。

明确整 viewport Mask absolute top/right/bottom/left0、z0，Panel z1、overlay z60。Mask closed pointer-events:none，open auto；Panel 在上，不新增透明覆盖层。样式修改仅 z/pointer，宽度84.5%、Drawer220ms cubic-bezier(.2,0,0,1)、Mask200ms ease、字体/间距/品牌视觉均保留。关闭仍只发已有 close。

### CSV Cancel

新增 UI adapter 复用原 chooseCsvText，只识别原 chooser 阶段错误前缀 `文件选择未完成:` + 明确 cancel/canceled/cancelled。返回 undefined，Home 在 parser 前 silent return，finally 清 busy/importStatus。Import 开始时原 setData 就清 transient actionError，保留并新增回归；取消不 toast、不红色错误、不读文件、不解析、不 commit、不写 Storage、不改正式数据。

权限/API unavailable、读文件失败（即便读失败信息含 cancel）、CSV parse/validation 仍为真实错误。shared utils/verification-file.ts 保持字节不变，原 Verify 流程不改。新分类只针对 Home formal picker presentation，不改变 CSV Core/Domain/Storage。

### 完整背景冻结

用户真机已证明仅 overflow:hidden 不完整，本轮按明确授权升级 fixed freeze，无需再次让用户测试相同方案。

开启：单次 native selector query，viewport scrollOffset + Home boundingClientRect；只有有效结果才打开。捕获 scrollTop/height，Home fixed top=-scrollTop、同高 spacer 保持文档高度，首根 page-meta OPEN 明确 overflow:hidden + position:fixed/top0/width100%/height100%。内容 visual offset 独立于背景滚动方向，不靠 Mask move handler“拉回”。不在 query 前先展示未冻结的 Drawer。

关闭：原子解除 Drawer/lock/Home fixed/spacer，CLOSED 明确 overflow:auto；在 setData render-commit callback 中一次 wx.pageScrollTo({scrollTop:captured,duration:0})，完成后才执行捕获的菜单。没有每帧 query/setData/scrollTo，也没有动画计时器；开启/关闭过程重复请求、晚到 query 和卸载 callback 都受 epoch/state guard。

Drawer 保持自己的 native scroll-view，Panel 没有 touchmove interceptor。原 enablePullDownRefresh:true 不删除；锁期间 callback 不 reload、立即 stopPullDownRefresh；关闭恢复。用户最终真机确认双向 Background Scroll Lock 和 Scroll Restore 均 PASS，关闭后原位置、普通滚动和下拉刷新恢复；自动化模型仍只证明接线/次数/偏移与回调防护。

第一方 API 依据已实际读取：微信官方 [scrollOffset](https://developers.weixin.qq.com/miniprogram/dev/api/wxml/NodesRef.scrollOffset.html)、[pageScrollTo](https://developers.weixin.qq.com/miniprogram/dev/api/ui/scroll/wx.pageScrollTo.html)、[WXML event](https://developers.weixin.qq.com/miniprogram/dev/framework/view/wxml/event.html)。没有引入第三方 runtime 或未记录 API。

## 修改文件与边界

生产修改5个：

1. miniprogram/components/flutter-drawer/index.ts — immutable action、delivery throw 解锁。
2. miniprogram/components/flutter-drawer/index.wxml — Mask 简化、Panel tap barrier。
3. miniprogram/components/flutter-drawer/index.wxss — 显式 z/pointer，既有视觉 motion 保持。
4. miniprogram/pages/home/index.ts — 引用 UI owner、捕获动作、Settings busy 特例、silent picker cancel。
5. miniprogram/pages/home/index.wxml — page-meta fixed/restore、Home offset/spacer。

新增生产 UI adapter 2个：drawer-presentation.ts、import-file-picker.ts。无新页面/组件/图标/库。

新增测试：drawer-revision02.cjs（39项）、drawer-revision02-fixture.cjs、native-drawer-page.cjs、drawer-revision02-compat.cjs；npm test:drawer-revision02；新增 revision02 audit + 不覆盖的 baseline。旧页面 fixture 补真实 native selector/scroll API 和 setData callback，原633项保留。已有28项接线测试依据用户新 Mask/fixed 合同更新断言，32项 dormant Swipe 仍仅模型回归。精确 compatibility 去掉已知授权 UI 差异后逐 token/byte 比较历史源码，不对业务文件整文件放行；新增测试独立检查真正 live tree/事件时序/39项需求。

Settings/Font Preference/Reopen/Cleared Card/Filter/CSV Core/Domain/Repository/Storage/交易规则/Flutter 原项目均未修改，批准的真机图像没有覆盖。

## 自动化和范围审计

保留代码交付时的验证结果：**672 PASS / 0 FAIL**（原633项保留 + 新39项），**TypeScript strict PASS**。所有 npm 套件通过；WXML/JSON/resources 静态检查 PASS（7个注册页面、12个WXML）。每个命令退出码及输出见 docs/drawer-interaction-revision02-regression.log，39项新断言见 docs/drawer-interaction-revision02-test-results.json。本次只有状态/文档闭环，不重新运行自动化、不重新生成测试结果；结果文件中的当时待验收状态保留为历史记录，以本报告最终用户真机确认状态为准。

| 自动化 | PASS | FAIL |
|---|---:|---:|
| npm test | 120 | 0 |
| test:acceptance | 18 | 0 |
| test:ui | 47 | 0 |
| test:csv-import | 18 | 0 |
| test:phase2b | 72 | 0 |
| test:phase2c | 67 | 0 |
| test:ui-system | 16 | 0 |
| test:ui-optimization | 62 | 0 |
| test:ux-polish | 30 | 0 |
| test:batch02-revision01 | 45 | 0 |
| test:drawer-swipe（dormant model） | 32 | 0 |
| test:font-settings | 78 | 0 |
| test:drawer-interaction | 28 | 0 |
| test:drawer-revision02 | 39 | 0 |
| **合计** | **672** | **0** |

100次 Settings 模型循环 = 100次导航尝试，不等同于真机成功打开100次。实际菜单、Mask、取消、双向背景隔离及原位置恢复由用户另行完成真机验收，五项均 PASS。

审计见 docs/drawer-interaction-revision02-safety-audit.json，baseline 在修改前捕获；Flutter reference/Frozen Core/全部非授权生产/批准证据逐文件 hash 核对。只新增2个允许的 UI adapter。

最终：Production Modified 5、Added 2；修改/新增范围违规0；Flutter Modified/Added 0、Frozen Core Modified 0、Approved Evidence Modified 0。业务核心、Settings/Font Preference/Reopen/Cleared 等受保护文件0修改。

## 固定交互规范与最终关闭

| 职责 | 已固定基线 |
|---|---|
| Hamburger | OPEN |
| Menu | native tap → Component TS → Page Action |
| Mask | tap → CLOSE |
| Drawer Open | Background Page LOCKED |
| Drawer Close | Background Page RESTORED |
| Drawer Vertical Scroll | native scroll-view |
| Swipe-to-Close | SUSPENDED |

Swipe 是 Optional Enhancement，不是 Drawer 完整性的必要条件。除非用户明确再次要求，不得恢复 swipe.wxs live binding，尤其不得让 WXS 接管菜单 tap。dormant 实现/测试可以保留，其 PASS 不能写成真实 Swipe 已启用或真机通过。

文件/媒体选择器及类似 picker 的主动取消统一视为 **NEUTRAL USER ACTION**，默认不显示红色错误；真实 API/权限、读取、解析、校验失败仍属于 Error。该规范约束后续开发，本次不扩大已有取消处理的代码范围。

本次只更新本报告、UI_SPEC、component inventory、AGENTS 状态/规范；没有生产或测试代码修改，也未删除临时开发日志。保留 **Automation 672 PASS / 0 FAIL、TypeScript strict PASS、Flutter Original / Frozen Core / Business Core / CSV Core 0 modified** 的已有验证结果。

**DRAWER INTERACTION FIX REVISION 02 COMPLETE**。不进入Phase2D、不恢复Swipe、不继续调整Drawer；停止等待用户决定后续工作。
