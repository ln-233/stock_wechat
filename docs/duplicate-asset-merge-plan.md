# Existing Duplicate Asset Merge — READ ONLY PLAN

2026-10-04。**PLAN ONLY / NOT IMPLEMENTED**。本轮没有 Merge command、启动去重、CSV 去重或 Home 按名称虚拟合并。不得根据此文执行写入；未来需用户另行批准范围。

## 只读识别结果与边界

已检查 models/state.ts、domain/operations.ts、domain/queries.ts、asset-repository.ts、asset-service.ts、ui-asset-service.ts、CSV fieldMap 和 Snapshot。四表主键/关联使用 ID；stockName 不是主键，底层没有名称唯一约束。

普通 UI 名称保护对 trim 后输入作 exact match，只考虑 overview.dr=0 且 archived=0，包含已清仓。历史同名仍按 overviewId 独立显示。UI 查重选择最低 ID 作为“进入已有资产”的确定性目标，此选择不代表授权未来自动合并。

通过内存合成数据识别同名组：名称“同名”，overviewId `[1, 2]`；两条独立参数及各自 buy/sell 关联都保留。见 ui-optimization-batch-01-test-results.json 的既有重复、CSV 恢复、底层表达测试。这是测试数据，不是真实账户结果。

没有读取微信实际 Storage、用户导出备份或打印真实金融明细。真实重复组数量 **UNKNOWN / NOT SCANNED**。未来只读扫描按有效 overview 的 stockName 原值分组，组内超过一个 ID 才列入预览；原值空格、大小写、全半角、Unicode 差异不得自动归一。隐藏/归档条目排除默认候选。预览默认只显示名称和 ID，金融明细仅在用户明确打开后展示。

## 十四项未来决策

| 项 | 安全方案与未授权事项 |
|---|---|
| 1. canonical overviewId | 可建议最小有效 ID，但必须用户选择确认。保持 canonical ID，不按名称重建 overview；不跨不同名称推断同一证券。 |
| 2. buy_record 归属 | 关联 buy 行只改 overviewId，保留 id、buyDate、buyPrice、residualQuantity、dr、存储价格。包含已售完/已删除历史行，避免撤回依赖断链。不重新模拟数量、成本或分红。 |
| 3. sell_record 归属 | 所有关联 sell 行的 overviewId 移到 canonical，包括 dr=1 的已撤回记录；保留历史价格、数量、日期、id、dr，不按日期/价格合并记录。 |
| 4. buyRecordId | 完全保持原 buyRecordId，不重编号 buy ID。逐条校验 sell→buy 存在且归属相同，跨资产/缺失关系就拒绝，不猜测修补。 |
| 5. 多套 parameter | 当前冻结读取取最低 ID 的有效参数，更新涉及 overview 下全部参数行。未来必须用户明确选一套；保留历史参数 ID/值/来源，预览选择影响。选定参数如何成为唯一生效参数需独立批准，不能仅移动全部行后依赖排序，不取平均。默认不重新计算存储价格；后续正常进入/交易遵循冻结公式。 |
| 6. 源 overview soft delete | 源 ID/行保留、dr=1，仅在子记录完成迁移后提交。**不能直接调用现有 deleteAsset**：会把关联 buy/parameter 全部置 dr=1，破坏有效持仓。未来专用命令需单次事务，本轮未实现。 |
| 7. archived / dr | 默认候选仅 dr=0、archived=0；清仓不是 archived。不复活隐藏/归档资产或历史子行。迁移保留子行 dr，canonical 保持有效状态，源 archived 保持。越界组合需独立批准。 |
| 8. nextIds | 不新增行、不重排 ID，四表 nextIds 保持。合并后满足 validateState，不以名称去重压缩编号/复用旧 ID。 |
| 9. timestamp | createdAt 保持。只对改变归属/状态的行使用一次固定操作时刻更新 updatedAt；历史价格/交易日期不改。canonical 更新时间及审计来源需预览明确。 |
| 10. rollback / history / cleared | 合并前后有效持仓总量、成本、sell 历史收益总和须一致；History/cleared/holding 使用既有查询。清仓+持仓组合后可能变 holding，需预览。验证部分/全部卖出、原 buy.dr=1、已撤回 sell.dr=1、多次撤回、人工删 buy；撤回保持不重算冻结规则。 |
| 11. merge preview | 克隆完整快照，只生成候选、ID 归属变更表、参数选择、风险/拒绝原因，不持久化。绑定 revision 和快照内容，确认时重读；变化须重新预览，不能只用名称或数量判定一致。 |
| 12. user confirmation | 展示 canonical ID、源 IDs、受影响行数量、参数及清仓状态变化；wx.showModal 二次确认。取消0 write、busy防双击、回调消费一次，不静默批量确认。 |
| 13. transaction atomicity | 未来使用唯一 AssetRepository.transaction 克隆校验四表，一次提交完整 Snapshot/单次 revision 增量。禁止逐行 wx.setStorageSync、多个事务分表迁移；namespace/schema不变。 |
| 14. failure / rollback protection | 提交前保留完整快照并检查备份/容量；校验/写入失败不替换旧正式数据。新 Repository 完整回读行与关系，失败不重放同一 token。整库 undo 与 sell rollback 不同，需独立确认、revision/后续交易冲突策略；现有 backup 不是无限期合并日志，不能承诺无条件恢复。 |

## 实现前验收门槛

未来至少覆盖多个组、不同 canonical、持仓/关注/清仓混合、隐藏/归档、多参数冲突、历史删除行、跨关联拒绝、过期预览、取消/双击、容量失败/静默丢写、新 Repository 回读、重启及正常 sell/rollback。

未来另行批准前保持 **Existing Duplicate Merge: NOT IMPLEMENTED**。UI duplicate guard 不改变 CSV 恢复、Repository、Domain、Snapshot 或事务规则。
