# Icon Inventory — 修改前完整扫描

2026-10-04 Phase2D-A：新增 Drawer 备份与恢复 app-icon file/action/primary 使用位置，现存 export/action 图标用于真实导出页面入口。无新增 PNG/SVG/semantic，无图标尺寸/颜色修改，无手绘标准图标或替代符号。旧占位扫描记录仅作历史。


2026-10-04 Font Size Settings：新增 Drawer 公共设置位置，使用既有 app-icon setting/action/primary，资源与旧参数入口同源。无新 SVG/PNG，不修改既有图标资源或尺寸；不恢复历史更新/关于/清仓项。

2026-10-04 Batch02 Revision01：共享清仓卡新增header重新开仓add/sm/primary位置，复用既有app-icon及add--primary.png；无新资源，不恢复旧查看记录history位置或Drawer archive行。Home Overview四个基准图形不变。

2026-10-04 Batch02 最新批准位置变更：共享清仓卡片的查看记录/history 已移除，Drawer 清仓/archive 行已移除。没有新增图标；全套图标资源与映射不变，其他使用点继续 app-icon。下文 Batch01 与初始扫描仅为历史记录，不授权恢复这些位置。详见 ui-optimization-batch-02-report.md，真机新视觉仍待用户截图。

本清单保留历史扫描。2026-10-04批准Batch01已删除Home nav Refresh、Detail Star、Add Search、Cleared chevron的渲染位置，资源不删除/重生成。清仓history改由共享cleared-asset-card渲染，两页相同规则。统一app-icon与特殊插画KEEP清单不变；详见ui-optimization-batch-01-report.md。这些是USER APPROVED DEVIATION，后续不得按本历史清单重新添加。

扫描：miniprogram 全部 WXML / WXSS / TS / JSON / SVG。原始机器清单 ui-system-inventory.json：40处可见图标使用点、262条样式规则。无 inline SVG、base64 SVG、background-image icon、emoji icon 或 border箭头；button::after 是原生边框处理，不是图标。`…`在加载文案中是标点，不是菜单图标。

