# UI Optimization Proposal Audit

2026-10-04状态更新：原文Proposal Only保留作历史方案；用户已批准Batch01，当前代码/测试完成、新视觉截图PENDING，详见docs/ui-optimization-batch-01-report.md。原文候选方案不能覆盖下方最终决策，尤其OPT-005只去逐卡副标题，Info Banner必须保留；OPT-010/013均HOLD。新增OPT-015/016已经明确批准。

## Top 5 Recommended Changes

| 优先级 | ID | 建议 | 收益最高的原因 |
|---|---|---|---|
| 1 | OPT-001 | 正常用户界面隔离开发验收能力，开发环境保留 | 一次减少Verify/转正式/验收提示等噪音，也避免将inspect误认为全局只读；正式CSV导入继续可用 |
| 2 | OPT-002 | 隐藏Drawer的更新/设置/关于三个无回调占位 | 三个完整菜单块没有可完成的任务；比修改颜色/圆角更能改善完成感 |
| 3 | OPT-006 | 将详情历史入口改为“查看卖出记录”，买入数量只在持仓Header展示 | 当前显示买入条数，却进入卖出历史；去掉重复且容易误解的计数，保留真实业务口径 |
| 4 | OPT-004 | 清仓卡片保留明确“查看记录”按钮，取消重复箭头 | 两个按钮实际执行同一导航；保留文字入口降低学习成本，不需要新增整卡交互 |
| 5 | OPT-003 | 暂时隐藏详情空行为星标，保留统一图标资源 | 消除“看似能收藏但点击无反应”的预期落差；不新增收藏业务 |

以上均为**待用户批准的建议**，不是已实施变更。Top 5中的OPT-003属于个人偏好组，因为隐藏星标会偏离Flutter外观。Approved UI仍是基准；不改总览设计、不调整系统胶囊/字体/ActionSheet/Modal/Picker/Input，不开展Phase 2D。

日期：2026-10-03。Candidate Count：**14**。Strongly Recommend：**3**；Recommend：**4**；Optional：**4**；USER DECISION建议类别：**1**；Not Recommended：**2**。所有14项的User Decision均为PENDING，未批准默认保持现状。

## 依据与边界

本轮复用 [Migration Audit](G:/Project/stock_wechat/docs/migration-completion-audit.md)，不重新审计交易/CSV字段。优先读取 [UI_SPEC](G:/Project/stock_wechat/docs/UI_SPEC.md)、[ICON_MAP](G:/Project/stock_wechat/docs/ICON_MAP.md)、[component inventory](G:/Project/stock_wechat/docs/component-inventory.md)、[icon inventory](G:/Project/stock_wechat/docs/icon-inventory.md)、[AGENTS](G:/Project/stock_wechat/AGENTS.md)，再针对用户可见元素核对当前WXML、事件和WXSS。

已读取和查看的现有视觉证据：

| 基线 | 本轮参考 | 使用边界 |
|---|---|---|
| [Flutter baseline](G:/Project/stock_wechat/docs/visual/flutter-baseline) | 六张原截图：Home、Detail、Drawer、Add、History、Cleared | Cleared原图只有空态；非空卡片同时参考Flutter源码，不伪称有Flutter非空截图 |
| [round-02](G:/Project/stock_wechat/docs/visual/wechat-actual/round-02/README.md) | Home、Drawer、Add的已批准原PNG | 是历史实际微信渲染；图标形态以当前统一Icon System为准 |
| [phase2b-round-01](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2b-round-01/README.md) | 01_asset_detail.png与批准记录 | 参数卡/持仓密度参考；不把旧“交易记录”无点击说明当作当前事件实现 |
| [phase2c-round-01](G:/Project/stock_wechat/docs/visual/wechat-actual/phase2c-round-01/README.md) | 01_sell_history.png及源码 | 内容与卡片层级；旧自绘菜单图不作为当前系统交互基准 |
| [UI System approved](G:/Project/stock_wechat/docs/visual/wechat-actual/ui-system-consolidation-01/README.md) | 06原生ActionSheet、07原生Modal、08清仓非空真机PNG | 本轮三张原PNG已能在目录读取，仅查看，没有覆盖/重生成；前轮审计“尚未归档”是当时状态，本轮不改旧归档记录 |

没有使用Computer Use，没有截图采集、页面重绘、图片修改或生产代码修改。仅读取本地已有截图不等于重新操作设备验收。收益、密度判断是提案判断，不是新测得的用户行为数据；不许诺“一屏多X张”的未验证收益。

## 当前页面审查结论

### Home

来源：[Home WXML](G:/Project/stock_wechat/miniprogram/pages/home/index.wxml)、[Home handlers](G:/Project/stock_wechat/miniprogram/pages/home/index.ts)、[asset-card](G:/Project/stock_wechat/miniprogram/components/asset-card/index.wxml)、[card样式](G:/Project/stock_wechat/miniprogram/components/asset-card/index.wxss)。

- Navigation保留汉堡/标题/显式刷新及原生胶囊避让；没有独立冗余自绘Header。不能把系统状态栏占用称为Header浪费。刷新是手动重读本地数据，不是获取新行情。
- 总览是四个数量；Chip是每只资产的状态，两者信息粒度不同，不是同一状态重复。持仓/关注Chip有快速扫描价值，OPT-014不建议删除。
- 卡片姓名、有效买入记录数、余量、平均成本、收割/播种价各有业务用途。3列+2列子卡有层级，不能为了密度删字段。heading min-height=102rpx、panel padding=28rpx/26rpx是批准布局；截图能看到两张资产卡，没有明显证据支持全局压缩。
- 三点菜单为修改名称/卖出记录/删除资产。改名和删除低频，历史是查询；并非全是低频操作。保留菜单聚合，尤其删除不能改成整卡主动作。整卡进入持仓详情，菜单进入历史是不同目的地，不是重复入口。
- FAB在所有状态提供添加资产；空态内按钮提供第一次使用的明确入口，仅空态重复，有合理引导价值，建议保留。
- onShow、pull-down与显式Refresh是同一读取动作的不同触发方式，是否隐藏右上Refresh见OPT-008；错误态“重新加载”必须保留。

