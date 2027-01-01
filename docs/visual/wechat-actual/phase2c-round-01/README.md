# Phase 2C actual WeChat rendering and GUI E2E

2026-10-03，Computer Use `@oai/sky` 控制实际微信开发者工具，iPhone 15 Pro Max 模拟器，65% 显示。结论：**SIMULATOR GUI E2E PASS**；真机待用户验收。[完整报告](../../../phase2c-completion-report.md)。

## 8 张验收截图

| PNG | 原始全窗口截图 | 内容 |
|---|---|---|
| [01_sell_history.png](01_sell_history.png) | 43_sell_history_final_devtools.jpg | 重启后有效 sell28，1000@11，+1000.000 |
| [02_sell_history_menu.png](02_sell_history_menu.png) | 44_sell_menu_final_devtools.jpg | 三点菜单：卖出撤回 |
| [03_rollback_confirm.png](03_rollback_confirm.png) | 45_rollback_confirm_final_devtools.jpg | 原生确认弹窗；最终取证取消，未再写入 |
| [04_cleared_empty.png](04_cleared_empty.png) | 04_cleared_empty_devtools.jpg | 带明确标注的只读原生空态预览 |
| [05_cleared_nonempty.png](05_cleared_nonempty.png) | 05_cleared_nonempty_devtools.jpg | 正式区本轮资产清仓后；旧测试资产保留 |
| [06_after_rollback.png](06_after_rollback.png) | 06_after_rollback_devtools.jpg | 部分撤回第二笔后，剩第一笔 sell26、+400.000 |
| [07_home_regression.png](07_home_regression.png) | 37_home_after_restart_devtools.jpg | 重启后 Home 总览 4 / 3 / 0 / 1 |
| [08_detail_regression.png](08_detail_regression.png) | 42_detail_after_restart_devtools.jpg | 重启后 buy46 剩余 500，成本 9.000 |

[双笔卖出历史](e2e_two_sell_history.png) 补充同日排序及两个收益；源文件 01_sell_history_devtools.jpg。清仓非空卡片按 Flutter 源码实现，**SOURCE-BASED IMPLEMENTATION**，没有非空 Flutter 截图基线。

![Sell History](01_sell_history.png)
![Cleared Nonempty](05_cleared_nonempty.png)

## 空态证据边界

正式区保留旧 UI_TEST_PHASE2B 清仓资产，未为截图撤回旧资产。04 通过开发者工具 GUI Console 导航到 `pages/cleared-assets/index?inspect=1&preview=empty`，使用同一原生 WXML / WXSS 空态，页尾标注“只读空态预览（正式区数据未改变）”。预览不读取或修改正式区，仅用于视觉验收。正式空态判断和预览只读约束有自动化测试；05 / 27 / 48 验证正式清仓列表实际变化。

## Persistence / Console 原始证据

- [context-before.txt](context-before.txt) / [context-after.txt](context-after.txt)：GUI 项目详情复制并保存；用户数据根目录与 AppID 相同，重启后文件系统会话子目录增加，完整保留。
- [restart-closed.json](restart-closed.json)：关闭项目和选择器后，Computer Use 运行程序列表不含 DevTools。
- [console-before.log](console-before.log) / [console-after.log](console-after.log)：GUI Console 只读 `wx.getStorageSync` 命令及结果，Console 原生 Save as 导出。
- [storage-before.json](storage-before.json) / [storage-after.json](storage-after.json)：离线从以上 GUI 日志解析，前后正式 checksum **39c4cf93**、revision **23** 及测试表完全一致。
- [persistence-results](../../../phase2c-persistence-results.json)：冻结查询核对最终有效买入 buy46 / sell28，持仓 500，收益 1000。
- 46_console_errors_enabled_devtools.jpg / 47_console_all_levels_devtools.jpg：Errors 已启用、随后 All levels，无运行时 Errors。DevTools Warnings / host timing 提示保留，不宣称零警告。
- 48_cleared_after_restart_devtools.jpg：重启后本轮资产不再清仓；旧清仓资产保留。

原始全窗口 JPG 共 50 张，另保存相应 accessibility 结果（部分为空）。保留日志保存系统对话框曾使模拟器短时无响应的现场；关闭提示后已恢复并完成后续导航。28 文件名含 home，但画面仍为清仓页；Home 实际刷新证据使用 29 / 30 / 37，不将 28 误当作 Home。

## 证据生成

`tools/phase2c-evidence.py` 只对 1250×816 原始 JPG 裁剪 `(773,90,1054,697)` 设备区域，输出 281×607 PNG；无缩放、重绘、替换像素或生成 UI。原始截图和指针提示保留。[evidence-manifest.json](evidence-manifest.json) 记录来源、裁剪参数及 SHA256。46 之后 Console 面板宽度改变，保留全窗口截图，不套用该裁剪范围。

可复核命令：`node tools/phase2c-readback.cjs`、`python tools/phase2c-evidence.py`；只处理本项目证据，不读写开发者工具内部 Storage 文件。

## 用户验收

1. 导入同一小程序工程，审阅上述 8 张截图及实际 History / Menu / Confirm / Cleared。
2. 真机使用新命名的测试资产：买入两笔、卖出、单笔撤回、全部卖完、从清仓列表撤回；对照数量和收益。不要将真实资产作为试写目标。
3. 关闭并重新启动小程序，核对新测试资产仍存在，Home / Detail / History / Cleared 一致。04 属只读视觉预览，真机正式空态仅在真实查询结果为空时出现。

本轮保留 UI_TEST_PHASE2C，未自动清理测试记录；无 Phase 2D / CSV Export / Cloud 开发。
