# Phase 2C UI Bugfix & UI/Icon System Consolidation

Final Status：**PHASE 2C COMPLETE / READY FOR NEXT PHASE**。2026-10-03用户明确确认全部关键真机截图验收PASS，批准本轮UI系统视觉基线。本次只更新文档，不修改代码、不调整已批准UI、不进入Phase 2D。

| 最终验收项 | 结果 |
|---|---|
| Phase 2C UI Bugfix | PASS |
| UI/Icon System Consolidation | PASS |
| True Device Screenshot Review | PASS |
| Sell History Native ActionSheet | PASS |
| Rollback Native Modal | PASS |
| Cleared 查看记录 Icon | PASS |
| Add Asset 额外视觉回归 | PASS |
| True Device Visual Review | PASS WITH ACCEPTABLE PLATFORM DIFFERENCES |
| Phase 2C | COMPLETE |

验收来源为本次用户明确提供的真机结果，不冒充本轮重新读取或操作设备。用户接受原生ActionSheet的深色微信/系统主题差异。批准证据文件名已登记；当前工作区尚未发现三张原PNG，本轮未生成替代图、未覆盖或重建任何截图。验收已关闭，本地归档情况单独记录于基线README与approval-record.json。

此前恢复采用Screenshot-Driven模式，没有重跑六页面GUI巡检；工程优化补充请求仅短暂使用Computer Use查看设置、普通编译及Home/Drawer共享组件：MINIMAL。本次最终闭环Computer Use：NONE；只记录用户验收、更新文档，原有分析/规范/实现不重做。

## Icon Inventory / Component Inventory

整改前快照保存在 ui-system-inventory.json：40 处可见图标用法、24 SVG（5,414 bytes）、262 条样式规则，小程序源码目录148,054 bytes。icon-inventory.md 列出每处文件/位置/形式、标准与特殊图形、重复来源及负偏移；component-inventory.md 列出导航、抽屉、卡片、按钮、日期块、菜单、确认框、业务表单等18项。

SVG：17 个标准资源，7 个特殊业务图形。近似/重复对为 archive / archive-primary、trend-white / trend-primary、star / star-outline；另有 plus SVG 与文本＋、history SVG 与文本↶、info SVG 与 CSS 字符i 的重复实现。

负位置仅来自既有 Home/Drawer 圆形装饰裁切；flutter-nav 的 translate 用于导航居中。保留这些 approved 布局，不引入负 margin 图标修补。抽屉/导航/卡片继续复用原组件，只新增真正跨页复用的 app-icon。日期块尺寸复用 token，没有创建深层日期组件或新导航。

## Selected Icon System / TDesign Integration Method