### Asset Detail

来源：[Detail WXML](G:/Project/stock_wechat/miniprogram/pages/asset-detail/index.wxml)、[handlers](G:/Project/stock_wechat/miniprogram/pages/asset-detail/index.ts)、[VM](G:/Project/stock_wechat/miniprogram/view-model/detail.ts)、[styles](G:/Project/stock_wechat/miniprogram/pages/asset-detail/index.wxss)、[nav](G:/Project/stock_wechat/miniprogram/components/flutter-nav/index.ts)。

- starTap为空；按钮aria-label为“收藏”，比单纯装饰更容易产生功能期待。OPT-003提供KEEP / REMOVE / HIDE_FOR_NOW选择，推荐HIDE_FOR_NOW；不触碰收藏字段。
- 两个参数卡显示真实年化/下跌值；32rpx padding、20rpx内部gap、48rpx数值组成批准的两列布局。现有截图仍能看到约三张完整持仓卡与下一张局部，不将参数卡定义为“过度占据首屏”。不建议折叠参数或将它们藏进设置。
- “交易记录 N 条”和“持仓记录 N 条”的N都来自有效买入records.length；前者当前bindtap却打开Sell History。这是OPT-006的语义与冗余问题，不是要求换成新统计指标。
- 持仓三点菜单只卖出/删除，合理绑定具体lot；“添加操作”FAB展开买入/分红/参数，和持仓菜单互补，不重复。保留FAB文字与操作选择面板，不把业务内容面板误当系统三点ActionSheet。
- 空持仓只有“暂无持仓记录”，FAB仍可买入。OPT-007可补说明/直达买入CTA；是功能可用时的体验优化，不是必须补业务功能。

### Sell History

来源：[History WXML](G:/Project/stock_wechat/miniprogram/pages/sell-history/index.wxml)、[styles](G:/Project/stock_wechat/miniprogram/pages/sell-history/index.wxss)、[native handlers](G:/Project/stock_wechat/miniprogram/pages/sell-history/index.ts)。

- Nav显示资产名，摘要显示页面目的和总卖出条数，信息不同；“共N条卖出记录”总数也不是每张卡片重复字段。重复的是“卖出记录”措辞和展示层级，OPT-011为可选合并。
- 摘要min-height=184rpx、记录min-height=264rpx；记录含日期和四字段，不应删买入价/卖出价/数量/收益。若希望更密，可先收敛摘要，暂不统一压缩所有记录卡。
- 正含零的粉红/负的绿色、正负号和三位精度沿用原版；保留“收益”标签与正负号，不靠颜色单独表达。不建议换收益配色。
- 每笔三点是撤回的唯一操作入口；保留Native ActionSheet→Native Modal。不得把整卡点击改为直接撤回，也不应给每条加醒目的危险按钮。
- 空态解释卖出后才出现历史，有业务引导价值。单条截图下方大留白主要是只有一条数据，不能通过缩卡解决，更不需要填充新图表。

### Cleared Assets（重点）

来源：[Cleared WXML](G:/Project/stock_wechat/miniprogram/pages/cleared-assets/index.wxml)、[openHistory](G:/Project/stock_wechat/miniprogram/pages/cleared-assets/index.ts:22)、[Flutter原卡片](E:/IDEA/Project/stock/lib/page/cleared_assets.dart)、[批准真机图](G:/Project/stock_wechat/docs/visual/wechat-actual/ui-system-consolidation-01/08_cleared_nonempty_true_device.png)。

**实际只有两个入口：chevron与“查看记录”Button；整卡没有bindtap。** 两个按钮都携带同一个asset ID调用openHistory，进入Sell History；Flutter源码也保留箭头和按钮双入口。不是用户举例中的三个入口，不能误判为三处重复。

页名、顶部定义Banner、每卡“已清仓资产”副标题有不同程度的说明重复，见OPT-005。统计子卡的卖出次数/总卖出量/累计盈亏/最近卖出日期互不等价，建议全部保留。当前真机图的一张卡占用合理，卡下大留白源于资产数少。

| 方案 | 留下的入口 | 去掉的入口 | 优点 | 缺点/风险 |
|---|---|---|---|---|
| A（OPT-004默认建议） | 只保留“查看记录”文字按钮；整卡仍不响应 | 右侧chevron | 明确动作、减少噪音；不引入整卡事件；保留已批准完整history图标与按钮 | 习惯右上箭头的人需转到按钮；每卡底部动作区仍占高度；DEVIATES |
| B（OPT-004替代，必须注明B） | 整卡点击 + 作为方向提示的chevron | 底部“查看记录”按钮 | 去掉整个底部动作行，入口面积大 | 当前整卡不响应，需要新增UI事件/无障碍提示；方向提示不应再是第二个独立按钮；文字可发现性下降、风险MEDIUM；DEVIATES |
| 保持当前 | 两个独立按钮，整卡不响应 | 无 | 最贴近Flutter，零学习成本/零视觉变更 | 重复入口继续存在 |

对“如果三入口全到History应该保留什么”的回答：优先保留**一个明确文字按钮**；如果优先密度，保留**整卡+非独立按钮chevron提示**，而不是三个都可点击。当前不建议只留下小chevron再取消文字按钮，也不建议只剩无提示的整卡。

