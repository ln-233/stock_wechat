# ICON_MAP — TDesign semantic icon system

2026-10-04 Phase2D-A：Drawer Export 复用现有 export/action 图标接真实导出路由；新增备份与恢复位置复用 file/action/primary（现存官方 file 资源）。不新增 semantic、图标资产或图标库，不重生成批准资源。下文“导出占位”是历史状态。


2026-10-04 Font Size Settings：Drawer 新“偏好设置 → 设置”复用当前实际 semantic `setting` / action / primary（用户附件中的 settings 指该现存齿轮语义）；不新增别名、资源、手绘图标或第二库。字体偏好不调整 app-icon 尺寸或图标颜色。旧“设置占位”删除记录由该真实可用入口覆盖。

2026-10-04 Batch02 Revision01：清仓header重新开仓使用已有 `<app-icon semantic="add" level="sm" tone="primary" />`（官方TDesign add资源，图标36rpx）。不新增SVG/PNG、semantic或图标family；查看记录history/footer和Drawer清仓archive位置仍删除。

2026-10-04 Batch02 当前规则覆盖下文旧位置记录：清仓卡片删除查看记录按钮及 history 图标，不显示替代图标；Drawer 删除 cleared 行及 archive 位置。清仓组件移除无用 app-icon 注册，其他组件继续统一 Icon System。history、archive semantic/资源仍供卖出历史空态、清仓空态等使用，不删除或重生成资源。首页总览 archive 特殊基准图形保持。

2026-10-04 Batch01 USER APPROVED DEVIATION：Home不渲染refresh、Detail不渲染star、Add不渲染search、Cleared不渲染forward；这些semantic资源和映射仍保留，不新增另一种图标代替。下表旧“使用位置”属于系统建立时记录，不授权恢复已删除位置。Home overview的star/layers等特殊基准图形保持。共享cleared-asset-card的查看记录继续app-icon history/sm/white。

标准 UI 图标唯一来源：[Tencent TDesign Icons](https://github.com/Tencent/tdesign-icons)，固定 npm `tdesign-icons-svg@0.4.7`。下表 icon 名均在该包 src 中实际确认，禁止凭记忆发明名称。使用 `<app-icon semantic="history" level="sm" tone="white" />`；页面不得直接指定任意资源路径或 px 尺寸。默认值由 components/app-icon/config.ts 统一提供。

| Semantic | 官方 Icon Name | Level / 默认 rpx | 默认颜色 | 使用位置 / Notes |
|---|---|---|---|---|
| add | add | action / 48 | white #FFFFFF | Home / Detail FAB；选择行覆盖 primary |
| delete | delete | sm / 36 | danger #FF4D67 | 原生危险操作语义预留 |
| edit | edit | sm / 36 | text #172033 | 编辑语义预留 |
| back | arrow-left | navigation / 52（max28px） | text | flutter-nav |
| forward | chevron-right | sm / 36 | muted #7B8499 | Cleared arrow / operation choices |
| more | ellipsis | sm / 36 | text | 三点横向菜单；Home md44 |
| history | history | sm / 36 | primary #4F63F6 | 查看记录 white；History empty danger/display104 |
| undo | rollback | sm / 36 | danger | 卖出撤回语义；系统菜单不自绘图标 |
| setting | setting | action / 48 | primary | Drawer / Parameters choice control40 |
| search | search | lg / 52 | muted | Add Asset input |
| refresh | refresh | navigation / 52（max28px） | text | Home nav |
| info | info-circle-filled | xs / 32 | primary | Cleared notice；Drawer action48 |
| warning | error-triangle | sm / 36 | danger | 系统危险确认语义预留 |
| calendar | calendar | sm / 36 | muted | 原生 date picker leading/trailing |
| star | star | navigation / 52（max28px） | text | 未选状态，既有星标空实现不改 |
| star-selected | star-filled | navigation / 52（max28px） | primary | 仅视觉配对资源，不新增星标逻辑 |
| upload | upload | action / 48 | primary | 上传语义预留 |
| download | download | action / 48 | primary | 下载语义预留 |
| import | folder-import | action / 48 | primary | Drawer 导入 |
| export | folder-export | action / 48 | primary | Drawer 导出占位，业务未迁移 |
| file | file | action / 48 | primary | 文件语义预留 |
| archive | folder | xl / 68 | primary | Cleared empty / Drawer action48；官方无 archive 名，统一 folder |
| check | check | control / 40 | success #12A66A | Dividend choice |
| error | error-circle | sm / 36 | danger | 错误语义预留 |
| close | close | md / 44 | muted | Form close button |
| menu | view-list | navigation / 52（max28px） | text | Home nav |
| update | refresh | action / 48 | primary | Drawer 更新占位，与 refresh 同源 |
| time | time | sm / 36 | muted | 时间语义预留 |
| filter | filter | sm / 36 | muted | 筛选语义预留 |

默认字体/资源不承担布局：app-icon 原生 flex container 居中，PNG image aspectFit；父 button / leading / trailing / nav 控制点击面积和 gap。原始图标均24×24，保留官方路径；只修正资源中 `view-box` → 标准 `viewBox`、指定输出尺寸/颜色，不手改 path。

## Size / color contracts

xs32 / sm36 / control40 / md44 / action48 / lg52 / xl68 / display104；navigation 是 lg 的平台 max28px alias；button sm、list-leading action、list-trailing sm、FAB action、empty xl/display。仅这些等级允许。illustration 60 / 64 / 88 等 legacy 图形保留独立 baseline 尺寸，不能用于标准操作图标。

颜色仅 text / muted / primary / danger / success / white。构建只生成配置中允许的组合；缺失 semantic、level、tone 不回退另一套图标，也不显示文本替代。原 PNG 192×192，满足当前最大104rpx在高密度屏幕的显示需求。

## Library evaluation before installation

原工程没有图标库，只有手写 SVG 和文本符号。官方 TDesign MiniProgram Icon 能用于原生 Component，但分发属于 tdesign-miniprogram 包，并引用 common WXSS/WXS 和远程 icon font；参见 [官方 WXML](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/icon/icon.wxml)、[官方样式](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/icon/icon.less)。本轮 registry 评估包 version1.17.0、unpacked1,656,077 bytes；无需为这些图标引入其余 UI 组件或远程字体链路。

选择同家族官方 tdesign-icons-svg0.4.7（tar413,833 bytes、unpacked1,736,764 bytes）作构建期 devDependency；@resvg/resvg-js2.6.2 仅为离线栅格工具，不是第二图标库，开发者工具不加载它。最终小程序只有所选 PNG、配置和 app-icon。图标来源/原SVG hash/PNG hash/实际包变化记录于 docs/ui-icon-build.json 与本轮报告。app 侧0运行时npm依赖，无需“构建 npm”，不改工程 AppID / Root / compiler。

## Legacy policy

KEEP：Home 总览 layers / trend-white / star / archive，Add 主视觉 trend-primary，Drawer 品牌 auto-graph-white，Home empty wallet，均已有明确 baseline。保留 SVG 文件和原位置，不作为新标准图标复用。

REPLACE：back / menu / more / refresh / search / settings / calendar / import / export / info / update / star-outline / plus / archive-primary / history-danger；用 app-icon 同家族资源。Unicode ↶、›、＋、✓、× 与 CSS info-i 同步替换。

DEPRECATE：替换后上述旧资源，以及只用于已移除 Popover/Confirm 的 undo-danger / warning。本轮保留旧文件，不一次删除；已确认无运行引用的文件在 inventory 标记，下轮删除前仍须重新检查引用。KEEP 只允许现有图形和位置，新增例外需明确证据。
