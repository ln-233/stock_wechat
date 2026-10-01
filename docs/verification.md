# 实际验证与限制

本次完成：TypeScript strict/noImplicitAny 检查；120 项命令行回归全部通过（失败0、未执行0）；编译产物实际运行；App/Page/wx 生命周期用 API 模拟器验证；CSV 合成备份解析；Storage 内存适配器保存/重启/失败/恢复。

## Flutter ↔ TypeScript 方法

工具从当前原源码提取：calculatePrices、买入/卖出/分红/参数/撤回业务块，以及 addStock/addRecordById/addSellRecord/updateBuyRecord/updateParameter/撤回等 DatabaseHelper 方法。只注入固定本机时间与简化 SQL 执行器，原源文件不修改。Dart 3.2.5 执行生成 fixtures/flutter-extracted.dart；生成14个状态节点、7个天数边界、6个三位格式化结果。逐字段核对四表业务值、ID、关系、dr、日期及固定时钟时间戳；业务浮点数使用严格相等，未通过人为舍入抹平差异。

Python SQLite 另行执行从原文件提取的实际建表 SQL、首页聚合 SQL、清仓 SQL。每个 Dart 状态都核对 TS 数量、成本、均价、收割/播种、收益、最近日期、排序与清仓列表。fixture 包含参考文件 SHA-256，测试核对当前源码哈希，防止过时对照静默通过。

固定流程：新增2资产 → 首笔买入 → 第二笔买入 → 部分卖出 → 分红 → 参数修改 → 一笔全部卖出 → 全部清仓 → 清仓后撤回较早部分卖出 → 撤回完整卖出 → 撤回全部 → 改名 → 删除买入 → 新卖出并删除资产。

重要限制：没有启动真实 Flutter App 或 sqflite 平台插件。Dart 的业务/数据库方法在简化 SQL adapter 上执行，实际聚合用桌面 SQLite，故不能把这些测试写成真实双端 UI 端到端验证。

## 原工程安全

文件清单包含所有隐藏文件、build 与 .git，共7173个文件，路径+SHA256的聚合哈希前后一致；Git porcelain 状态前后一致。已有未提交修改与未跟踪文件保留。未执行任何格式化、Flutter依赖变更、Git写操作或原项目文件写入。详见 reference-safety.json。

## 尚未验证的手工验收项（4项）

1. 微信开发者工具实际导入并识别：未验证。本工程配置使用官方示例同类 miniprogramRoot/compileType/useCompilerPlugins，静态资源检查已通过；没有可调用的开发者工具会话。
2. 微信模拟器最小页真实启动：未验证。已通过 TS 编译及 App/Page/wx API 模拟，不等同模拟器。
3. 真机微信 Storage 关闭重开/配额/失败提示：未验证。内存模拟通过，未连接真机。
4. 用户实际 Flutter CSV 恢复：未验证。没有真实备份样本；合成CSV和字段映射已通过。

验证步骤在 README。上述项是手工检查，不计入120项已执行自动测试。因此 Phase 1 代码完成，但全项验收未完成，不自动进入 Phase 2。

官方项目结构参考：https://github.com/wechat-miniprogram/miniprogram-demo/blob/master/project.config.json 。没有复制其云功能配置。