### Add Asset

来源：[Add WXML](G:/Project/stock_wechat/miniprogram/pages/add-asset/index.wxml)、[name handler](G:/Project/stock_wechat/miniprogram/pages/add-asset/index.ts)、[styles](G:/Project/stock_wechat/miniprogram/pages/add-asset/index.wxss)、[approved Add](G:/Project/stock_wechat/docs/visual/wechat-actual/round-02/06_wechat_add_asset.png)。

- 实际仅输入名称，不搜索证券、不查询行情、不选远端结果。leading search icon可能造成错误期待，OPT-009建议去掉；不以新增搜索业务来圆图标语义。
- 大趋势图是批准业务主视觉，184rpx圆容器/88rpx图形，没有操作；有品牌与任务识别作用，但单字段表单下占据较多空间。
- 标题说明支持股票/ETF/基金；两行说明再次讲相同名称范围和后续交易。Label虽写“股票名称”，实际三种名称都可填；若OPT-010采用紧凑版本，可同步用“资产名称”保持一致，不影响名称校验。
- 32rpx内容外边距、卡片72rpx顶部/60rpx底部、标题前60rpx、label前76rpx形成较大的引导区；这是比2/4rpx微调更值得选择的密度议题，但不是已发现Bug。
- Save**当前不是position:fixed**；是flex布局的margin-top:auto下推到底部，安全区留白。下半部空白是单字段与下推按钮共同结果。OPT-010可改内容后跟随保存，而不是再加sticky/fixed保存条。
- 添加页软键盘已用户验收PASS，不重新否定。若要决定新的按钮位置，需当前真机聚焦输入、键盘展开、输入框与保存可达的截图，见NEEDS USER SCREENSHOT；本轮不要求重跑Computer Use。

## Drawer分类与正式个人测试版方案

来源：[当前Drawer](G:/Project/stock_wechat/miniprogram/components/flutter-drawer/index.wxml)、[实际事件](G:/Project/stock_wechat/miniprogram/pages/home/index.ts:79)。CORE表示确有可用的数据任务，不代表频繁操作。

| 入口/区域 | 分类 | 当前可用性 | 建议 |
|---|---|---|---|
| 导入数据库 | CORE | 原生选文件、校验、确认、正式恢复 | KEEP；不改CSV恢复/校验规则 |
| 已清仓资产 | SECONDARY | 实际页面/历史查询可用；Home总览另有入口 | KEEP；与导入不是相同动作，跨页入口有价值，不必强删 |
| 导出CSV | FUTURE | 当前仅toast“CSV导出界面尚未迁移” | OPT-013暂时标为未开放，不开发Exporter；真正实现属后续迁移规划 |
| 检查更新 | PLACEHOLDER | 无callback；Flutter也无 | OPT-002 HIDE_FOR_NOW；不承诺将来要开发 |
| 设置 | PLACEHOLDER | 无callback；Flutter也无 | OPT-002 HIDE_FOR_NOW |
| 关于我们 | PLACEHOLDER | 无callback；Flutter也无 | OPT-002 HIDE_FOR_NOW |
| 导入已验证数据 | DEV_ONLY | 开发区→正式区四表覆盖能力 | OPT-001仅开发环境可达 |
| CSV导入/开发验收（Verify） | DEV_ONLY | 验证区数据和业务回归工具 | OPT-001仅开发环境可达，不冒充正式导入 |
| inspect/preview | DEV_ONLY | URL/编译条件，无独立普通菜单行 | OPT-001限制开发行为，不当作全局只读模式 |
| 诊断logging | DEV_ONLY | console元信息，非可见菜单 | OPT-001正式运行关闭，开发保留 |

| 方案 | 正常用户Drawer内容 | 优点 | 缺点 |
|---|---|---|---|
| A 保守 | 保留原品牌/banner和分组；导入数据库、已清仓资产；保留导出/更新/设置/关于的行，但未开放项明确非交互；无开发区域 | 更接近Flutter布局，少删视觉元素 | 未开放信息仍占屏，完成感改善有限；不同时批准OPT-002的隐藏方案 |
| B 精简（建议） | 同一已批准品牌/banner与卡片风格；只显示可用的导入数据库、已清仓资产；隐藏三占位；CSV导出未完成前不作为可用任务展示；无开发区 | 内容真实、少滚动、易理解 | 偏离Flutter菜单数量；如果导出行也隐藏，需选OPT-013的隐藏替代方案 |

不增设置页、关于页、检查更新或开发者专用新页面。现有开发能力在开发环境保留；B并不意味着删除路由/服务/代码。两个方案是对现有ID的组合，**批准一个ID不等于批准整个Drawer方案**。

## 重复入口索引

