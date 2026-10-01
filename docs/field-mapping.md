# SQLite → TypeScript 完整映射

依据 `lib/data/database_helper.dart:72–113`。SQLite 版本 2；新 Storage schemaVersion 1，两个版本号属于不同系统，不互相等同。

四表公共字段：

| SQLite | TS | SQLite 类型/默认 | 工作模型 |
|---|---|---|---|
| id | id | INTEGER PRIMARY KEY AUTOINCREMENT | 正安全整数，每表独立序列 |
| dr | dr | INTEGER DEFAULT 0 | 0 / 1 |
| created_at | createdAt | TEXT DEFAULT '' | 原始字符串保留 |
| updated_at | updatedAt | TEXT DEFAULT '' | 原始字符串保留 |

stock_overview → StockOverview / stockOverviews：

| SQLite | TS | 类型/默认 |
|---|---|---|
| stock_name | stockName | TEXT，无默认 |
| archived | archived | INTEGER DEFAULT 0 |

buy_record → BuyRecord / buyRecords：

| SQLite | TS | 类型/默认 |
|---|---|---|
| overview_id | overviewId | INTEGER，无默认 |
| buy_date | buyDate | TEXT，无默认 |
| buy_price | buyPrice | REAL，无默认 |
| sell_price | sellPrice | REAL，无默认；计算得到的收割价 |
| residual_quantity | residualQuantity | INTEGER，无默认；当前余量 |
| next_buy_price | nextBuyPrice | REAL，无默认；计算得到的播种价 |

parameter_record → ParameterRecord / parameterRecords：

| SQLite | TS | 类型/默认 |
|---|---|---|
| overview_id | overviewId | INTEGER，无默认 |
| annual_percentage_rate | annualPercentageRate | REAL DEFAULT 0.15 |
| drop_step | dropStep | REAL DEFAULT 0.97；是比例，不是输入的跌幅百分比 |

sell_record → SellRecord / sellRecords：

| SQLite | TS | 类型/默认 |
|---|---|---|
| overview_id | overviewId | INTEGER，无默认 |
| buy_record_id | buyRecordId | INTEGER，无默认 |
| sell_date | sellDate | TEXT，无默认 |
| buy_price | buyPrice | REAL，无默认；卖出时的成本快照 |
| sell_price | sellPrice | REAL，无默认；实际卖价 |
| sell_quantity | sellQuantity | INTEGER，无默认 |

## 关系与状态

买入/参数/卖出 overviewId 引用资产 id；卖出 buyRecordId 引用买入 id，且资产必须一致。源码无外键或参数唯一约束；新状态校验关系，但保留多条参数记录。读首条有效参数，修改参数会更新该资产所有参数行（包括 dr=1）。

`dr` 不等同物理删除：全部卖出、手动删除买入都会将买入行 dr=1；撤回可能恢复 dr=0。资产删除仅将资产、买入、参数 dr=1，卖出行保留。`archived` 沿用 0/1 并保留导入和存储；原源码无归档 UI，本阶段不新加业务入口。

原表无 NOT NULL 约束，但原界面写入的是可用数值/文本。工作模型使用明确非空类型：遇空数值、NULL、不安全整数、孤立引用，导入明确报错，不猜测、不填 0、不覆盖旧状态。文本空字符串按字段保留，空日期拒绝。原 SQLite 可接受的损坏/不完整行无法直接进入工作模型；见兼容性风险。

原源码没有买入原始数量或独立买入成本字段：原始数量不会自行补造；当前持仓成本为 buyPrice × residualQuantity。createdAt/updatedAt 是原字段；CSV 导入保留原文本，本地新操作生成无时区后缀的本机 ISO 毫秒文本。Dart 可产生微秒精度，导入保留，JS 新时钟只有毫秒精度。

## 升级与索引

Flutter v1→v2 只添加资产 archived 与四表 created_at/updated_at，默认 0/空串；每次 onOpen 也检查补列。旧 CSV 缺这些列时补相同默认值。新 Storage 通过 migrations.ts 按版本分派；当前唯一正式版本 V1，未知版本失败关闭，未来定义 V2 时在该入口添加变换，不伪造尚不存在的 V2。

Flutter 有按 dr、archived、overview_id/dr、buy_record_id/dr 的索引。内存查询数组过滤，不建立伪 SQLite 索引；数据量较大时需重新评估性能和容量。
