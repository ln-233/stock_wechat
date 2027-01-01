# Drawer Interaction Fix — true-device re-review

> Revision01 真机复验已 FAIL：Settings 偶发只退出、Mask 点击不关闭、CSV Cancel 被当成错误、背景双向滚动未完整锁定。此报告保留历史实施与模型记录，不代表已修好。最新修复/验收入口是 [drawer-interaction-revision02-report.md](drawer-interaction-revision02-report.md)，Swipe 继续 SUSPENDED。

2026-10-04 · **DRAWER INTERACTION FIX CODE COMPLETE**

**WAITING FOR TRUE DEVICE RE-REVIEW**

## 真机事实与本轮范围

| 项目 | 用户已报告的修复前结果 | 当前代码状态 |
|---|---|---|
| Drawer Menu | TRUE DEVICE FAIL | 普通 native tap 已接回 TS，待 Gate A 真机复验 |
| Background Scroll Isolation | TRUE DEVICE FAIL | 动态页面锁及 Mask 隔离已接线，待 Gate B 真机复验 |
| Drawer Swipe | TRUE DEVICE FAIL | 暂时停用；A/B 真机通过前不继续 Swipe 修复 |

上一轮 527 项自动化 PASS 与后续字体设置的 605 项 PASS 均不能覆盖这三项真机失败。本轮不使用 Computer Use，不进入 Phase 2D。只修 Drawer 触摸接线、Home 页面滚动隔离及菜单关闭确认；不调整菜单内容或任何页面视觉。

## 诊断与修复

确定的架构问题：五个菜单全部绑定 `drawerSwipe.menuTap`，普通点击必须经 WXS 状态机再 callMethod 才到 action。此前模型直接调用 onConfig / menuTap，不能证明真实视图属性观察、原生事件传递或 owner 状态可靠。普通菜单依赖这条链是不必要的；真机没有进入 WXS、误 suppress 或节点分发失败的具体位置尚无真机证据，不能伪称已定位。

另一个可直接确认的问题：Home 没有 page root scroll lock，单个 Mask catchtouchmove 无法构成完整背景隔离。还发现 Home busy 时 action 先 return、不确认 Drawer close，可能使 Component WeakSet pending 锁持续，Mask/其他菜单也被锁；现已先关闭并确认属性，再维持原 busy 业务拒绝规则。

- Drawer WXML：所有菜单 `bindtap="action"` → Component TS → 原 Home `drawerAction`。移除 WXS module、配置 observer、shell touch 及 menuTap 接线，避免旧 setStyle / preventDefault / suppressTap 干扰基础交互。swipe.wxs 文件本身保持原字节，不加载执行。
- Mask：catchtap 仍 close，增加 catchtouchstart/end/cancel，保留 catchtouchmove。handler 为无数据更新的 noop；隔离由 catch 事件语义与页面根锁共同承担，Mask 不负责拖动。
- Home 首节点：唯一 `<page-meta page-style="{{pageScrollLocked ? 'overflow:hidden;' : ''}}" />`。open/close 一个 setData 原子同步 drawerOpen 与 pageScrollLocked；关闭恢复原页面样式，不固定 root、不设置高度、不记录/强拉 scrollTop。
- Home 下拉：保留原页面 JSON `enablePullDownRefresh:true`。锁定期间 callback 不 reload，若平台仍发出回调则立即 stopPullDownRefresh；关闭恢复原 reload。页面根 overflow 是手势阻断方案，回调 guard 是业务防护，实际下拉物理效果仍必须 Gate B 验证，不能据静态检查宣称真机已禁止。
- Drawer 自己的 native scroll-view 和层级保持；shell 没有 catchtouchmove，不消费纵向触摸。只有 Mask 接隔离事件。
- TEMP develop console：`[drawer-interaction] menu:settings/import/export/...`、`mask-close`，包含 open/pending/swipe:suspended。仅 development prop + isDevelopment（包含非 userMode）启用，无每帧日志、setData、Storage。当前 Swipe 不执行，因此不增加伪装的 WXS touch debug；A/B 通过后再为实际 Swipe 修复补 touch 状态诊断。