| 动作 | Primary Entry | Secondary Entry | 是否可删Secondary | Discoverability风险/候选 |
|---|---|---|---|---|
| 清仓资产→History | “查看记录”按钮 | 右上chevron | 可以，OPT-004 A | LOW；保留明确文本；实际没有整卡入口 |
| 查看清仓列表 | Home总览“已清仓” | Drawer“已清仓资产” | 可但不建议优先删 | Drawer跨页面可找，总览空首页不显示时Drawer仍有稳定入口；两处情境不同 |
| Home读取最新快照 | onShow/pull-down | 右上Refresh | 用户决定，OPT-008 | MEDIUM；不熟悉下拉的用户失去主动刷新提示，错误态reload保留 |
| 空Home新增资产 | 空态文字按钮 | 添加资产FAB | 不建议删 | 两处只在空态并存；按钮引导、FAB保持位置习惯，无全页重复表单 |
| Detail现有买入 | FAB→添加操作→买入 | 目前没有空态直达买入按钮 | 无现有Secondary可删 | OPT-007如加CTA仅空态出现；不可同时擅自删FAB中的买入 |
| Detail“交易记录/持仓记录”N | 持仓Header N | 可点击历史strip里的同一个N | 可删strip计数，OPT-006 | LOW；持仓条数仍完整保留；历史入口明确命名 |
| 资产卡详情/历史 | 整卡进入Detail | 三点菜单进入History | 不属于重复 | 目的地和任务不同，不删历史查询 |
| 某lot卖出/新买入 | lot菜单卖出 | FAB添加操作 | 不属于重复 | 一个减少指定lot、另一个新增记录；不合并到模糊主按钮 |
| History摘要与每笔收益 | 摘要总条数 | 每卡日期/价格/数量/收益 | 总数不是每卡信息的复制 | OPT-011只合并摘要语句，不删除业务字段或新建总收益指标 |
| 系统危险动作 | 三点选项→Modal | 无额外危险按钮 | 不应再加入口 | 原生双步骤确认保持，不增加“整卡直接撤回” |

## A. HIGH VALUE / LOW RISK

### OPT-001 · 将开发能力留在开发环境

| Field | Decision information |
|---|---|
| ID | OPT-001 |
| Page | Drawer / Verify / Home / Detail / History / Cleared（开发路径） |
| Element | 开发验收区、Verify、已验证数据transfer、inspect、preview、diagnostic logging |
| Current | 普通Drawer能进入开发工具；import-debug默认启用；inspect只限制Detail/History部分写操作，Home新增/改名/删除/导入未受同等限制 |
| Problem | 正常用户遇到namespace/验收/测试数据概念；开发迁移可能覆盖正式四表；“只读验收”不应被误认全局隔离 |
| Proposal | HIDE_FOR_RELEASE / DEV_ONLY：正常用户不显示开发区，开发环境保留现有能力；隔离深链验收行为，正式运行关闭诊断日志；不清数据、不删服务、不影响正式CSV导入 |
| Why | 优先提高正式使用的清晰度；已有Migration Audit事实可复用 |
| Alternative | 当前个人开发测试阶段KEEP全部，但明确仅开发使用；仅隐藏Drawer不足以隔离inspect/preview深链，不把这种弱方案写成完成 |
| Expected Benefit | HIGH |
| Visual Change | MEDIUM |
| Business Impact | LOW（开发工作流可达性变化，交易/CSV规则不变） |
| Risk | LOW（须保留开发验证方式，不碰数据迁移本身） |
| Effort | M |
| Flutter Parity | IMPROVES（Flutter没有此开发区域） |
| Recommendation | STRONGLY RECOMMEND |
| User Decision | PENDING |

### OPT-002 · 隐藏三个无回调应用占位

| Field | Decision information |
|---|---|
| ID | OPT-002 |
| Page | Drawer |
| Element | 检查更新、设置、关于我们及随之为空的“应用”分组 |
| Current | 三个view菜单行无事件；Flutter同样无callback |
| Problem | 仿按钮外观传达存在功能，却不能完成任务；占据主要滚动区域 |
| Proposal | HIDE_FOR_NOW：正常用户Drawer不显示这三项；仅当分组没有其他实际条目时不显示该分组标题；不删除图标资源或实现新业务 |
| Why | 去除不可用元素，比给它们新建页面更符合当前范围 |
| Alternative | KEEP但明确“未开放”，保持非交互；REMOVE彻底去掉行更难恢复，不优先；以后再做只有用户明确新业务需求才规划 |
| Expected Benefit | HIGH |
| Visual Change | MEDIUM |
| Business Impact | NONE |
| Risk | LOW |
| Effort | XS |
| Flutter Parity | DEVIATES（有意减少原视觉占位） |
| Recommendation | STRONGLY RECOMMEND |
| User Decision | PENDING |

### OPT-004 · 清仓卡片单一明确导航

| Field | Decision information |
|---|---|
| ID | OPT-004 |
| Page | Cleared Assets |
| Element | Chevron与查看记录Button |
| Current | 两独立按钮都调用openHistory；整卡不响应；不是三个入口 |
| Problem | 相同导航占两处视觉位置；容易让用户猜测箭头与文字按钮是否有不同功能 |
| Proposal | 方案A：REMOVE chevron可见入口，KEEP完整“查看记录”文字按钮和当前统一history图标；整卡仍不响应；指标/顺序不动 |
| Why | 信息最明确、变更范围小，避免为减少一个按钮而新增整卡事件 |
| Alternative | 方案B：整卡进入History、chevron仅作提示、移除底部按钮；风险MEDIUM，需注明B；或KEEP原双入口 |
| Expected Benefit | MEDIUM |
| Visual Change | LOW |
| Business Impact | NONE |
| Risk | LOW（A；B为MEDIUM） |
| Effort | S（A；B为M） |
| Flutter Parity | DEVIATES（Flutter源码也为双入口） |
| Recommendation | RECOMMEND |
| User Decision | PENDING |

### OPT-006 · 详情历史入口名称与实际动作一致

| Field | Decision information |
|---|---|
| ID | OPT-006 |
| Page | Asset Detail |
| Element | “交易记录 N 条”入口与持仓Header计数 |
| Current | strip及持仓Header使用同一个有效买入数量；strip点击进入只展示卖出的History |
| Problem | 条数重复且入口名称/计数容易被理解为历史卖出总数 |
| Proposal | strip改为明确“查看卖出记录”，不展示买入数量；有效买入N仅在“持仓记录”Header保留；不删除历史入口，不换成新的卖出统计，不改VM/查询口径 |
| Why | 同时减少一处重复数量和错误预期，保留所有实际任务 |
| Alternative | KEEP当前文案以严格保Flutter；不建议直接删除整个strip，让History只藏在Home菜单中 |
| Expected Benefit | HIGH |
| Visual Change | LOW |
| Business Impact | NONE |
| Risk | LOW |
| Effort | S |
| Flutter Parity | DEVIATES（原Flutterstrip是非点击的买入计数；当前微信已有历史导航） |
| Recommendation | STRONGLY RECOMMEND |
| User Decision | PENDING |

