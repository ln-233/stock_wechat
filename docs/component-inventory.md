# 2026-10-04 Data Safety 渐进式信息披露（当前 UI 规范）

本轮用户授权仅调整 pages/data-safety。正常 VALID_ACTIVE 隐藏诊断与内部 enum，恢复点显示轻量 Chip、用户态状态、只读“查看详情”和次级描边“恢复上一版本”。异常状态才显示原核对／版本选择／外部 CSV／Legacy previous 入口；所有底层 guard 与事务语义保持。风险说明放入原 native Modal，取消零写入；CSV 生成／Share direct TAP／取消流程、Home／Drawer／Font Preference 不变。复用 token、五档字体、native 控件，Chip／标题允许 Flex wrap；不新增组件、图标或动画。测试结果与文件范围见 data-safety-ui-report.md。状态：DATA SAFETY UI OPTIMIZATION CODE COMPLETE / WAITING FOR USER TRUE DEVICE UI REVIEW；Computer Use NONE。下文 V2 实现记录及旧 UI 常驻诊断说明保留作历史，不授权回退本轮 UI 决策。

---

# 2026-10-04 Snapshot V2 已批准实现（当前状态）

用户已明确授权 **IMPLEMENT SNAPSHOT V2**，覆盖下文历史 DESIGN ONLY／WAITING FOR APPROVAL／Phase 2D-B BLOCKED 状态。当前实现采用已批准 Dual Slot + Manifest + 小型 Recovery Anchor，业务 schemaVersion 仍为 1；旧设计和 STOP 原文仅作可追溯历史，不改变冻结安全语义。实现、验证和限制见 [snapshot-v2-implementation-report.md](snapshot-v2-implementation-report.md)，逐文件审计见 snapshot-v2-implementation-audit.json。V2 真机迁移／恢复验收尚未执行，不能把 Phase2D-A 真机 PASS 延伸至本阶段。

仍为 8 注册页面、13 WXML；没有新增 Custom Component 或深层渲染结构。必要只读反馈接在 Home／Add／Detail／Sell History；Data Safety 增加 native 确认／版本选择／恢复入口，复用现有框架和语义样式。新增六个存储／恢复模块属于数据安全层，不是 UI 渲染层。Drawer 的菜单、Mask、背景锁与 native scroll 基线保持；Swipe SUSPENDED。以下无 Recovery 等说明属于先前 2D-A 历史。

---

# Component Inventory (before consolidation)

## 2026-10-04 Phase 2D-A 当前增量

8 个已注册页面、13 个 WXML（原 7 / 12 + data-safety）；没有新增 Custom Component。pages/data-safety/index 复用 flutter-nav 和语义 token；export section 与安全摘要复用同一页面，native 文件出口、只读 previous 摘要，无 Recovery。Drawer 当前6个菜单定义：import / export / safety / settings 公共，transfer / verify 仍受开发模式隔离。safety 用既有 app-icon file/action/primary。Export 现为真实页面路由，覆盖下文旧占位记录；native tap → TS → Home 关闭/解锁/恢复后 action 不变，Mask/native scroll/motion 不变，Swipe SUSPENDED。新增只读 exporter、preflight、previous 服务/适配器不是渲染层或组件；CSV只文件数据、不入setData。所有业务/冻结源文件保持，已有批准截图不覆盖；真机文件出口/预检验收待用户。见 docs/phase2d-report.md。


## 2026-10-04 Drawer Revision02 最终基线（覆盖下文历史 Drawer 记录）

**DRAWER INTERACTION FIX REVISION 02 COMPLETE**；用户真机 Menu Reliability（Settings/Import/Export）、Mask Close、CSV Cancel、Background Scroll Lock、Scroll Restore 全部 PASS，True Device Review PASS。