page-meta 的 first-root 约束、page-style 根节点样式和基础库 >=2.9.0 支持通过 [微信官方 page-meta 文档](https://developers.weixin.qq.com/miniprogram/dev/component/page-meta.html) 实际读取确认。当前 private config 基础库 3.17.3；未盲加 enable-pull-down-refresh 等不存在于该属性表的字段，未修改 project/private config 或 miniprogramRoot。

## 文件与边界

生产修改仅四个文件：

1. miniprogram/components/flutter-drawer/index.wxml
2. miniprogram/components/flutter-drawer/index.ts
3. miniprogram/pages/home/index.wxml
4. miniprogram/pages/home/index.ts

测试/审计：新增 tests/drawer-interaction.cjs、tests/drawer-interaction-compat.cjs、tools/drawer-interaction-audit.cjs 和 npm test:drawer-interaction。font-size-compat 仅增加已知四文件 UI 接线的精确归一化，保留原业务 token 对比；drawer-swipe 32 项全部保留，更新一个 live binding 断言为 WXS 已暂停，报告明确标识其余为 dormant model regression。新 28 项实际解析 WXML 树、按真实菜单/父事件属性分发到实际编译 TS，并有错误菜单接线、缺 Mask 隔离、page-meta 顺序错误的反向检查。

不可把解析 WXML + 模型分发说成真实微信事件/滚动验收。测试覆盖静态 owner 层级、原子锁与恢复、菜单原有路由/chooser/占位、busy 后 pending 解锁、Mask、下拉 guard、无 scrollTop 重设、开发/userMode 隔离和零写入。原有字体/Settings/Core 测试保留；未删测试或降低业务断言。

未修改 Drawer WXSS/JSON、swipe.wxs、Settings 页面、字体偏好、Filter、Reopen、Cleared 卡片、Domain/Repository/Storage/CSV/交易规则；未开发 CSV Export。宽度84.5%、Drawer220ms cubic-bezier(.2,0,0,1)、Mask200ms ease 原样保留。Approved 真机证据不覆盖。

## 自动化与范围审计

最终 **633 PASS / 0 FAIL**（原605 + 新28）；TypeScript strict PASS；WXML/JSON/resources 静态检查 PASS，7个注册页面、12个 WXML。

| 命令 | PASS | FAIL |
|---|---:|---:|
| npm test | 120 | 0 |
| npm run test:acceptance | 18 | 0 |
| npm run test:ui | 47 | 0 |
| npm run test:csv-import | 18 | 0 |
| npm run test:phase2b | 72 | 0 |
| npm run test:phase2c | 67 | 0 |
| npm run test:ui-system | 16 | 0 |
| npm run test:ui-optimization | 62 | 0 |
| npm run test:ux-polish | 30 | 0 |
| npm run test:batch02-revision01 | 45 | 0 |
| npm run test:drawer-swipe（dormant model） | 32 | 0 |
| npm run test:font-settings | 78 | 0 |
| npm run test:drawer-interaction | 28 | 0 |
| **合计** | **633** | **0** |

全部命令及退出码记录在 docs/drawer-interaction-regression.log，新增断言详情见 docs/drawer-interaction-test-results.json。32项 dormant WXS 测试保留为纯模型回归，不能计为 live Swipe 已实现/可用。

docs/drawer-interaction-baseline.json 是当前修复前快照，不覆盖。审计核对全部生产文件、Flutter reference、Frozen Core、批准图像，Settings/Typography/Reopen/Cleared 等非授权文件字节保持。

docs/drawer-interaction-safety-audit.json 最终：Production Modified 4，Production Scope Violations / Added 0，Flutter Modified / Added 0，Frozen Modified 0，Evidence Modified 0。生产层没有业务规则/存储/CSV变更；Home修改限UI锁定、关闭确认与锁定时刷新防护。审计工具、测试、npm脚本、AGENTS/UI_SPEC/旧状态纠正及本报告/结果为辅助文件修改。

## 分关真机验收

**现在只请求 Gate A — MENU**：重新编译上传真机，Hamburger 打开 Drawer，分别点击 Settings、Import、Export，每次重新打开。Settings 应进入现有设置页；Import 应打开现有文件选择（可取消，不需要提交导入）；Export 保留“CSV 导出界面尚未迁移”提示。开发环境可额外点 Verify/Transfer，普通 userMode 不应出现开发项。

请反馈 **Drawer Menu：PASS / FAIL**。若失败，说明哪个按钮、Mask 能否关闭，以及开发版 console 是否出现 `[drawer-interaction] menu:...` 和 open/pending 值。

Gate A PASS 后才请求 Gate B：Home 滚到中间 → 开 Drawer → Drawer/Mask 上下拖 → 背景不动、内容可滚时独立滚 → 关闭后位置保留、正常滚动/下拉恢复。反馈 Background Scroll PASS / FAIL。若 page root lock 仍无法阻断特定平台的 pull-down/滚动，按真机结果修正，不宣称本轮已通过。

A/B 真机 PASS 后才恢复并修复 Swipe、再请求 Gate C（半拖跟手关闭、少拖回弹、快滑关闭、纵向不误关）。**当前 Swipe 预期不响应，是明确停用状态，不能把它算作已修好。**