| 位置 | 页面/组件 | 业务语义 | 当前实现 | 当前尺寸 | 当前颜色 | 是否重复 | 建议处理 |
|---|---|---|---|---|---|---|---|
| `miniprogram/components/asset-card/index.wxml:5` | components/asset-card | 三点菜单 | 独立SVG more | 44rpx | #172033 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:9` | components/flutter-drawer | Drawer业务标识 | 独立SVG auto-graph-white | 64rpx(品牌) | #fff | 语义有近似复用 | KEEP baseline illustration |
| `miniprogram/components/flutter-drawer/index.wxml:13` | components/flutter-drawer | 清仓 | 独立SVG archive-primary | 48rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:14` | components/flutter-drawer | 导入 | 独立SVG import | 48rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:15` | components/flutter-drawer | 导出占位 | 独立SVG export | 48rpx | #4F63F6 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:17` | components/flutter-drawer | 更新占位 | 独立SVG update | 48rpx | #4F63F6 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:18` | components/flutter-drawer | 设置 | 独立SVG settings | 48rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:19` | components/flutter-drawer | 信息 | 独立SVG info | 48rpx | #4F63F6 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:21` | components/flutter-drawer | 导入 | 独立SVG import | 48rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-drawer/index.wxml:22` | components/flutter-drawer | 设置 | 独立SVG settings | 48rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-nav/index.wxml:5` | components/flutter-nav | 返回/菜单 | 独立SVG back,menu | 52rpx，max28px | #172033 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-nav/index.wxml:8` | components/flutter-nav | 未选收藏 | 独立SVG star-outline | 52rpx，max28px | #172033 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/components/flutter-nav/index.wxml:10` | components/flutter-nav | 刷新 | 独立SVG refresh | 52rpx，max28px | #172033 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/add-asset/index.wxml:5` | pages/add-asset | 添加资产主视觉 | 独立SVG trend-primary | 88rpx | #4F63F6 | 语义有近似复用 | KEEP baseline illustration |
| `miniprogram/pages/add-asset/index.wxml:10` | pages/add-asset | 搜索 | 独立SVG search | 52rpx | #7B8499 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/asset-detail/index.wxml:22` | pages/asset-detail | 三点菜单 | 独立SVG more | 36rpx | #172033 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/asset-detail/index.wxml:32` | pages/asset-detail | 设置 | 独立SVG settings | 40rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/asset-detail/index.wxml:42` | pages/asset-detail | 日期 | 独立SVG calendar | 36rpx | #7B8499 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/asset-detail/index.wxml:26` | pages/asset-detail | 添加 | 文本字符 ＋ | 44rpx(FAB) | white | 是 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/asset-detail/index.wxml:30` | pages/asset-detail | 添加 | 文本字符 ＋ | 36rpx(choice) | primary | 是 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/asset-detail/index.wxml:30` | pages/asset-detail | 进入/forward | 文本字符 › | 40rpx | muted | 是 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/asset-detail/index.wxml:31` | pages/asset-detail | 分红操作 | 文本字符 ✓ | 36rpx | success | 语义有近似复用 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/asset-detail/index.wxml:31` | pages/asset-detail | 进入/forward | 文本字符 › | 40rpx | muted | 是 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/asset-detail/index.wxml:32` | pages/asset-detail | 进入/forward | 文本字符 › | 40rpx | muted | 是 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/asset-detail/index.wxml:38` | pages/asset-detail | 关闭 | 文本字符 × | 44rpx | muted | 语义有近似复用 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/cleared-assets/index.wxml:8` | pages/cleared-assets | 清仓 | 独立SVG archive-primary | 68rpx | #4F63F6 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/cleared-assets/index.wxml:7` | pages/cleared-assets | 信息提示 | CSS圆容器 + 文本i | 容器32rpx/字24rpx | white/primary圆 | 语义有近似复用 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/cleared-assets/index.wxml:10` | pages/cleared-assets | 进入/forward | 文本字符 › | 48rpx | text | 是 | REPLACE app-icon；容器flex居中 |
| `miniprogram/pages/cleared-assets/index.wxml:12` | pages/cleared-assets | 查看历史 | 文本字符 ↶ | 字36rpx | white | 语义有近似复用 | 立即修复：字体字形依赖导致真机残缺弯钩；TDesign history |
| `miniprogram/pages/home/index.wxml:12` | pages/home | 股票数量主视觉 | 独立SVG layers | 44rpx | #fff | 语义有近似复用 | KEEP baseline illustration |
| `miniprogram/pages/home/index.wxml:14` | pages/home | 持仓/历史摘要业务主视觉 | 独立SVG trend-white | 44rpx | #fff | 是 | KEEP baseline illustration |
| `miniprogram/pages/home/index.wxml:16` | pages/home | 关注数量主视觉 | 独立SVG star | 44rpx | #fff | 语义有近似复用 | KEEP baseline illustration |
| `miniprogram/pages/home/index.wxml:18` | pages/home | 清仓数量主视觉 | 独立SVG archive | 44rpx | #fff | 语义有近似复用 | KEEP baseline illustration |
| `miniprogram/pages/home/index.wxml:23` | pages/home | Home空态插画 | 独立SVG wallet | 60rpx | #4F63F6 | 语义有近似复用 | KEEP baseline illustration |
| `miniprogram/pages/home/index.wxml:33` | pages/home | 添加 | 独立SVG plus | 48rpx | #fff | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/sell-history/index.wxml:7` | pages/sell-history | 持仓/历史摘要业务主视觉 | 独立SVG trend-white | 60rpx | #fff | 是 | KEEP baseline illustration |
| `miniprogram/pages/sell-history/index.wxml:8` | pages/sell-history | 历史空态 | 独立SVG history-danger | 104rpx | #FF4D67 | 语义有近似复用 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/sell-history/index.wxml:12` | pages/sell-history | 三点菜单 | 独立SVG more | 36rpx | #172033 | 是 | REPLACE app-icon；旧SVG无引用后DEPRECATE |
| `miniprogram/pages/sell-history/index.wxml:15` | pages/sell-history | 撤回 | 独立SVG undo-danger | 36rpx | #FF4D67 | 语义有近似复用 | DEPRECATE：改为原生系统UI后无需图标 |
| `miniprogram/pages/sell-history/index.wxml:21` | pages/sell-history | 警告 | 独立SVG warning | 76rpx | #FFB020 | 语义有近似复用 | DEPRECATE：改为原生系统UI后无需图标 |
| Home overview-decoration | Home | 总览装饰 | CSS圆/裁剪 | 208rpx | glow | 与Drawer装饰近似 | KEEP，非标准UI icon |
| Drawer drawer-glow ×2 | Drawer | 品牌背景装饰 | CSS圆/裁剪 | 184/172rpx | glow | 是 | KEEP，非标准UI icon |
| Detail grabber | Detail | 业务面板拖拽提示 | CSS圆角条 | 72×8rpx | #DDE2EC | 否 | KEEP，非操作icon |