- flutter-drawer：Hamburger 打开；菜单 native bindtap → Component TS → Page Action，动作先捕获，关闭状态不会吞掉导航。Settings 是现有真实公共入口，开发菜单继续环境/userMode隔离。
- Mask：tap → CLOSE；Panel tap barrier 保留子菜单正常执行；Drawer 内纵向滚动仍由 native scroll-view 负责。
- drawer-presentation：仅 UI 页面的开启位置捕获/背景双向锁、关闭原位置恢复，普通滚动/下拉恢复；不写业务/Storage。
- import-file-picker：Home picker 用户取消为 NEUTRAL USER ACTION，静默返回、无红色错误、无正式数据修改，后续导入可用；读取/解析/校验等真实错误保留。
- swipe.wxs：**dormant / SUSPENDED**，不参与 live menu 或 touch binding。Optional Enhancement 非完整性条件；未经用户明确再次要求，不得恢复。模型测试 PASS 不等于真实功能启用。

后续所有类似 choose-file/pick-media/picker 的主动取消默认不展示红色错误。原生交互、批准视觉、业务冻结保持。本次文档闭环不改代码，不重跑或重生成测试，保留672 PASS / 0 FAIL和TypeScript strict PASS，不进入Phase2D。

## Batch02 Revision01 当前增量（2026-10-04）

cleared-asset-card仍是两页唯一共享清仓卡。header重新开仓发reopen `{id}`，native catchtap阻止history冒泡，app-icon add/sm/primary与usingComponents注册恢复仅供该新动作；不恢复history footer。组件只展示props/发history与reopen，不读取Repository或执行交易。数据面板结构与字体保持。

ui-adapter/reopen-navigation.ts仅复用两页清仓query校验、ID路由与WeakMap导航防重/生命周期，不包含Buy表单或业务规则。Detail消费一次性intent后直接openForm('buy')，表单WXML/service/operation-form不复制、不修改。Drawer/nav/asset-card无变化。

## 2026-10-04 Batch02 当前组件补充（覆盖下文 Batch01 旧状态）

- cleared-asset-card：两处列表共享，根 view 整卡发既有 history `{id}`，四字段2×2面板；无按钮、footer、标准图标或 app-icon 注册。TS 与业务查询不变，点击保护仍由父页面执行。原生 hover-class 轻反馈，无逐帧 setData。
- flutter-drawer：移除 cleared 菜单/图标行，action 仅接受 import/export/transfer/verify；原生滚动、mounted 动效、防重复事件及开发区隔离不变。
- asset-card、flutter-nav、app-icon 与 Detail/Add/Sell History 页面保持；Home CLEARED 筛选、独立 cleared-assets 路由保留。

USER APPROVED DEVIATION；本轮截图待用户验收，旧批准证据不覆盖。

## 2026-10-04 Batch01当前组件补充

| Component | 复用 / 边界 |
|---|---|
| cleared-asset-card | Home CLEARED filter与独立cleared-assets共享同一WXML/WXSS。props只传display VM，唯一查看记录按钮发history `{id}`；无Repository、Domain、价格/状态计算，无整卡tap。 |
| flutter-nav | 继续唯一导航；删除Home Refresh/Detail Star，长名按胶囊对称限宽、screen center居中。资源保留，不新增导航系统。 |
| flutter-drawer | 同一Drawer；development props隐藏开发区，服务入口再次核对env；三个应用占位和空标题删除，正式CSV Import与独立清仓保留。 |
| asset-card / app-icon | 状态Chip、原持仓卡和统一semantic渲染保持；新增清仓组件同样使用既有app-icon。 |

以上是USER APPROVED DEVIATION；旧批准截图不覆盖，Batch01截图仍待用户。下面是历史盘点，新增共享组件已满足两处相同结构/交互，不代表允许任意抽象或深层包装。

