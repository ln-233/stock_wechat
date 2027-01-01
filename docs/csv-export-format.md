# Phase 2D-A CSV Export Format — Implemented Read-Only Contract

## 2026-10-04 Direct User TAP 修复（当前发送基线）

用户真机确认旧分享调用因发送前 await 文件回读丢失 TAP gesture，报 can only be invoked by user TAP gesture。生成阶段原本已独立，问题发生在发送按钮 → exporter.share 的异步读文件。现删除旧 service.share 和文件适配器 Promise 分享包装；原生按钮 bindtap 的 shareFile 方法同步直接调用 wx.shareFileMessage，之前只做内存 busy / artifact reservation，不读文件 / Storage / Repository，不重新校验，不 await / then / timer / nextTick。

生成成功为 FILE_GENERATED，显示文件名、对应生成摘要及“发送 CSV 文件”。发送中 SHARING；success → EXTERNAL_BACKUP_READY，可再次发送。取消结果记录 SHARE_CANCELLED，稳定状态回到 FILE_GENERATED，无红色错误；真实失败 SHARE_FAILED，显示“文件已生成，但发送失败”，保留原文件 / 摘要并可重新发送，无需重新生成。文件校验只属于 Stage 1；最终原生发送失败由原生回调处理。目录内存 reservation 防止发送期间其他实例清理文件，回调释放且幂等，页面卸载后晚到回调不更新页面。

原 serializer / 33字段 / generation write-read-parse-compare / 三份保留 / Formal Import / Snapshot / Repository / Drawer / Font Preference 均不改。新增 16 项 TAP / 状态 / 零写入回归，Phase2D-A 91 PASS；既有 693 项全部保留，总计 784 PASS / 0 FAIL，strict PASS。真机 Native File Outlet / Share Cancel / External File Accessible 待用户复验；此前真实文件发送未通过，不能据自动化宣称已 PASS。Phase 2D-B 仍 BLOCKED BY TRANSACTION SAFETY CONTRACT。Computer Use NONE。


日期：2026-10-04。Serializer / file readback / existing-parser round trip 已实现并自动化验证，用户真实 CSV 与文件出口验收待完成。原源码审计 / 格式契约全文保留在下方；其中“尚未执行 / 未接入”仅描述旧审计时点。

当前字段契约仍为下方固定四表 33 列。serializer 复用冻结 fieldMap，不改 parser / CSV Core。stock_overview → buy_record → parameter_record → sell_record，副本数字 ID ASC；原 dr / archived、所有隐藏 / 历史 / 同名不同 ID、原时间字符串和有限数值均包含，不重算、不格式化为 UI 数字、不去重，无 Snapshot / UI metadata。

Encoding：UTF-8，无 BOM。Table marker LF，表内 header / records CRLF，section 最后 LF，与已核对的 Flutter writer 结构一致。逗号 / 引号 / CR / LF 使用 CSV 双引号包围，内部引号加倍；额外为前后空白字符串加引号，保护现有 parser 的段外 trim 不改变原值。字段内容不删换行、不 trim，数值采用原 JS number 的 round-trip-safe 字符串。

文件生成到 USER_DATA_PATH/stock-csv-exports/database_data_YYYYMMDD_HHmmss.csv；同秒文件名冲突递增秒避免覆盖，只清理本目录匹配命名的旧文件，保留最多 3 份。写入后先要求 UTF-8 文本完全相同，再用现有 parser / validateState 校验，按全部 33 列 / 全部行 / ID / flags / relationships 规范化比较；quantity 相同不能替代字段一致。

