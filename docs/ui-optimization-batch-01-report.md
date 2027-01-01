# UI Optimization Batch 01

2026-10-04。Code + Automated Test + User Screenshot Review。Computer Use：NONE。Phase 2D：NOT STARTED。

**UI OPTIMIZATION BATCH 01 CODE COMPLETE**  
**WAITING FOR USER SCREENSHOT REVIEW**

## Implemented

| ID | 本批实施内容 |
|---|---|
| OPT-001 | 官方 envVersion 判定 develop；trial/release/未知环境和 userMode=1 普通模式关闭开发区域。Verify路由/全部处理器、inspect/preview深链、transfer预览/确认/回调有保护。服务实现保留，正式CSV Import可用，诊断只允许开发模式。 |
| OPT-002 | Drawer移除无业务更新/设置/关于及空应用标题；数据管理、品牌、独立清仓、正式导入和Export原占位保持。 |
| OPT-003 | Detail Star隐藏，资源/映射保留。唯一flutter-nav标题居中，胶囊/左按钮对称最大宽度避让、长名省略。 |
| OPT-004 A | 清仓卡去chevron，唯一查看记录+history保留；整卡不可点击，四统计不变。 |
| OPT-005 Conservative | 仅去逐卡已清仓资产副标题；独立页标题、Info Banner、空态定义保留。 |
| OPT-006 | Detail strip改查看卖出记录、不显示active buy数；N条仅在持仓header，无新count查询。 |
| OPT-008 | Home nav Refresh移除；汉堡/居中标题/胶囊保持，onShow/下拉/错误Retry保留。 |
| OPT-009 | Add Search leading移除、无替代装饰；主视觉/描述、股票名称Label/placeholder/native input/校验/Save和整体WXSS不变。 |
| OPT-015 | 股票数量改当前资产，四项页面内filter；保留渐变/四列/图标/数字/分隔/装饰，轻量白色半透明selected背景，无第二排Tab。Home与独立清仓页共享cleared-asset-card。 |
| OPT-016 | UI/Application普通create/rename trim exact guard，重复create事务前拒绝，原生Modal取消0write/确认只导航已有Detail；rename同名拒绝0write。CSV/底层不加名称约束。 |

### 开发入口

默认开发版保留Verify、transfer、inspect、只读empty preview和诊断开关。`userMode=1`在App.onLaunch或Home.onLoad设为本次普通用户会话、不持久化；去掉参数并完全重新启动可恢复。query不能在trial/release开启开发能力；API缺失/错误/未知envVersion默认关闭。

非开发Verify安全退出Home，全部public handler再次检查；非开发inspect=1/preview=empty深链也退出Home，避免忽略inspect却触发正常Detail进入写入。被拒路径未读取/写入快照。transfer原生确认回调再次核对环境。

envVersion合法值与安装的miniprogram-api-typings4.1.0核对；工程基础库3.17.3不变。官方API链接：<https://developers.weixin.qq.com/miniprogram/dev/api/open-api/account-info/wx.getAccountInfoSync.html>。浏览服务未能打开该页，因此取证以安装类型与当前项目配置为准；未用私有__wxConfig。

## Home Filter

| Filter | 集合 / 空态 |
|---|---|
| CURRENT | 默认holding+watching，首列currentCount只计这两类，独立overviewId/status Chip保留；空库暂无资产，仅清仓暂无当前资产。 |
| HOLDING | 既有Domain assetStatus=holding；暂无持仓资产。 |
| WATCHING | 既有Domain assetStatus=watching；暂无关注资产，不新增favorite。 |
| CLEARED | 复用clearedView→clearedAssets，与独立清仓VM相同；暂无已清仓资产，显示卖出次数/累计卖出数量/累计盈亏/最近卖出日期/查看记录。 |

点击只更新Home，不导航。onShow/下拉读回后重新应用当前filter，新建页默认CURRENT，不写筛选配置。空库仍显示原四列总览（0），让所有筛选/0结果可验收，原CURRENT空态内容保留。纯投影不改业务分类/交易/价格/清仓。

cleared-asset-card仅展示props、查看记录发`{id}` history event，无Repository/业务计算。两页回调使用既有清仓查询核对状态；过期卡片拒绝导航并刷新。

## Duplicate Policy

Create：输入trim后对dr=0、archived=0资产stockName exact match，包含清仓；排除隐藏/归档，不做大小写/证券代码/拼音/Unicode归一。历史多条同名确定性进入最低ID，不合并列表。

原生Modal“资产已存在”，取消/进入资产。取消0write；确认0write。确认前重读目标有效性和原名；改名/删除拒绝导航；pending防双击/改输入、回调仅消费一次、卸载后忽略，API/导航失败可见。

确认路由`fromDuplicate=1`只让Detail**首次进入**调用现有read替代enter，避免常规进入重算存储价格违反0write；onShow只读。它不是inspect，后续正常buy/sell/dividend/parameters可用。常规资产卡enter/recalculate及service不变。这是用户要求下的明确UI入口差异，不能删掉导致隐式写入。

