# Data Safety Progressive Disclosure UI

日期：2026-10-04。依据本轮用户要求，仅调整 Data Safety 页面信息层级。

**DATA SAFETY UI OPTIMIZATION CODE COMPLETE**  
**WAITING FOR USER TRUE DEVICE UI REVIEW**

## 页面变化

之前状态、查看、恢复、诊断和技术说明常驻，视觉权重接近，正常页面直接展示 VALID_ACTIVE。现在正常状态收敛为“本机恢复点”标题、轻量 Chip、简短说明、用户态状态、“查看详情”和次级描边“恢复上一版本”按钮；正常页隐藏重新核对、版本选择、外部 CSV 恢复与底层风险长文。

查看详情只展开原四表计数：资产、买入记录、卖出记录、参数记录，不展示 generation、revision、checksum 或物理槽。恢复仍调用原 native Modal 和原 callback；仅调整 Modal 文案，说明当前内容替换、建议先导出 CSV、成功后立即反恢复及失败可能失去旧恢复点。

异常时显示简短用户说明与原诊断入口。明确版本、外部 CSV、Legacy previous 恢复等能力全部保留原 guard 和处理流程；按钮只是按 presentation 状态显示，没有改变 recovery decision。内部 enum 留在页面代码与测试，不直接插值到 WXML。PUBLISH_STATUS_UNKNOWN 优先读取共享 gate 的原因，避免只读视图 WRITE_LOCKED 掩盖“数据保存状态需要重新确认”。

| 条件 | Chip / 用户状态 | 可见操作 |
|---|---|---|
| VALID_ACTIVE + 合法 previous | 可用 / 本机数据正常 | 查看详情、恢复上一版本 |
| VALID_ACTIVE + previous missing | 暂无恢复点 / 本机数据正常 | 保持外部导出入口 |
| VALID_ACTIVE + previous invalid | 不可用 / 本机数据正常 | 简短导出备份提示，不能恢复坏 previous |
| 只读／异常／需要核对 | 需核对 / 对应用户文案 | 原重新核对；按原条件显示版本选择、CSV 或旧版恢复 |

外部备份保留原四表摘要、导出主按钮、文件结果、发送／重发按钮及最近 3 份提示；只简化“包含全部资产和历史记录”的说明。导出生成、回读校验、Share TAP、取消分类、文件生命周期原样保留。

## 文件与范围

生产文件只改 3 个、新增 1 个：

- `miniprogram/pages/data-safety/index.ts`：纯 presentation 接线，恢复 Modal 文案。
- `miniprogram/pages/data-safety/index.wxml`：标题／Chip／详情／次级恢复与状态条件。
- `miniprogram/pages/data-safety/index.wxss`：现有 token 的 Chip、Flex wrap、文本链接、描边按钮与诊断分隔。
- `miniprogram/ui-adapter/data-safety-presentation.ts`：纯状态／previous → 用户文案与显示规则，无 wx／Storage／Repository 调用。

没有新增 Custom Component、图标、框架、动画、WXS、Canvas 或任何固定 px 字号。恢复点标题可换行，Chip 有最大宽度与可换行保护；详情数值继续原 2×2 minmax(0,1fr) Grid／overflow-wrap。所有字号／行高／圆角／颜色／间距沿用现有 token 和五档 Font Preference。

Snapshot V2 六个模块、Storage、Repository、Migration、Reconciliation、Domain、CSV、Home、Drawer、Font Preference 及 Flutter 原项目：**本轮修改 0**。原 Snapshot V2 baseline／implementation audit／STOP 历史和批准截图保持原 SHA。当前 UI before/after 的独立 SHA 清单见 `data-safety-ui-baseline.json`／`data-safety-ui-audit.json`，没有重写原 V2 审计。

测试文件新增 `tests/data-safety-ui.cjs`、`tests/data-safety-ui-source.cjs`；既有 `storage-v2.cjs` 与 `storage-v2-legacy.cjs` 仅把 Data Safety TS／WXML 的静态 SHA 检查接到明确授权的 UI before/after 链。当前真实源码仍严格核对新 SHA，UI 改动前 SHA 仍等于原 V2 SHA，其余文件仍核对原 SHA；未删除／跳过既有断言、fixture 或运行时 case。新套件单独验证所有恢复／生成／发送处理方法逐字未变，restore 方法仅 Modal content 文案变化。

## 本次实际验证

- 新增 UI／真实 V2 Page callbacks：**52 PASS / 0 FAIL**。
- 全部既有 V1 版本化回归：**794 PASS / 0 FAIL**。
- 原真实 Snapshot V2 故障矩阵／接线回归：**266 PASS / 0 FAIL**。
- TypeScript strict：**PASS**。
- 实际 WXML／组件／资源静态检查：**PASS：8 pages / 13 WXML**。

52 项覆盖各枚举用户态映射、Chip、正常／异常 WXML 条件、只读展开、native Restore／取消／反恢复、Manifest 与 active 异常、实际同-g 冲突、Unknown gate／核对后隐藏诊断、I/O 不可用、两槽坏／无 head、Legacy previous、版本选择和 CSV picker cancel、导出 section、真实生成／direct TAP／cancel 三拼写、五档偏好中的 1／3／5 档，以及 320／375／430 宽度的静态字号／布局预算。所有危险恢复取消均检查整张 Map、previous、revision、preference 和写计数无变化；CSV 发送前检查没有 Storage 读取。

52 项不是微信原生渲染截图或真机布局 PASS。字体预算只验证 token、流式布局和文本宽度上界；没有测量微信实际字体栅格、系统 Modal 外观或设备像素尺寸。真机视觉仍需用户确认。既有 794 项仍是版本化 V1 回归，不能说全部在 V2 上运行；266 项和新 52 项使用真实当前生产 V2 接线。

日志／结果见 `data-safety-ui-test-results.json`、`data-safety-ui-regression-results.json`、各 `data-safety-ui-*.log` 和 `data-safety-ui-resource-check.json`。本轮未使用 Computer Use。

UI 专项执行方式：先 `npm run build:test`，再 `node tests/data-safety-ui.cjs`。原 package.json 和既有 npm scripts 未修改；全部 17 个既有测试命令本次重新执行。

## 最少真机截图

1. 字体 Level 3，正常“备份与恢复”页面：覆盖外部备份、本机恢复点 Chip 和恢复次级按钮。
2. Level 3 展开“查看详情”：检查四表摘要、层级和无工程术语。
3. 点击“恢复上一版本”的 native Modal：检查备份建议与取消／确认文案；仅为视觉验收可点击取消。
4. 可选 Level 5，展开详情的同一页面：检查 Chip、长文字、数值和按钮换行／溢出；若 Level 1 有问题也可补图。

用户反馈：**Data Safety UI：PASS / ISSUES**。代码完成后停止，不继续其他功能，不自动把截图验收标 PASS。