正常生成只显示“文件已生成并校验”。用户主动通过 [wx.shareFileMessage](https://developers.weixin.qq.com/miniprogram/dev/api/share/wx.shareFileMessage.html) 转发，原生 success 后才显示“外部备份已就绪”；cancel 中性，不把本机文件路径当外部备份。官方最低基础库 2.16.1，项目 3.17.3，运行时继续 capability check；实际 CSV 聊天文件可访问性仍待用户真机验收。

test:phase2d-a 共 91 PASS，覆盖全部原始字段、中文 / comma / quote / CRLF / whitespace / 精度 / hidden / archived / cleared / reopened / duplicate / soft deletion、文件失败 / readback corruption / outlet cancel及错误、文件保留 / 竞争、只读 previews。隔离测试使用原 Formal Import 完成明确确认后的重新导入，业务规范化相等；只读新功能均不提交。

旧 Flutter readAsLines importer 对引号内多行字段的读取边界仍保留，未修改 Flutter，也未宣称多行 CSV 回导旧 Flutter App 完全无损。当前证明的是 State → WeChat Export → 既有 WeChat Parser / Formal Import 的业务往返。

---
## 原始源码 / 格式审计历史（以下全文保留）

# CSV Export Format — Phase 2D Contract

日期：2026-10-04。状态：**SOURCE AUDITED / IMPLEMENTATION NOT STARTED**。Phase 2D 因数据安全门停止，本文件是待实现的格式契约，不表示已有导出功能或 round-trip PASS。

## 源码依据与兼容边界

只读核对 Flutter `lib/main.dart`、`lib/data/database_helper.dart:639` 起的 export 和 `:678` 起的 import、pubspec.lock 以及本机 csv 5.1.1 源码。微信映射依据 `miniprogram/utils/flutter-csv.ts` 的现有 fieldMap。

Flutter export 在四表 section 内写表头和全部行，使用 ListToCsvConverter 默认 CRLF，表标记及 section 末尾另写 LF，无显式 BOM。SQLite 查询没有排序保证。

Flutter importer 使用 `readAsLines()` 后逐文本行解析 CSV。即使 writer 正确为含换行的字段加引号，旧 Flutter importer 也不能可靠恢复多行字段。微信现有 parser 支持引号内 CR/LF。必须记录这个旧 Flutter 读取边界，不删换行、不改字段、不宣称旧 Flutter 的多行往返已验证，也不修改原项目。若验收要求多行字段重新导入旧 Flutter App 也完全无损，此要求仍需单独解决。

## Table order / 33 snake_case columns

待实现固定顺序如下，每表行按数字 id ASC；空表仍写 marker 和完整 header：

| 顺序 | 表 | 列数 | 完整列顺序 |
|---|---|---:|---|
| 1 | stock_overview | 6 | id, stock_name, dr, archived, created_at, updated_at |
| 2 | buy_record | 10 | id, overview_id, buy_date, buy_price, sell_price, residual_quantity, next_buy_price, dr, created_at, updated_at |
| 3 | parameter_record | 7 | id, overview_id, annual_percentage_rate, drop_step, dr, created_at, updated_at |
| 4 | sell_record | 10 | id, overview_id, buy_record_id, sell_date, buy_price, sell_price, sell_quantity, dr, created_at, updated_at |

**DETERMINISTIC WECHAT EXPORT**：这是微信导出的稳定排序契约，不是 Flutter 原导出的排序保证。不得改变 AppState 数组或业务计算顺序来实现排序；serializer 使用副本。

## Encoding / Quotes / Newline / Filename

- Encoding：UTF-8，不添加 BOM。
- Marker：`Table: stock_overview` 等四表名称，末尾 LF。
- Section 内 header/record：CRLF 分隔；最后一个 record 后追加 LF，与 Flutter writer 的结构一致；不额外增加空白 section。
- Fields：逗号分隔；含逗号、双引号、CR 或 LF 的字段用双引号包围；内部双引号写作两个双引号。引号内 CR/LF、中文、空字符串及空白文本原样保留。
- 数值使用原数值的 round-trip-safe 表达，不调用 toFixed，不使用 UI display value，不重算价格/成本/收益。有限数字及 safe-integer ID 先经现有 state validation。合法最大 ID 必须给 nextIds 留出安全整数空间。
- Filename：`database_data_YYYYMMDD_HHmmss.csv`，不使用资产名拼路径。不同导出避免覆盖未交付文件；仅在应用导出目录中操作。

## Included / Metadata exclusions

四表全部业务记录都包含：dr=1、archived=1、历史卖出、清仓与重新开仓记录、相同名字但不同 ID 的资产、所有 relationship IDs、原始时间字符串。不得从 visible/holding view model 导出。

不写 schemaVersion、metadata.revision、metadata.nextIds、Snapshot envelope/checksum、UI 字体偏好、Home filter、开发标记或临时导入/导出状态。Snapshot metadata 在新的正式提交中按现有规则产生，CSV 不伪装为 Snapshot envelope。

## Round-trip contract（尚未执行）

读取正式 source → 独立 serializer → 写文件 → UTF-8 回读 → 现有 importFlutterCsv/validateState → 全四表全部 33 字段、原 ID、flags、原值及关系逐项比较。数量相等不能替代字段一致性。

再通过现有 FormalCsvImportService 将生成 CSV 导入隔离的空正式 namespace 测试环境，执行已有强回读；四表业务内容与 source 相等。revision/nextIds 等排除项遵守现有正式 import 规则，不要求 metadata 字节相同。不得另建 import commit pipeline、合并同名资产或修改 CSV Core。

实际设备执行导出、用户文件出口和重新导入之前，FILE GENERATED、EXTERNAL BACKUP READY、Exported CSV Reimport 均不得写 PASS。

## Official user file outlet（API 已核对，未接入）

[微信官方 wx.shareFileMessage](https://developers.weixin.qq.com/miniprogram/dev/api/share/wx.shareFileMessage.html) 提供本地/临时文件转发到聊天，基础库 2.16.1 起支持；项目 private config 为 3.17.3，typings 4.1.0 存在该 API。接入时还需检查真实运行时支持情况，不用私有 API、Cloud 或 Server。

完成文件写入和回读验证只可显示 FILE GENERATED。用户主动进入官方文件转发流程后才有可访问外部文件的交付路径，取消属于中性行为，不能把沙盒路径或 toast 当作 EXTERNAL BACKUP READY。实际 CSV 可访问性仍待真机确认。