### OPT-009 · 去掉名称输入的搜索暗示

| Field | Decision information |
|---|---|
| ID | OPT-009 |
| Page | Add Asset |
| Element | Input前的search icon |
| Current | 用户只填写资产名称，图标无点击/查询逻辑，不出现搜索结果 |
| Problem | 搜索符号易暗示证券搜索/自动匹配，实际不存在 |
| Proposal | REMOVE leading search icon；保留可见名称Label、placeholder、native input和所有校验；保持当前主视觉和Save布局 |
| Why | 名称输入本身足以表达任务，避免给不存在的能力制造期待 |
| Alternative | KEEP原图标保持Flutter；不新增搜索、自动补全，也不随意设计另一输入图标 |
| Expected Benefit | MEDIUM |
| Visual Change | LOW |
| Business Impact | NONE |
| Risk | LOW |
| Effort | XS |
| Flutter Parity | DEVIATES（原Flutter也使用搜索图标） |
| Recommendation | RECOMMEND |
| User Decision | PENDING |

### OPT-013 · 明示CSV导出尚未开放

| Field | Decision information |
|---|---|
| ID | OPT-013 |
| Page | Drawer |
| Element | 导出CSV的可用性呈现 |
| Current | 显示“导出所有数据到CSV文件”，点击仅提示尚未迁移 |
| Problem | 让用户把不存在的外部备份出口当成可用功能；与三个无原业务占位不同，Exporter是明确迁移缺口 |
| Proposal | 现阶段KEEP行但改为明确非交互“导出CSV（未开放）”，去掉“可导出所有数据”的承诺；沿用既有disabled呈现，不开发Exporter、不改CSV代码 |
| Why | 暂时清楚表达可用性，避免点击后才知道未实现；不掩盖Migration Audit的MISSING结论 |
| Alternative | HIDE_FOR_NOW：精简方案B可暂时隐藏该行，未来Exporter真正交付后再恢复；需明确选择隐藏；KEEP当前toast也是可选但完成感较弱 |
| Expected Benefit | MEDIUM |
| Visual Change | LOW |
| Business Impact | NONE |
| Risk | LOW |
| Effort | XS |
| Flutter Parity | DEVIATES（原Flutter可实际导出；本项只诚实标注现状） |
| Recommendation | RECOMMEND |
| User Decision | PENDING |

## B. USER PREFERENCE

### OPT-003 · 无业务星标的取舍

| Field | Decision information |
|---|---|
| ID | OPT-003 |
| Page | Asset Detail |
| Element | 右上空心Star |
| Current | Flutter onPressed为空；微信starTap为空，aria-label为收藏，图标资源统一 |
| Problem | 用户可能反复点击期待收藏；又是Flutter明确可见的视觉特征 |
| Proposal | HIDE_FOR_NOW：仅Detail不显示star action；保持返回/标题/胶囊布局规则，不删除app-icon映射或收藏视觉配对资源 |
| Why | 当前没有可用任务；隐藏比凭空实现收藏符合范围，也易恢复 |
| Alternative | KEEP严格视觉还原；REMOVE永久去掉属于更强选择，暂不建议；不得新增favorite字段/状态 |
| Expected Benefit | MEDIUM |
| Visual Change | LOW |
| Business Impact | NONE |
| Risk | LOW（仍需长标题/导航避让回归） |
| Effort | S |
| Flutter Parity | DEVIATES |
| Recommendation | RECOMMEND |
| User Decision | PENDING |

### OPT-005 · 清仓页定义与状态文案去重

| Field | Decision information |
|---|---|
| ID | OPT-005 |
| Page | Cleared Assets |
| Element | 顶部Info Banner、每卡“已清仓资产”副标题 |
| Current | 页面标题已表明清仓，非空列表仍有清仓定义，每卡再次标清仓；空态也解释定义 |
| Problem | 重复解释占据文案与垂直空间，但首次使用者可能需要理解清仓标准 |
| Proposal | 非空列表隐藏顶部定义Banner及每卡清仓副标题；空态保留原定义说明；四项统计全部保留，不引入“首次使用已读”字段 |
| Why | 在用户已处于清仓列表时减少重复；定义仍能在空态读到 |
| Alternative | 只删除每卡副标题，保留Banner更保守；或全部KEEP严格匹配Flutter |
| Expected Benefit | MEDIUM |
| Visual Change | MEDIUM |
| Business Impact | NONE |
| Risk | LOW（首次非空进入的定义可发现性会降低） |
| Effort | S |
| Flutter Parity | DEVIATES |
| Recommendation | OPTIONAL |
| User Decision | PENDING |

### OPT-007 · 详情空态说明与直达买入

