# APPROVED UI SYSTEM BASELINE

批准日期：2026-10-03（Asia/Shanghai）。依据：用户在Phase 2C UI Bugfix Final Closure中明确确认全部关键真机截图验收通过。最终True Device Visual Review：PASS WITH ACCEPTABLE PLATFORM DIFFERENCES；Phase 2C UI Bugfix和UI/Icon System Consolidation均PASS。

以下三份关键真机证据已获用户批准，**不得覆盖或重新生成**。当前工作区未发现原PNG，审批结果与本地归档情况分开记录：验收已完成；原图尚未本地归档；本轮没有新建替代图或模拟器截图。见approval-record.json。禁止用unusable-captures填补这些文件名。

| 批准证据文件 | 页面与操作 | 用户确认内容 | 结果 |
|---|---|---|---|
| 06_sell_history_action_sheet_true_device.png | Sell History→点击记录右上… | 微信原生ActionSheet，含卖出撤回/取消，无旧Custom Popover；深色系统主题差异接受 | PASS |
| 07_rollback_modal_true_device.png | 选择卖出撤回 | 原生Modal，文案及取消/确定撤回正常，无自绘确认框 | PASS |
| 08_cleared_nonempty_true_device.png | 已清仓资产非空卡片 | 旧↶消失，新图标完整，无裁切/异常字形，与查看记录文字对齐正常 | PASS |

Add Asset额外视觉回归：用户确认PASS。此次关闭验收，不要求重新截图或重复全页面巡检。

此前错误归档的旧Home重复帧及派生图仍保留于unusable-captures，仅作历史问题记录，不属于APPROVED证据。evidence-manifest.json的UNUSABLE状态仅指这些历史归档；批准状态见本README与approval-record.json。工程优化的真实设置/Home/Drawer截图另存../engineering-optimization-01/，不冒充上述真机证据。

后续约束：先读UI_SPEC.md、ICON_MAP.md、icon-inventory.md、component-inventory.md和AGENTS.md。页面视觉遵循Flutter/Approved WeChat Baseline；标准操作图标统一app-icon；特殊业务illustration保留。三点菜单wx.showActionSheet，危险确认wx.showModal，日期native picker，输入native input，不重新自绘系统控件。

本次只更新文档，保留358 PASS / 0 FAIL及TypeScript strict PASS，不重复运行测试。PHASE 2C COMPLETE / READY FOR NEXT PHASE。本轮停止；下一阶段由用户决定，不进入Phase 2D / CSV Export / Cloud / Server。
