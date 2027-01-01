# UI Optimization Batch 01 — User Screenshot Review

**WAITING FOR USER SCREENSHOT REVIEW**。八图未提供，未宣称 Visual / True Device PASS。Computer Use：NONE；不生成替代截图，不覆盖既有 APPROVED UI SYSTEM BASELINE。

请重新编译当前项目，提供八张实际渲染截图。筛选验收数据应含持仓、关注、清仓，不需公开金融明细或 CSV。

| 文件名 | 内容 |
|---|---|
| 01_home_current_filter.png | 默认当前资产选中；数量=持仓+关注，原总览及状态 Chip 保留。 |
| 02_home_holding_filter.png | 点持仓中仍在 Home，只显示 holding。 |
| 03_home_cleared_filter.png | 点已清仓仍在 Home，四项清仓统计+查看记录，不跳独立页。 |
| 04_drawer_clean.png | 普通用户模式无开发验收、更新/设置/关于/空应用分组；正式导入和独立清仓保留。 |
| 05_detail_clean.png | 无 Star；标题居中避胶囊；查看卖出记录；持仓N只在header。 |
| 06_cleared_simplified.png | 独立非空清仓页保留 Info Banner；卡片无箭头/副标题，查看记录完整。 |
| 07_add_asset_clean.png | 输入前无 Search；主视觉、Label/input、底部 Save 保留。 |
| 08_duplicate_name_modal.png | 新增已有名称，微信原生资产已存在 Modal：取消/进入资产。 |

开发版默认保留工具。第04张请在开发者工具编译启动页设 `pages/home/index`、启动参数 `userMode=1`，再打开 Drawer。标志只在本次小程序运行会话生效，不写 Storage；恢复工具需完全结束本次运行、重新启动并去掉参数。Trial / Release 始终隔离开发能力，query不能开启。

另外观察 WATCHING、0结果文案、返回 Home/onShow 后 filter 保留、独立清仓入口。同名取消留在Add；确认进入原资产，无新 overview/parameter，价格/数量不因该入口改变。首次进入只读，随后正常交易仍可用。

已修复本轮早期 Drawer block 漏闭合。11个WXML标签/事件/组件资源静态检查通过，不能替代实际微信编译/渲染。如仍有错误，请保留完整错误文本与路径。
