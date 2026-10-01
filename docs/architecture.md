# Phase 1 架构

主 Agent 统一设计模型、规则、Storage、Repository、服务、测试和最小页；3 个子 Agent 仅做只读分析并提供源码依据，没有并行修改公共文件。

```text
stock_wechat/
├── miniprogram/
│   ├── app.ts / app.json / app.wxss / sitemap.json
│   ├── pages/verify/              最小验证页面
│   ├── models/                   四表模型、状态及运行时校验
│   ├── domain/                   纯计算、交易操作、查询、页面回归
│   ├── services/                 AssetService，注入本机时钟
│   ├── repositories/             clone → operation → validate → commit
│   ├── storage/                  wx/内存适配器、快照、版本分派
│   └── utils/                    日期、显示精度、Flutter CSV
├── tests/
│   ├── run.cjs                   命令行回归
│   └── fixtures/                 提取的 Dart、Dart/SQL 预期、合成 CSV
├── tools/                        独立 Dart / SQLite 对照工具
├── docs/
├── project.config.json
├── tsconfig.json / tsconfig.test.json
└── package.json / package-lock.json
```

UI → AssetService → domain / AssetRepository → SnapshotStorage → StorageAdapter。纯 domain 操作只修改传入的内存草稿；Repository 控制完整提交。查询函数不写入，不触发隐式重算。`openAsset` 才对应 Flutter 进入详情的重算时机。微信 API 读写只出现在 storage/adapter.ts；页面通过服务访问数据。

模型没有新建分红表、初始买入数量字段或持仓状态字段。状态、持仓数量、成本、收益都按四表派生。metadata 仅用于 Storage 修订号和 ID 生成，不是新业务字段。

生产 key 和验证页 key 分开。默认纯测试用内存适配器，不触碰微信真实数据。开发依赖只用于类型检查，业务运行无 npm 包依赖。