| Field | Decision information |
|---|---|
| ID | OPT-007 |
| Page | Asset Detail Empty |
| Element | 空持仓提示和买入快捷CTA |
| Current | 仅“暂无持仓记录”；FAB→添加操作→买入实际可用 |
| Problem | 首次买入的下一步不够直接，但不是功能不可用 |
| Proposal | 保留空态标题，补原Flutter说明“点击右下角添加买入记录”和明确“添加买入记录”按钮，调用现有buy表单；FAB保留；本项不增加大插图或新Icon语义 |
| Why | 对新资产有直接任务引导；恢复原有快捷入口而非新增交易功能 |
| Alternative | 只补说明、不加按钮，避免与FAB重复；或KEEP现状 |
| Expected Benefit | MEDIUM |
| Visual Change | MEDIUM |
| Business Impact | NONE |
| Risk | LOW |
| Effort | S |
| Flutter Parity | IMPROVES |
| Recommendation | OPTIONAL |
| User Decision | PENDING |

### OPT-008 · 是否隐藏显式Refresh

| Field | Decision information |
|---|---|
| ID | OPT-008 |
| Page | Home Navigation |
| Element | 右上刷新按钮 |
| Current | onShow重读、pull-down重读、右上刷新重读、错误态重新加载并存；数据是本地快照 |
| Problem | 视觉动作略重复；但刷新是最容易发现的主动读取入口 |
| Proposal | 提供HIDE_FOR_NOW候选：普通状态仅保留onShow与pull-down；错误态重新加载保留；不改变读取逻辑、不会获取行情 |
| Why | 隐藏可减少一个Header action；个人是否习惯显式刷新没有唯一答案 |
| Alternative | KEEP（我的保守偏好）：对不熟悉下拉者有价值；不做自动定时刷新或新同步机制 |
| Expected Benefit | LOW |
| Visual Change | LOW |
| Business Impact | NONE |
| Risk | MEDIUM（主动刷新可发现性下降） |
| Effort | S |
| Flutter Parity | DEVIATES（隐藏方案） |
| Recommendation | USER DECISION |
| User Decision | PENDING |

### OPT-010 · 单字段Add页面采用紧凑任务布局

| Field | Decision information |
|---|---|
| ID | OPT-010 |
| Page | Add Asset |
| Element | 大趋势主视觉、说明、名称Label与Save位置 |
| Current | 184rpx圆主视觉、较大引导间隔、两行说明；Save由flex下推到底部，不是fixed |
| Problem | 内容与保存相距较远；有较大装饰/引导区，但当前键盘/视觉已PASS |
| Proposal | 紧凑替代：不显示大趋势装饰，保留任务标题；说明合成“输入股票、ETF或基金名称，用于记录交易”；Label用“资产名称”；Save跟在输入卡之后，不再用空白推到底部；不缩小native input/Save触控高度，不增加固定浮层 |
| Why | 优化整个任务区，而不是2/4rpx微调；减少视觉与操作距离 |
| Alternative | KEEP已批准引导式布局与底部Save；此方案没有证据表明必须改。不要同时叠加固定保存条 |
| Expected Benefit | MEDIUM |
| Visual Change | MEDIUM |
| Business Impact | NONE |
| Risk | MEDIUM（新的键盘/安全区/Save位置需验证） |
| Effort | M |
| Flutter Parity | DEVIATES |
| Recommendation | OPTIONAL |
| User Decision | PENDING |

**Evidence status：NEEDS USER SCREENSHOT**，用于决定/验证这项替代布局：当前真机Add Asset聚焦名称、软键盘展开、能够看清输入与保存位置的一张整页截图。现有聚焦模拟器截图不含屏幕键盘；用户此前键盘PASS仍保留，不要求为本提案复验整套页面。

### OPT-011 · History摘要的单行版本

| Field | Decision information |
|---|---|
| ID | OPT-011 |
| Page | Sell History |
| Element | 摘要标题、总条数与装饰图形 |
| Current | 粉色摘要“卖出记录”+“共N条卖出记录”+趋势圆图；min-height=184rpx |
| Problem | 同一短语出现两次、装饰提高摘要最低高度；总数本身有价值，不应简单删掉 |
| Proposal | 可选紧凑摘要：保留原粉色表面/字号体系，合为“卖出记录 · N条”，省去独立第二行与趋势装饰，不另设整块184rpx最低高度；不改每笔四字段/收益色/历史计数口径 |
| Why | 为长列表让出一个说明层级，比压缩日期/四字段/触控按钮更安全 |
| Alternative | KEEP现有批准摘要；单条历史的大留白是数据少，不是采用紧凑版的充分理由 |
| Expected Benefit | MEDIUM |
| Visual Change | MEDIUM |
| Business Impact | NONE |
| Risk | LOW（长数字须完整可读，必要时允许换行） |
| Effort | S |
| Flutter Parity | DEVIATES |
| Recommendation | OPTIONAL |
| User Decision | PENDING |

## C. NOT RECOMMENDED

### OPT-012 · 全局压缩导航、参数卡、记录卡与触控尺寸

| Field | Decision information |
|---|---|
| ID | OPT-012 |
| Page | Home / Detail / History / Cleared |
| Element | Navigation、card height、section gap、button与empty-state全局尺寸 |
| Current | 已批准布局，有效两层/四字段信息；44px导航触控，48/64/88rpx等按钮具有不同语义 |
| Problem | “有空白所以整体缩小”的假设没有足够证据；状态栏/安全区、少量记录留白不能归入浪费 |
| Proposal | 审查候选为全局密度压缩；结论不采纳，保持现状。尤其不压胶囊/导航安全区、不缩触控、不统一砍参数卡/日期块/错误与空态高度 |
| Why | 已批准卡片清晰，现有首屏信息量合理；收益应优先来自删无效整块/重复层级 |
| Alternative | 先逐项决定OPT-002/004/006/010/011；若仍希望提高记录密度，再以具体小屏长列表证据形成局部候选 |
| Expected Benefit | LOW |
| Visual Change | HIGH |
| Business Impact | LOW（可操作性风险；计算规则不变） |
| Risk | HIGH |
| Effort | M |
| Flutter Parity | DEVIATES |
| Recommendation | NOT RECOMMENDED |
| User Decision | PENDING |

