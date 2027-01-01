# Phase 2B 功能映射（实施前核对）

Flutter 七个要求文件已由三个只读分析 Agent 完整读取，主 Agent 汇总实际调用链。视觉依据 `visual/flutter-baseline/04_flutter_asset_detail.jpg`；表单暂无截图，依据 Widget 源码实现，需用户视觉验收。

| Flutter Widget / Function | 数据操作 | 已冻结 API | 微信实现 |
|---|---|---|---|
| main.dart `_openTransactionPage` 404–447 | 当前买入记录价格有变化才更新，随后读取 | operations.recalculate(onlyChanged=true) + Repository.transaction | UiDetailService.enter，仅 onLoad 一次 |
| stock_transaction_record.dart `_fetchTransactionRecords` 93–113 | 名称、active buy、首个 active parameter；默认 .15/.97 | getState + queries.buyRecords | detail ViewModel；onShow / 下拉 / 保存后只读取 |
| `_buildParameterHeader` 729–819 | 年化百分比、(1-dropStep) 百分比；交易条数是 active buy 数 | 正式四表 | 两参数卡和条数卡 |
| `_buildTransactionCard` 822–923 | dr=0，按 next_buy_price ASC；ID 平序 | queries.buyRecords | 原生 wx:for 日期块和 2×2 指标 |
| `_showAddOptions` 192–271 | 买入、登记分红、参数设置；没有卖出选项 | 无写操作 | 原生底部选择面板 |
| 买入 dialog 487–591 | 日期/买入价/正整数数量；新记录价格计算 | AssetService.addBuy | 原生 input + picker，保存后重读 |
| 卖出 dialog 300–378 / 保存 673–702 | 针对具体 buy ID；默认收割价 3 位；数量不超过剩余；完整卖出 dr=1 | AssetService.sell | 记录菜单进入；收益使用 Domain 汇总 |
| 分红 dialog 593–671 | 日期只是输入、不保存；每十份 ≥0；全部 active buy 成本减 perTen/10，重算 | AssetService.applyDividend | 日期选择 + 每十份分红价格，无新增表 |
| 参数 dialog 380–485 | 年化/下跌百分比均 >0 且 ≤100，更新后重算 active buy | AssetService.updateParameters | 两个百分比输入 |
| 买入记录菜单 856–893 / 删除 273–298 | 只有卖出、确认软删除；无编辑 | AssetService.deleteBuy | 原生 ActionSheet + Modal |
| AppBar 星标 123–129 | onPressed 空实现，无字段或 DB 操作 | 无 | 空心星标，维持无写操作 |
| 回到 Home | 重新读取正式区 | 已有 UiAssetService.home | 原有 Home.onShow |

## 生命周期与边界

普通进入详情时仅 onLoad 重算一次；onShow、下拉、保存后 reload 不重算。参数/分红/买入的重算属于既有 Domain 命令，卖出不额外重算。所有业务使用同一正式 namespace `stock.wechat.v1`，验证区隔离。

冻结的 AssetService.openAsset 会为无变化的调用也提交 revision。Application wrapper 在 clone 上调用同一个冻结 recalculate 判断是否变化；无变化不写，有变化在一个 transaction 内调用同一 recalculate。没有复制公式或修改核心。

开发验收编译条件 `Phase2B只读验收` 从 Home 携带 inspect=1 到 Detail：跳过首次重算且禁止详情提交/删除。真实资产仅查看；写操作通过独立 MemoryStorage fixture 测试。此条件不影响普通编译。

完整历史、撤销卖出、清仓页、CSV 导出属于 Phase 2C，本轮不实施。公共 token 保持批准基准；导航扩展空心星标后必须实际回归 Home、Drawer、Add Asset。