Rename：排除自身ID，与其他有效资产同名则“已存在同名资产”、0write；原名/关系/revision/nextIds保持。唯一名称调用既有renameAsset。

CSV Import：**UNCHANGED**。源同名资产/四表ID/参数/交易关系忠实恢复。Parser、fieldMap、Formal Import、Verification、Snapshot不加guard。旧UI允许同名测试明确替换为批准差异，同时继续验证底层两资产/独立参数；新增真实Page取消/确认/Detail入口零写入/CSV/rename测试，未删除测试掩盖变化。

Existing Duplicate Merge：**NOT IMPLEMENTED**。Home不按名虚拟合并、启动/导入/Repository不去重。Merge Plan：[duplicate-asset-merge-plan.md](G:/Project/stock_wechat/docs/duplicate-asset-merge-plan.md)，合成数据只读识别和十四项未来安全决策，未读取真实金融明细。

## Automation

Previous：**358 / 358**，本批全部重新执行通过。  
New UI Optimization：**55 / 55**。  
Total：**413 PASS / 0 FAIL**。  
TypeScript strict：**PASS**。

| 命令 | 结果 |
|---|---|
| npm run typecheck | PASS |
| npm test | 120 / 120 PASS |
| npm run test:acceptance | 18 / 18 PASS |
| npm run test:ui | 41+6 = 47 / 47 PASS |
| npm run test:csv-import | 18 / 18 PASS |
| npm run test:phase2b | 72 / 72 PASS |
| npm run test:phase2c | 67 / 67 PASS |
| npm run test:ui-system | 16 / 16 PASS |
| npm run test:ui-optimization | 55 / 55 PASS |

输出保留docs/ui-optimization-batch-01-*.log，新增结构化结果ui-optimization-batch-01-test-results.json。覆盖filter/0结果/会话/新建、权威清仓/撤回、同名service/Modal/Detail初次与onShow零写入、rename/CSV历史重复恢复、环境隔离/深链/失效回调、安全区和批准删除项。

中途开发者工具发现Drawer新block漏闭合，已修复并将全量XML/资源检查加入新增测试。6页、11个WXML的结构/事件/usingComponents/图标/tokens通过。**静态检查不等于微信重编译或真机视觉验收。**

## Safety

| 范围 | Modified |
|---|---|
| Flutter Original | 0 |
| Frozen Core（14文件） | 0 |
| Business Core：buy/sell/rollback/dividend/parameters/prices/cleared | 0 |
| CSV Core/Formal Import/Verification/fieldMap | 0 |
| Storage schema/namespace/Snapshot/Repository | 0 |
| 全局typography/tokens/gradient/native ActionSheet与Modal规范 | 0 |
| 批准关键真机PNG/原icon resources | 0 |

基线ui-optimization-batch-01-baseline.json记录Flutter7175文件/304个受保护文件；tools/ui-optimization-audit.cjs摘要核对见ui-optimization-batch-01-safety-audit.json。只修改批准UI/presentation VM/Application guard/环境入口与diagnostic guard；工程压缩及lazy loading配置不变。

## User Approved Deviation / Scope

**USER APPROVED DEVIATION / INTENTIONAL PLATFORM / PRODUCT DEVIATION**：Home Refresh隐藏、Detail Star隐藏、Add Search删除、Cleared chevron/逐卡副标题删除、History入口语义优化、Duplicate Name UI Guard、Home Summary→Filter、普通模式开发区/空占位隔离。后续不得按Flutter差异擅自恢复；新增视觉状态等待用户截图批准。

HOLD OPT-007/010/011/013未实施：Detail empty CTA、Add紧凑改版、History摘要重设计、Export占位变化。REJECT OPT-012/014未实施：无全局压缩，不移除status Chip。没有Phase2D/CSV Export/Cloud/Server/Merge command。

## Missing Screenshots

请按 [截图说明](G:/Project/stock_wechat/docs/visual/wechat-actual/ui-optimization-batch-01/README.md) 提供：

1. 01_home_current_filter.png
2. 02_home_holding_filter.png
3. 03_home_cleared_filter.png
4. 04_drawer_clean.png
5. 05_detail_clean.png
6. 06_cleared_simplified.png
7. 07_add_asset_clean.png
8. 08_duplicate_name_modal.png

八图均PENDING，无Computer Use，无生成/覆盖/冒充用户截图。

## Final Status

**UI OPTIMIZATION BATCH 01 CODE COMPLETE**  
**WAITING FOR USER SCREENSHOT REVIEW**

停止，等待用户截图；不进入Phase2D，不执行Existing Duplicate Merge。

## 后续UX Addendum（2026-10-04）

OPT-017/018/019已另行批准实施。本文413测试/未修改Typography记录是Batch01完成时快照；后续语义字体alias保持全部解析值，Drawer与页面readiness已优化，当前总443 PASS / 0 FAIL、strict PASS。详见docs/ux-polish-report.md。Batch01视觉截图及UX motion review仍PENDING，不进入Phase2D。
