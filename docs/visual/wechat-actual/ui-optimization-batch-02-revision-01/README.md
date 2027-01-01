# Batch02 Revision01 — User True Device Review

**UI OPTIMIZATION BATCH 02 REVISION 01 CODE COMPLETE**  
**WAITING FOR USER SCREENSHOT REVIEW**

Computer Use：NONE。没有生成新截图，也没有覆盖既有批准证据。本轮无需再次截图Drawer。

| 最少真机截图 | 验收内容 |
|---|---|
| 01_home_current_selected_v2.png | CURRENT选中更明确；渐变、四列、图标、数字与尺寸保持 |
| 02_home_cleared_selected_v2.png | CLEARED选中更明确，清仓卡header显示重新开仓、2×2四指标 |
| 03_cleared_reopen_card.png | 独立已清仓页显示同一清仓卡和重新开仓 |
| 04_reopen_buy_form.png | 点击重新开仓，进入同一资产Detail并自动打开原添加买入记录表单，date picker/input保持native |
| 05_reopen_success_detail.png | 成功保存后停留该Asset Detail，显示新增持仓记录，不跳Home/Cleared、不重开表单 |

独立清仓页保留 `/pages/cleared-assets/index`，可通过现有开发者工具自定义编译在真机打开；无需恢复Drawer入口。

还需文字确认（截图无法单独证明动作或零写入）：

- Selected State：CLEAR / STILL TOO WEAK，切换四项是否同一选中效果、无跳动。
- Reopen Button：PASS / ISSUE，两处入口可用、独立触摸反馈、不同时跳History。
- Card Body → History：PASS / ISSUE，标题/数据/内边距仍进入该资产卖出历史。
- Reopen Cancel 0 Write：PASS / ISSUE，取消或返回后仍清仓、历史/参数未改，再进入不自动弹。
- Reopen Save → Holding Detail：PASS / ISSUE，同一ID新增买入、显示新持仓；返回后两处清仓列表卡片消失，CURRENT/HOLDING自然出现。

取消流程先执行；保存验收会真实新增一笔Buy，请使用你准备验收的资产和正确买入数据。只读inspect=1入口可查看表单但不会保存，不能用来验收实际重新开仓。用户决定何时提交，Agent没有通过Computer Use操作真实数据。

Selected State PASS / Reopen True Device PASS均尚未宣称。等待用户验收，不进入下一阶段。
