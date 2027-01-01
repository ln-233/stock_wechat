# Phase 2B E2E Resume & Persistence Investigation

2026-10-02：Computer Use USED；WECHAT DEVTOOLS SIMULATOR。

当前结论：**PHASE 2B COMPLETE — READY FOR PHASE 2C**。Phase 2B Simulator GUI E2E：PASS，按用户第 21–22 节明确授权采用当前正确环境的最小 Persistence / Readback 替代流程。原环境最终回读不可用单独记录；未确认业务 Storage Bug，不将 1610 标记为已正式回读。本轮停止，不进入 Phase 2C。

## 环境对照

| 项目 | Before Restart | Current | Match |
|---|---|---|---|
| Local Path | G:/Project/stock_wechat/ | G:/Project/stock_wechat/（项目详情确认） | YES |
| AppID | wx97ea4f727c0f951e（Round-01 项目 URI） | wx97ea4f727c0f951e（项目详情和运行时 API） | YES |
| Project Name | stock-wechat-phase1 | 配置及项目详情 stock-wechat-phase1；窗口 URI projectname=undefined | 配置一致；启动上下文不同 |
| Compile Type | miniprogram | miniprogram，普通编译 | YES |
| WeChat Login | 无账号身份记录，原 userDataPath 标识 4ee921… | 账号身份未确认，userDataPath 标识 f520ab… | UNKNOWN；不能由缓存目录推断微信账号 |
| DevTools | Stable 2.02.2608080 | Stable 2.02.2608080 | YES |
| Base Library | 3.17.3 | 3.17.3 | YES |
| Simulator | iPhone 15 Pro Max / 65% / 16 | iPhone 15 Pro Max / 65% / 16 | YES |
| userDataPath | 4ee921e5245aefbf48d8a396294b8d7c | f520ab8450e1f2c926d3b5286a669967 | NO |
| Namespace | stock.wechat.v1 | stock.wechat.v1；另有 stock.wechat.v1.backup | YES |

原环境来源：[Round-01 UIA](../phase2b-round-01/01_asset_detail_accessibility.txt)。上一轮重启后空环境来源：[30_restart_empty_home_accessibility.txt](30_restart_empty_home_accessibility.txt)。当前身份证据：31、32、48 的原生窗口捕获和 UIA。

**Persistence Root Cause：PROJECT CONTEXT SWITCH / DEVTOOLS STORAGE ENVIRONMENT SWITCH。** 相同 AppID 和项目路径不足以证明相同模拟器缓存环境。缓存标识变化已证实；具体是否更换登录账号/启动方式仍需用户确认。未确认原缓存被物理删除，也未将当前资产 ID 4 当成原测试资产。

## 只读调查

正式区是带 checksum 的单 key snapshot，stock.wechat.v1.backup 保存上一版。WechatStorageAdapter 使用 wx.getStorageSync / wx.setStorageSync；缺失快照读取为空但不写，损坏快照抛错。启动没有清空正式区。未发现 wx.clearStorage、removeStorage、startup reset 导致业务清空的路径。

当前运行时 AppID 正确；最小测试之前 currentSize=42KB、schemaVersion=1、revision=6，keys 为正式 key 和 backup key。正式区找不到 UI_TEST_PHASE2B。仅查询 key、容量、计数和指定测试资产；没有在 Console 注入数据，也未导入 CSV 或恢复备份。

## 最小 Persistence Test

按用户第 21–22 节授权，仅创建 UI_TEST_PERSISTENCE 并首次买入 100 @ 10.000，日期使用当日 2026.10.02，默认参数 15% / 3%。新分配 asset ID 4、buy ID 44。

关闭项目窗口及项目列表后，窗口清单中没有开发者工具窗口；重新启动同一已安装开发者工具，经保存的项目卡片打开 G:/Project/stock_wechat/，未重新导入项目或修改 AppID。登录状态保留，无扫码交接。重启后再次打开项目详情，路径与 AppID 一致。启动时出现短暂工具模拟器初始化错误，随后正常显示；最终实际重新编译后 Errors 0。