## SVG分类与迁移

现有SVG总数 **24**，合计 **5414 bytes**；A标准图标17个，B业务/空态特殊图形7个；C装饰3处CSS（无独立SVG）；D重复/近似是交叉分类，不重复计数。

| 文件 | 分类 | 使用 / 处理 |
|---|---|---|
| archive-primary.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-drawer/index.wxml, miniprogram/pages/cleared-assets/index.wxml |
| archive.svg | B 特殊主视觉 | KEEP；miniprogram/pages/home/index.wxml |
| auto-graph-white.svg | B 特殊主视觉 | KEEP；miniprogram/components/flutter-drawer/index.wxml |
| back.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-nav/index.wxml |
| calendar.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/pages/asset-detail/index.wxml |
| export.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-drawer/index.wxml |
| history-danger.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/pages/sell-history/index.wxml |
| import.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-drawer/index.wxml |
| info.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-drawer/index.wxml |
| layers.svg | B 特殊主视觉 | KEEP；miniprogram/pages/home/index.wxml |
| menu.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-nav/index.wxml |
| more.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/asset-card/index.wxml, miniprogram/pages/asset-detail/index.wxml, miniprogram/pages/sell-history/index.wxml |
| plus.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/pages/home/index.wxml |
| refresh.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-nav/index.wxml |
| search.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/pages/add-asset/index.wxml |
| settings.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-drawer/index.wxml, miniprogram/pages/asset-detail/index.wxml |
| star-outline.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-nav/index.wxml |
| star.svg | B 特殊主视觉 | KEEP；miniprogram/pages/home/index.wxml |
| trend-primary.svg | B 特殊主视觉 | KEEP；miniprogram/pages/add-asset/index.wxml |
| trend-white.svg | B 特殊主视觉 | KEEP；miniprogram/pages/home/index.wxml, miniprogram/pages/sell-history/index.wxml |
| undo-danger.svg | A 标准图标 | DEPRECATE 原生菜单/确认移除后；miniprogram/pages/sell-history/index.wxml |
| update.svg | A 标准图标 | REPLACE → DEPRECATE无引用旧资源；miniprogram/components/flutter-drawer/index.wxml |
| wallet.svg | B 特殊主视觉 | KEEP；miniprogram/pages/home/index.wxml |
| warning.svg | A 标准图标 | DEPRECATE 原生菜单/确认移除后；miniprogram/pages/sell-history/index.wxml |

D近似/重复：archive.svg / archive-primary.svg；trend-white.svg / trend-primary.svg；star.svg / star-outline.svg，颜色和用途不同，KEEP与标准替换分别处理。跨形式重复：SVG plus + Unicode＋；SVG history-danger + Unicode↶；SVG info + CSS文本i；三点more SVG用于3处、calendar用于所有日期表单。

## Alignment / offset audit

没有 margin-top/left 负值用来修图标。命中负位置：Home overview-decoration right -48/top -56；Drawer glow right/top -52、bottom -68，用于圆形装饰裁剪，保留。flutter-nav left/refresh top50% translateY(-50%)、标题translate(-50%,-50%)是正常绝对布局居中，保留。没有 icon glyph 额外translate hack。Cleared根因是Unicode字形，不是padding问题。

## Style inventory / risk

全量逐selector属性保存在 ui-system-inventory.json；色/字/间距/圆角/按钮/输入/表面/阴影/遮罩归类规则见 UI_SPEC.md。相同语义尺寸抽token；28卡片padding与32页面gutter、Home30总览padding不能机械合并；Add40页面边距独立。LOW图标/alias/container；必要MEDIUM单一app-icon；HIGHapproved布局/导航/全局spacing字号不做。

本清单在规范建立和UI改动之前生成，后续状态见 ui-system-consolidation-report.md。