### OPT-014 · 删除Home资产状态Chip

| Field | Decision information |
|---|---|
| ID | OPT-014 |
| Page | Home Asset Card |
| Element | 持仓中/关注中Chip |
| Current | Chip说明单个资产状态，总览只给全局状态数量 |
| Problem | 两者被误认为重复；没有证据表明每卡状态没有业务价值 |
| Proposal | 审查删除候选；结论不删除，保留现有Chip与真实状态映射 |
| Why | 无需从0数量/空价格推测状态，扫读更直接；全局数量无法替代单卡状态 |
| Alternative | 如果未来列表明确按状态分组再重新讨论；本轮不新增分组或统计 |
| Expected Benefit | LOW |
| Visual Change | MEDIUM |
| Business Impact | NONE |
| Risk | MEDIUM（状态发现能力下降） |
| Effort | S |
| Flutter Parity | DEVIATES（删除方案） |
| Recommendation | NOT RECOMMENDED |
| User Decision | PENDING |

## Removal Candidates

下表包括可移除/隐藏与明确不建议移除的元素，不是批量删除授权。资源文件/代码不因UI候选自动删除。

| ID | Element | Reason | Alternative Entry | Risk |
|---|---|---|---|---|
| OPT-001 | 正常用户开发区/验收提示 | 开发工作流无日常任务价值 | 开发环境仍保留Verify/transfer/inspect/preview；正式import保留 | LOW，须真正隔离而非只删菜单 |
| OPT-002 | 更新/设置/关于占位、空应用分组 | 无callback，视觉像可用菜单 | 无需替代，原版没有业务；可保留非交互未开放行 | LOW |
| OPT-003 | 详情Star | 无业务、按钮期待落空 | 无收藏任务；保留Icon System资源以便恢复 | LOW |
| OPT-004 A | 清仓chevron | 与文字按钮同一路由 | KEEP“查看记录”按钮 | LOW |
| OPT-004 B | 清仓“查看记录”Button | 与新整卡入口合并，仅B方案适用 | 新整卡+非独立chevron提示，需显式选择B | MEDIUM |
| OPT-005 | 非空Banner/清仓副标题 | 页目的重复说明 | 保留页面标题与空态定义 | LOW，首次非空进入解释减少 |
| OPT-006 | 详情历史strip中的买入计数 | 与持仓Header重复且容易误解为sell count | 持仓Header N完整保留；History入口不删 | LOW |
| OPT-008 | 显式Refresh | 多种重读入口 | onShow/pull-down/错误态reload | MEDIUM，建议用户决定 |
| OPT-009 | Add search icon | 输入不是搜索 | Label + native input + placeholder | LOW |
| OPT-010 | Add大装饰/重复引导、Save前推底空白 | 单字段任务距离过大 | 保留标题/一句说明/名称/跟随Save | MEDIUM，需键盘证据 |
| OPT-011 | History重复第二句与装饰 | 可用单行摘要保留总数 | “卖出记录 · N条” | LOW |
| OPT-013隐藏替代 | 暂未开放Export可见入口 | 当前没有实际文件输出 | 未来真正Exporter交付后恢复；默认提案保留未开放行 | LOW，不能把缺口写成已完成 |
| OPT-014（不建议） | Home状态Chip | 全局数量不能替代单卡状态 | 仅靠余量推测不足 | MEDIUM |

不建议移除：Home空态添加Button或FAB、Home/Drawer清仓入口任意一处、History三点/Modal、参数卡、持仓真实计数、买卖成本/数量/收益字段、清仓统计四字段。它们不是无意义占位。

## Simplification Candidates

| Page/区域 | ID | 合并/简化方向 | 保留内容 |
|---|---|---|---|
| Drawer | OPT-001/002/013 | 正式任务与开发分离、应用占位收敛、未开放出口诚实呈现 | 原品牌与样式、正式import、Cleared |
| Cleared Card | OPT-004/005 | 一个明确动作入口，减少重复状态解释 | 资产名、四统计、History路径、已批准统一图标 |
| Detail历史strip | OPT-006 | 明确历史目的；有效buy数量只显示一次 | History入口与持仓Header数量 |
| Detail Empty | OPT-007 | 首次买入任务说明，可选直接CTA | 原有FAB和全部表单规则 |
| Add Asset | OPT-009/010 | 不暗示搜索；可选一段简短任务区/跟随Save | 名称/native input/校验/保存/安全区 |
| History Summary | OPT-011 | 标题/总条数单行化 | 总条数、原色体系、全部记录信息 |

## 视觉密度与开发元素的实施边界（仅供决策）

| 区域 | 有价值的密度机会 | 目前不建议 |
|---|---|---|
| Drawer | 删除三个占位整块和开发区域，减少实际滚动层级 | 改品牌渐变、菜单阴影或圆角凑优化 |
| Detail | 去一次重复计数；空态决定是否直接买入 | 折叠核心参数、全局缩卡、移除日期块、缩危险点击面积 |
| Cleared | 去重复动作/每卡副标题/非空定义Banner | 为一个资产下方空白增加图表或新统计 |
| Add | 整个引导装饰区与Save位置的取舍 | 2/4rpx微调、无键盘依据就增加固定底栏 |
| History | 单行摘要减少一层说明 | 删四业务字段、改收益颜色、用整卡点击撤回 |
| Empty States | 任务说明明确；按页保留语义 | 为密度统一削去所有空态说明/插图或把错误伪装为空态 |