退出前后只读回读完全一致：revision=8、formal snapshot checksum=78659af5、asset ID 4、buy ID 44、quantity=100、price=10。Home 与 Detail 原生 GUI 均能看到记录。**SIMULATOR PERSISTENCE：PASS**。

原生 Console 选取复制得到的文本保存在 44 / 50 的 raw.txt 文件；45 / 51 为另存的规范 JSON。原始文本保留字节不变，两个回读文件一致。57 使用现有冻结 Domain `summarize` 对 GUI 导出的测试记录作离线分析；不是全量 live Repository 导出，也不恢复微信 Storage。

| 测试资产回读（清理前） | 结果 |
|---|---|
| schemaVersion | 1 |
| name / ID | UI_TEST_PERSISTENCE / 4 |
| archived / dr | 0 / 0 |
| parameters | annualPercentageRate 0.15 / dropStep 0.97 |
| buy / active buy | 1 / 1 |
| sell / active sell | 0 / 0 |
| holding quantity | 100 |
| cleared | false |
| Domain realized profit | 0 |

按用户要求，验证完成后从现有卡片菜单及确认框删除 UI_TEST_PERSISTENCE。清理后只读确认：revision=9、asset dr=1、active buy=0，Home 恢复原有 3 条资产。没有操作其他资产。证据 54、55、58。

## 原 E2E 最终回读限制

Create、两次 Buy、Partial Sell、Oversell Protection、Dividend、Parameters、Cleared 仍使用上一轮 00–28 的实际证据，未重跑整套写 E2E。

UI_TEST_PHASE2B / ID 4：**NOT FOUND**。原最终 Active Buy、Sell、Parameters、Cleared、Realized Profit 均无法从当前正式区最终回读；[20_final_storage_readback.json](20_final_storage_readback.json) 使用 null 明确表示不可读取，另列人工预期 1610，未伪造 PASS。旧的 partial/dividend 快照不是最终快照。

原环境 Persistence：**NOT TESTED IN ORIGINAL ENVIRONMENT DUE TO DEVTOOLS CONTEXT SWITCH**。

**Final Storage Readback：PASS（用户授权的替代最小测试范围）**，见 45 / 51 / 57；**Original UI_TEST_PHASE2B Final Readback：UNAVAILABLE**，见 20。用户第 21–22 节已明确允许原上下文不可访问时保留旧业务证据、仅补最小持久化闭环，无需重复整套 E2E 或另行批准这一替代流程。因此 Phase 2B Simulator GUI E2E 按该流程关闭，Round-01 正式批准；原资产收益 1610 仍不宣称已通过正式回读。

## 回归与自动化

Home PASS；Drawer 打开/滚动/关闭 PASS；Add Asset 进入/返回 PASS（33–38）。原 Phase 2B Detail / 四类表单采用已有 Round-01 和上一轮 E2E 视觉证据；没有为清仓资产添加入口或新 UI。

最终普通编译 Console：**CLEAN，Errors 0 / Warnings 3**（56、58 UIA）。警告为灰度基础库和两个内部 preload。调查期间工具启动和可视化编辑模式出现的平台错误已记入过程，最终编译无应用错误。

| Suite | Result |
|---|---|
| npm run typecheck | PASS |
| npm test | 120 / 120 PASS |
| npm run test:acceptance | 18 / 18 PASS |
| npm run test:ui | 47 / 47 PASS（41 + 6） |
| npm run test:csv-import | 18 / 18 PASS |
| npm run test:phase2b | 72 / 72 PASS |
| Total | 275 PASS / 0 FAIL |

六份 resume-automation-*.log 保存调查期间回归输出；报告及离线分析脚本完成后再次执行同样六项，最新输出为 resume-final-automation-*.log，仍为 275 PASS / 0 FAIL、strict PASS。

## 修改范围

本次只有 G:/Project/stock_wechat/ 中验收截图、UIA、只读回读、分析脚本、日志和报告。小程序代码、两份 project 配置、Domain、Repository、Storage Adapter、CSV 规则均未修改。原 Flutter 项目及冻结核心结果见最新 phase2b-safety-audit.json；原截图未覆盖。

真实手机仍需用户按需要做 smoke test。本轮停止，不进入 Phase 2C。