| Component | Current Implementations | Duplicate? | Recommendation |
|---|---|---|---|
| NavigationBar | components/flutter-nav，全部正式页面复用 | 否 | 唯一导航；不更改 navigation-layout |
| Drawer | components/flutter-drawer | 否 | 保留布局，替换 standard leading icons |
| AssetCard | components/asset-card，Home wx:for | 否 | 继续复用，菜单图标统一 |
| Button | app.wxss + Add save / Detail forms / Cleared action | 不同语义高度88/80/96/104 | 兼容tokens，保留approved值；不抽一个带大量变体的新Button组件 |
| IconButton | nav / asset-card more / Detail more / History more / close / Cleared arrow | 稳定图标呈现重复，点击容器不同 | app-icon统一图标呈现；外部button保留点击面积与事件 |
| ListItem | Drawer menu-card / Detail operation-choice | 布局和语义不同 | 不强行合并；复用tokens |
| Card / DataCard | Home asset-card / Detail holding / History record / Cleared | surface等重复；字段布局不同 | token复用；不改变信息结构 |
| DateBlock | Detail / History112×136，gap8 | 是，2处且稳定 | 本轮抽尺寸token；只含两text，不引入深层组件 |
| StatusChip | asset-card holding / watching | 只有一个实现 | 保持旧视觉/业务 |
| FAB | Home asset-fab / Detail operation-fab | add语义重复，位置padding不同 | 统一icon、height/radius alias；不做布局重构 |
| EmptyState | Home / Detail / History / Cleared | 不同文案/主视觉/容器 | 保留来源；统一标准图标仅在非特殊illustration处 |
| Action Menu | Home / Detail native ActionSheet；History custom popup | 是，History不一致 | History改wx.showActionSheet，删除旧popover |
| Danger Dialog | Home / Detail wx.showModal；History custom confirm | 是，History不一致 | History改wx.showModal，删除旧overlay |
| BottomSheet | Detail添加操作，原approved业务说明面板 | 无相同第二实现 | 保留，不把内容选择面板误当系统三点菜单 |
| Input | Add名称 / Home rename / Detail numeric | native input，semantic尺寸不同 | 文档统一；不重设计 |
| Picker | Detail date native picker | 无重复自绘实现 | 保持native |
| Business Dialog | Detail操作表单 / Home导入预览/rename | 用途不同 | 保留业务内容面板与输入，不强行改wx.showModal |
| app-icon（规划） | 统一semantic→资源+size+tone | 多页≥2且稳定 | 本轮唯一新增共享组件；native view/image，无额外层级 |

整改风险：LOW 图标、alias、flex容器；必要MEDIUM新增一个app-icon；HIGH导航/全局字号/spacing/card布局不做。不存在 navigation2 / common-nav-new 等平行导航。

## UX Addendum（2026-10-04）

flutter-drawer保留同一组件/菜单，持续mounted，open class控制transform/opacity，WeakSet只防重复事件，不新建animation组件。loading-presentation是轻量UI状态/计时器adapter，由5个读取页复用；不抽Skeleton组件、不改变read服务/业务规则。Add无内容loader，不新增。

## Drawer Swipe Addendum 历史（2026-10-04；dormant，非当前功能）

flutter-drawer 内新增本地 swipe.wxs，负责同一 native view 的左拖动、遮罩透明度、方向锁定、尾随点击过滤、速度采样与回弹。不是新增 Component，不引入第三方手势库/Canvas/H5/Flutter Runtime。TS 只提供宽度/生命周期 epoch 配置，最终关闭和菜单点击仍复用原事件分发；旧回调/已卸载实例受保护。Drawer WXSS/JSON、所有页面及业务层不变。touchmove 不调用 setData/callMethod，仅对两个视图写 transform/opacity/transition；纵向触摸不拦截原生滚动。静态动效值保持；真机手势验收待用户，见 docs/drawer-swipe-report.md。

## Font Size Settings Addendum（2026-10-04）

无新增 Custom Component。flutter-nav / flutter-drawer / asset-card / cleared-asset-card 新增 String fontStyle prop，在组件内根 view 显式应用同一 profile；仍保留原 styleIsolation（默认 isolated），不启用 shared/addGlobalClass，不复制五档表。app-icon 无文字字体/缩放，保持全部文件与尺寸不变，不需要字体 prop。Drawer 新增真实公共 settings action，现按已通过的 Drawer Revision02 复用 native tap / action / close 与原导航流程；menuTap 不参与 live binding，swipe.wxs、epoch 和 CSS动效不变。Settings Preview 是页面内静态 WXML，无卡片业务事件、不使用真实 asset-card 数据或 Repository。Verify 未接字体偏好。详见 font-size-settings-report.md，真机截图待用户。
