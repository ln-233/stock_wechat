# Storage 与旧 CSV

## 状态和提交

schemaVersion 1，四表数组 + metadata.revision + 每表 nextIds。ID 为正安全整数，包含软删记录在内独立自增；导入从最大 ID+1 和原有序列的较大值继续，失败不消耗 ID。

主 key `stock.wechat.v1` 保存完整 JSON envelope，包含 format、payload 和 FNV-1a 校验和。FNV 用于意外损坏检测，不用于安全签名。Repository 每次读取当前快照 → 深拷贝 → 完成整项业务 → 校验状态 → 检查 revision → 一次 setStorageSync 写完整主快照。主 key 的提交只有一次，买入/卖出/参数等不分别写多个 key。

提交前将旧主快照写入 `.backup`。备份失败会阻止主提交；主写失败旧主快照仍保留，内存没有共享缓存。微信不承诺跨 key 数据库事务，本设计只降低部分交易成功风险；未宣称平台具有事务保障。多进程同时写没有跨进程锁，本个人测试版用单线程同步服务。

主快照损坏或主 key 丢失但备份存在时禁止自动初始化空库。显式 recoverBackup 恢复上一成功版本，可能丢失最新一笔业务，必须让用户知道。新 JSON 备份是完整 AppState，parseJsonBackup 校验后再提交；replaceState 用目标当前 revision 重新提交，不信任备份修订号。

## 容量与生命周期

本机安装的官方 miniprogram-api-typings 4.1.0 对 wx.setStorageSync 注释为单 key 1MB、全部10MB（types/wx/lib.wx.api.d.ts）；本工具设更保守的900KiB UTF-8 envelope 上限。超过阈值先报错，不改变旧快照；平台实际配额/写入错误也上抛。主/备份和独立开发 key 都会占用总配额。

参考官方 API：https://developers.weixin.qq.com/miniprogram/dev/api/storage/wx.setStorageSync.html 。本次网页正文不可访问，容量依据已安装官方类型定义；真机限制未实测。本地数据会受手工清缓存、卸载、系统清理影响，需要外部 JSON/CSV 备份；本地上一版 key 不代替设备外备份。

## CSV 兼容策略

原导出代码在 database_helper.dart:639–676。每段 `Table: <table>`，后续表头/数据；表顺序不固定，空表仍输出表头，所有 dr/archived 状态均导出。原导入逐行 readAsLines + INSERT OR REPLACE，无整包事务。现工程未拿到用户实际备份，合成样本为按源码格式生成的 fixture。

importFlutterCsv 完整解析引号、转义双引号、字段内逗号与换行、CRLF/LF、BOM，识别四表并按表头映射；不依赖列顺序。旧版缺 archived/timestamps 时补源码默认；缺参数默认列补.15/.97。未知表/列跳过并返回 warnings。

默认基于空状态形成完整恢复结果；传入 base 则按相同 ID 替换并追加，与旧 INSERT OR REPLACE 的合并结果对应，旧状态中 CSV 未列出的行保留。不是静默清空重建。传入 base 不会被修改。解析后必须校验所有表头、行列数、重复 ID、所有数字/日期、dr/archived、关系和 ID 序列，再统一提交。

空数值/NULL 无法可靠区分，明确报错；不存在的必需字段、孤立关联、重复记录、非法日历日期也拒绝。比原逐行导入严格，但失败不会半导入。多行字段解析修复了旧 readAsLines 的导入缺陷，不改变已有正常 CSV 数据值。完整微信选文件 UI 不在 Phase 1。
