# UI Optimization Batch 02 — User Screenshot Review

最新Revision01验收请使用ui-optimization-batch-02-revision-01/README.md的5张截图与文字动作清单；Drawer本轮未改，无需重复截图。下面保留第一版请求，不要求两份清单重复提交。

状态：**WAITING FOR USER SCREENSHOT REVIEW**。Computer Use：NONE。此目录尚无新截图，不生成或覆盖旧批准证据。

最少4张真机截图：

1. `01_home_cleared_true_device.png`：首页顶部“已清仓”选中、数量与至少一张完整清仓卡同框。
2. `02_cleared_cards_true_device.png`：独立已清仓页显示完整卡片、提示条。尽可能包含正/负盈亏或最长名称/最大数字；检查2×2网格、无按钮、无异常底部留白。
3. `03_card_to_sell_history_true_device.png`：点击清仓卡片数据区进入对应卖出历史，标题资产名与上一张一致。请同时文字确认标题区、数据区、卡片内边距均可点击，以及返回后另一个清仓列表入口也能正确跳转；静态截图不能证明反馈/整个点击区域。
4. `04_drawer_cleaned_true_device.png`：Drawer 数据管理区域，显示导入数据库/导出 CSV，确认没有“已清仓资产”。使用普通用户模式时应无开发验收区。

可选第5张 `05_home_holding_comparison_true_device.png`：CURRENT 或 HOLDING 卡片，对照设计体系并确认原布局不变。

独立页面路由保留 `/pages/cleared-assets/index`，从微信开发者工具自定义编译指定该页面后在真机调试打开即可；无需恢复 Drawer 入口，也无需创建新导航。使用已有数据，验收不要求导入、撤回或写入测试数据。

如截图发现问题，只在用户批准范围内调整，验收前不标记视觉 PASS、不进入下一阶段。
