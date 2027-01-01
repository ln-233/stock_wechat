# Phase 2B 实际微信渲染验收

2026-10-02 批准状态：**PHASE 2B APPROVED BASELINE**。Detail：**APPROVED WITH ACCEPTABLE PLATFORM DIFFERENCES**；Buy / Sell / Dividend / Parameters：**SOURCE-BASED APPROVED**。依据已有 GUI 写操作证据及本次用户明确授权的替代 Persistence 闭环；原 E2E 最终快照不可访问的限制见 [续验报告](../phase2b-e2e-01/README.md)。原截图和裁剪结果不变；真实手机仍由用户按需要做 smoke test。本轮停止，不进入 Phase 2C。

2026-10-01，Computer Use 实际操作微信开发者工具 Stable 2.02.2608080，基础库 3.17.3，iPhone 15 Pro Max 模拟器。本目录是 Phase 2B Round-01，没有 Phase 2A Round-03。下文描述当时只读截图采集过程。

`*_devtools.png` 保留工具返回的原始窗口捕获字节（工具实际返回 JPEG 编码，归档扩展名为 png）。同名无后缀 `.png` 是手机矩形裁剪后编码的 PNG；窗口 1250×816，裁剪坐标 `(773, 90, 1054, 697)`，结果 281×607。没有重绘、修图、缩放或合成。`capture-manifest.json` 保存来源与输出 SHA-256；`*_accessibility.txt` 保存对应 UI 文本。

| 截图 | 实际观察 |
|---|---|
| 01_asset_detail.png | Home 进入详情；正式参数 10.0% / 2.0%；11 条 active buy |
| 02_add_operation.png | Flutter 原有三个操作：买入、分红、参数 |
| 03_buy.png | 日期、买入价格、买入数量；未提交 |
| 04_sell.png | 具体买入记录，默认收割价 1.557、剩余 5000；未提交 |
| 05_dividend.png | 日期、每十份分红价格；未提交 |
| 06_parameters.png | 正式参数预填 10.0 / 2.0；未提交 |
| 07_phase2a_home_regression.png | 返回 Home，2 个真实资产，批准布局保持 |
| 08_phase2a_drawer_regression.png | Drawer 布局保持 |
| 09_phase2a_add_asset_regression.png | 添加资产页布局保持，未输入或保存 |
| 10_compile_console_devtools.png | 最终普通编译，Errors: 0, Warnings: 3 |

真实资产通过 `Phase2B只读验收` 查看：Home query inspect=1 传至 Detail，首次进入也不重算，四类提交与删除均受 handler 保护。未点击提交/删除或创建 GUI 测试资产。写操作仅在自动化 fixture 执行。归档结束已切回普通编译并停留 Home。

Console 三条警告来自灰度基础库与两条微信内部 preload 提示，无新增应用运行错误。此前看到自动重载和 WAWorker reportRealtimeAction 不支持提示，也属开发者工具运行环境。

详情依据 `../../flutter-baseline/04_flutter_asset_detail.jpg`。四类表单没有 Flutter 截图，本次按源码及原生 GUI 验收批准为 SOURCE-BASED APPROVED。Computer Use 不替代真机验收。