| 开发能力 | 正常用户 | 开发者 | 隔离建议 |
|---|---|---|---|
| Verify Page | 不应看到验证区初始化/清空/回归按钮 | 保留 | DEV_ONLY路由/入口可达性，不仅隐藏菜单 |
| 导入已验证数据 | 不应混淆正式文件导入与跨区覆盖 | 保留迁移/验收用途 | DEV_ONLY，现有预览/明确确认仍保留 |
| inspect=1 | 不应看到“只读验收”行为差异 | 保留具体页面验收 | 开发构建/明确开发运行条件限定；不把query本身当安全边界 |
| preview=empty | 不应看到人工空态预览 | 保留标注只读截图用途 | 开发环境限定，正式版本不激活预览 |
| diagnostic logging | 不应在正式运行持续输出文件名/数量 | 保留按需开关 | 正式默认关闭；不输出CSV/资产内容 |

若后续批准实施，仅在相应UI/开发呈现范围接线；不清Storage、不自动搬迁、不改Repository/Domain/CSV/Transaction Rules、不删除开发实现。凡涉及批准导航/布局变化，只对批准ID做局部回归与必要设备验证，不顺带重设计。

## 本轮范围核对

本轮只新增本文件。生产TS/WXML/WXSS/JSON、工程配置、图标资源和Flutter未修改；没有新增分析脚本或变更旧报告。前后对比保护清单：微信644个既有文件（不含依赖/缓存/构建输出/Git及本新文档），Flutter7175文件，文件路径与内容摘要保持一致。原PNG逐文件包含在保护摘要中，未覆盖或重生成。

Automation：保留此前358 PASS / 0 FAIL、TypeScript strict PASS；无代码变化，未重复测试。Computer Use：NONE。Phase 2D：NOT STARTED。

# User Decision Sheet

| ID | 简短描述 | Codex建议 | Benefit | Risk | User Decision |
|---|---|---|---|---|---|
| OPT-001 | 正常用户隔离开发验收与诊断 | STRONGLY RECOMMEND | HIGH | LOW | APPROVE / IMPLEMENTED |
| OPT-002 | 隐藏更新/设置/关于占位 | STRONGLY RECOMMEND | HIGH | LOW | APPROVE / IMPLEMENTED |
| OPT-003 | 暂时隐藏无业务星标 | RECOMMEND | MEDIUM | LOW | APPROVE / IMPLEMENTED |
| OPT-004 | 清仓保留查看记录，取消重复箭头（A） | RECOMMEND | MEDIUM | LOW | APPROVE A / IMPLEMENTED |
| OPT-005 | 非空清仓定义与状态文案去重 | OPTIONAL | MEDIUM | LOW | APPROVE CONSERVATIVE / IMPLEMENTED (Info Banner保留) |
| OPT-006 | 明确卖出历史入口，买入数量只显示一次 | STRONGLY RECOMMEND | HIGH | LOW | APPROVE / IMPLEMENTED |
| OPT-007 | 详情空态说明及直达买入 | OPTIONAL | MEDIUM | LOW | HOLD |
| OPT-008 | 隐藏显式Refresh，保留下拉/错误重试 | USER DECISION | LOW | MEDIUM | APPROVE / IMPLEMENTED |
| OPT-009 | 去掉名称输入的搜索图标 | RECOMMEND | MEDIUM | LOW | APPROVE / IMPLEMENTED |
| OPT-010 | Add紧凑任务区，Save跟随输入卡 | OPTIONAL | MEDIUM | MEDIUM | HOLD |
| OPT-011 | History摘要改成单行总条数 | OPTIONAL | MEDIUM | LOW | HOLD |
| OPT-012 | 全局压缩导航/卡片/触控（不建议） | NOT RECOMMENDED | LOW | HIGH | REJECT |
| OPT-013 | 导出CSV明确未开放、非交互呈现 | RECOMMEND | MEDIUM | LOW | HOLD |
| OPT-014 | 删除Home状态Chip（不建议） | NOT RECOMMENDED | LOW | MEDIUM | REJECT |

用户可逐项回复：`OPT-001 APPROVE`、`OPT-002 REJECT`、`OPT-003 HOLD`。APPROVE表示批准该ID的Proposal主方案；若选择Alternative，请在ID后明确方案（例如`OPT-004 APPROVE B`）。OPT-004未注明B时主方案是A；OPT-013未注明隐藏时是未开放非交互行。

每个ID独立，未回复项继续PENDING。REJECT禁止实施；HOLD保持现状；C组默认保持现状，不因其他ID批准而改变。本轮结束后不自动修改；下一轮只处理用户APPROVE的ID，不进入Phase 2D，不开发新业务。

## Batch01最终决策补充

- OPT-015 Home Overview In-place Filtering：APPROVE / IMPLEMENTED。
- OPT-016 Duplicate Name UI/Application Guard：APPROVE / IMPLEMENTED，CSV/Domain仍允许历史重复。
- Existing Duplicate Merge：PLAN ONLY / NOT IMPLEMENTED。

上述APPROVE项是USER APPROVED DEVIATION，不能因旧Flutter差异恢复。HOLD/REJECT项未实施；本批55新测试+原358全通过=413 PASS / 0 FAIL，strict PASS。Computer Use NONE，截图仍PENDING，不进入Phase2D。

## 新增用户批准 UX Polish Addendum

OPT-017 Typography System Consolidation、OPT-018 Drawer Motion、OPT-019 Loading Flash Elimination：APPROVE / CODE COMPLETE。82规则字体解析值保持；Drawer持续挂载和transform/opacity过渡；150ms首次Loading延迟/ready保护与已有内容保留。443 PASS / 0 FAIL、strict PASS；真机动效/闪屏反馈PENDING。详见docs/ux-polish-report.md。