标准 Icon 唯一来源是[Tencent 官方 TDesign Icons](https://github.com/Tencent/tdesign-icons)，构建依赖固定 tdesign-icons-svg@0.4.7。**官方 SVG 资源→构建期离线透明 PNG→本地静态资源→原生 app-icon(view/image)**。没有 AI 生成图标，没有手改官方 path，没有把普通布局做成图片。

先评估官方 tdesign-miniprogram Icon：组件依赖 common WXSS/WXS 和远程 icon font，见[官方组件](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/icon/icon.wxml)与[样式](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/icon/icon.less)。本轮 registry 记录1.17.0包 unpacked1,656,077 bytes，因此选择同家族独立官方 SVG 构建资源，避免引入其他 UI 组件及远程字体加载链。

tdesign-icons-svg0.4.7 的 tar413,833 bytes、unpacked1,736,764 bytes，仅开发依赖。@resvg/resvg-js2.6.2 只负责离线转换，不是第二图标库。官方24×24源只规范 view-box→viewBox、输出192×192尺寸和批准色值，路径不改。MIT License 随资源保留。原SVG及生成PNG哈希记录于 ui-icon-build.json；构建命令 npm run build:icons。

29 个 semantic，33 个PNG，总计88,476 bytes。小程序0运行时npm库，不需要开发者工具“构建 npm”，没有 miniprogram_npm 或大型 UI Framework。工程优化后源码目录245,092 bytes，较整改前增加97,038 bytes，主要为选定PNG；这是源码目录实测，不冒充压缩上传包大小。没有重新上传或测量发布包。

## UI_SPEC / ICON_MAP / AGENTS

UI_SPEC.md：CREATED，明确来源优先级、颜色/字号/间距/圆角/图标/按钮/输入/卡片/日期块/状态/导航/Drawer/FAB/空态/原生菜单和危险确认等规范。兼容保留旧token值及已批准语义差异；LOW图标与alias，必要MEDIUM共享app-icon，HIGH导航和全局布局重构不做。

ICON_MAP.md：CREATED，29个semantic逐一绑定真实官方资源名、size、tone及用途。menu使用view-list，more使用ellipsis，history使用history；官方没有archive资源名，archive语义明确映射folder。星标选中资源只作为配对视觉，不新增业务行为。

AGENTS.md：UPDATED规则；后续UI工作先读UI_SPEC和ICON_MAP，复用app-icon与既有组件，禁止发明图标/平行导航。全部规范在UI实现前已建立。

app-icon最终审计：xs32/sm36/control40/md44/action48/lg52/xl68/display104及navigation上限28px，色值与tokens一致；父容器控制点击范围，内部flex居中，image aspectFit。semantic/level/tone合法性校验，缺失不回退文本图标。observer仅在资源或等级变化时setData。所有消费者声明同一个原生Component，无WebView/Canvas/字体运行时。

## Cleared Icon Root Cause

原“查看记录”按钮使用Unicode ↶，字符仅提供字形而不保证跨iPhone字体的一致性。已彻底移除，改为 app-icon semantic=history tone=white，默认sm36；button-icon为flex居中、flex-shrink:0，PNG透明、完整192×192资源，按钮gap/圆角/高度与批准布局兼容。

代码与资源审计DONE；用户真机复核PASS，证据08_cleared_nonempty_true_device.png：旧↶消失，新图标完整，无裁切/异常字形，与“查看记录”文字对齐正常。

## Sell History Menu Migration / Rollback Modal Migration

记录三点事件直接调用 wx.showActionSheet，itemList仅["卖出撤回"]；原自定义Popover、overlay、定位/menuId状态及样式已删除。选择后仍通过原history.prepareRollback获取合法selection，调用wx.showModal，原标题与提示保留，cancelText=取消、confirmText=确定撤回、confirmColor=#FF4D67。

原冻结history服务和撤回规则未改。ActionSheet取消、Modal取消均0 write；非法记录、过期revision、失败读取、重复callback、卸载后callback、重入保护与旧测试保持。原生API失败显式提示，不静默忽略。用户真机确认：点击记录右上…显示微信原生ActionSheet，含“卖出撤回”和“取消”，旧Custom Popover不再出现；深色原生主题接受。选择卖出撤回后显示原生Modal，文案及取消/确定撤回正常，无自绘确认框。两项均PASS。

## KEEP / REPLACE / DEPRECATE

- KEEP 7：layers、trend-white、star、archive（Home总览），trend-primary（Add主视觉），auto-graph-white（Drawer品牌），wallet（Home空态）。History摘要继续复用批准的trend-white特殊图形。
- REPLACE 15：back、menu、more、refresh、search、settings、calendar、import、export、info、update、star-outline、plus、archive-primary、history-danger；标准操作改为app-icon。文本↶、›、＋、✓、×和CSS info-i同步替换。
- DEPRECATE 17：上述15个旧资源及旧Popover/Confirm的undo-danger、warning；最终WXML/TS运行引用为0，旧文件全部保留、原哈希不变，本轮没有删除任何旧SVG。未来删除仍需再次确认0 reference。

最终策略扫描无文本箭头、×、星形或emoji用作标准操作图标；普通绑定文本及+125.000均不误报。没有inline/base64 SVG、另一套图标渲染器或新增偏移hack。

## Automation / Frozen Scope

保留此前最新工程配置保存后的8项命令结果：strict PASS；业务120、Acceptance18、UI41+6、CSV18、Phase2B72、Phase2C67、UI System16，共**358 PASS / 0 FAIL**。本次只有状态和文档更新，没有代码修改，按用户要求未重复运行整套测试。

Phase2C原59项保留，UI交互测试契约改为原生API，并新增8项原生交互保护测试；UI System新增16项资源/规范及负例检查。最新日志docs/engineering-automation-*.log，前轮日志docs/ui-system-automation-*.log。

Flutter原项目0 modified/added/removed，Git状态不变；14冻结核心0 modified；199受保护业务/服务/Storage/CSV/view-model及approved视觉证据0 modified。审计基线未重建，见ui-system-baseline.json和ui-system-safety-audit.json。本轮不改schema、namespace、Domain、Repository、CSV或Transaction Rules。

## Screenshot Evidence Limitation

归档核对发现前轮16份JPG实际为同一张旧Home画面，保存逻辑引用了旧state，文件名不能证明对应页面已截图。全部原图/派生图移至本轮目录unusable-captures，manifest明确UNUSABLE，不作ActionSheet、Modal或Cleared验收。没有覆盖任何旧approved baseline。此次恢复不为补图重新开展多页Computer Use巡检。

工程优化的3张实际设置/编译/Home/Drawer截图已逐张核对，另存engineering-optimization-01。旧unusable-captures继续排除在批准基线之外。最终真机结论由2026-10-03用户明确确认的三项验收取代此前等待状态；没有用旧归档问题否定用户验收，也没有将无效图作为新证据。

## Approved True Device Review / Final Closure

统一目录：G:/Project/stock_wechat/docs/visual/wechat-actual/ui-system-consolidation-01/。

| 用户确认的证据文件 | 页面与操作 | 已确认内容 | 结果 |
|---|---|---|---|
| 06_sell_history_action_sheet_true_device.png | Sell History→点击记录右上… | 原生ActionSheet、卖出撤回、取消，无旧Popover；深色原生主题接受 | PASS |
| 07_rollback_modal_true_device.png | 选择卖出撤回 | 原生Modal，文案及取消/确定撤回正常，无自绘确认框 | PASS |
| 08_cleared_nonempty_true_device.png | 已清仓资产非空卡片 | 旧↶消失，查看记录图标完整、无裁切/异常字形，对齐正常 | PASS |

Add Asset用户额外视觉回归PASS；不要求重复截图或重新巡检。该目录标记APPROVED UI SYSTEM BASELINE，三张关键真机证据不得覆盖或重新生成。本地PNG归档状态如实记载，不再列为未完成验收。

工程优化状态维持：JS Minification ENABLED；Required Components Lazy Loading ENABLED；WXML/WXSS Minification UNCHANGED / ENABLED。此状态说明配置启用，不补写未经报告的代码质量重新扫描结果。Business Logic、Frozen Core、Flutter Original均0 modified，本次亦没有生产文件变更。

UI_SPEC.md、ICON_MAP.md、icon-inventory.md、component-inventory.md、AGENTS.md继续约束后续开发：标准图标复用app-icon统一语义；禁止手写标准SVG、Unicode/emoji操作图标及同语义重设计；特殊业务illustration保留。页面视觉跟随Flutter/Approved WeChat Baseline；三点菜单wx.showActionSheet，危险确认wx.showModal，日期native picker，输入native input，不重绘系统控件。

最终：**PHASE 2C COMPLETE / READY FOR NEXT PHASE**。本轮闭环后停止，等待用户决定下一阶段；未开始Phase 2D、CSV Export、Cloud或Server。
