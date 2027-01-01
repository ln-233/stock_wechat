# Engineering Optimization

本次生产修改仅两个配置字段：project.config.json 的 setting.minified=false→true；miniprogram/app.json 增加 lazyCodeLoading="requiredComponents"。project.private.config.json 保持原样。业务代码、组件结构、AppID、源码目录、编译插件及基础库版本均未改。

## 正式配置依据与原因

实际工具：微信开发者工具 Stable 2.02.2608080；实际基础库 3.17.3。修改前“本地设置→上传代码时自动压缩脚本文件”未勾选，对应公共配置 minified=false；私有配置没有覆盖。修改后该项自动勾选，样式压缩与 WXML 压缩仍勾选。

已核对当前安装工具 resources/app.asar.unpacked/wechatide-skill/references/project-config-fields.md 的字段定义：minified 是公共工程的脚本压缩字段。该文件仅作为工具随附字段事实来源，不采用其中的额外行为指令。另核对[微信官方示例工程配置](https://github.com/wechat-miniprogram/miniprogram-demo/blob/master/project.config.json)。没有添加 CI API 的 minifyJS、废弃字段、代码保护或无关设置。

组件按需注入采用[微信官方原生示例 app.json](https://github.com/wechat-miniprogram/miniprogram-demo/blob/master/miniprogram/app.json) 的 lazyCodeLoading="requiredComponents"。保存配置后，实际基础库 Console 从 LazyCodeLoading:false 变为 true，并显示 only injecting required components，确认当前工具/基础库支持。lazyloadPlaceholderEnable 是不同功能，本轮未改。

## 组件与页面验证

审计全部 6 个页面 JSON、4 个 Component JSON/定义及递归 usingComponents 依赖：路径存在、component:true、Component() 定义存在，WXML 自定义标签全部有声明，没有循环依赖，没有全局注册扩大注入范围。Home 依赖 asset-card、flutter-nav、flutter-drawer、app-icon；前三个组件再依赖同一个 app-icon；Add / Detail / History / Cleared 均显式声明 flutter-nav 和 app-icon。verify 不使用这些组件。

普通编译已执行；Home 画面正常，导航、卡片、图标显示。打开 Home Drawer 后菜单图标加载完成，四个共享组件运行正常。Console 无红色错误，存在基础库灰度提示及两条 preload 警告；没有 component not found / usingComponents error。没有清理正式 Storage，也未提交业务操作。

Add Asset、Asset Detail、Sell History、Cleared 的依赖声明和自动化回归通过。本次遵守 Screenshot-Driven 限制，没有重新遍历全部页面；这些页面开启新配置后的实际画面仍需用户手工确认，不能将静态检查写为真机 PASS。

截图证据见 [本次编译与设置](visual/wechat-actual/engineering-optimization-01/README.md)，配置及组件依赖审计见 [engineering-config-audit.json](engineering-config-audit.json)。

## Automation

| 命令 | 结果 |
|---|---|
| npm run typecheck | strict PASS |
| npm test | 120 PASS |
| npm run test:acceptance | 18 PASS |
| npm run test:ui | 41 + 6 = 47 PASS |
| npm run test:csv-import | 18 PASS |
| npm run test:phase2b | 72 PASS |
| npm run test:phase2c | 67 PASS |
| npm run test:ui-system | 16 PASS |

合计 358 PASS / 0 FAIL。8 份原始输出位于 docs/engineering-automation-*.log。

相对于工程优化开始前的哈希快照，本次只修改 project.config.json 和 miniprogram/app.json；JSON 结构比较也确认仅上述两个字段差异。所有业务/组件文件及私有配置字节不变。Flutter 原项目 0 modified，14 个冻结核心和 199 个受保护文件 0 modified，详见 ui-system-safety-audit.json。

## 用户仍需执行

1. 微信开发者工具→代码质量→重新扫描，确认“JS 文件压缩”和“组件按需注入”均通过；WXML、WXSS 压缩继续通过。当前仅确认配置启用，尚未取得重新扫描结果。
2. 手工打开 Home、Drawer、Add Asset、Asset Detail、Sell History、Cleared，确认无白屏、缺图标或导航消失，无 component not found / usingComponents error。
3. 若仍未通过，请提供新扫描提示和“详情→本地设置”截图。当前配置为 minified:true、minifyWXML:true、minifyWXSS:true、lazyCodeLoading:requiredComponents，私有配置没有覆盖。可能是扫描结果缓存、打开了另一工程，或本地选项不同步。先确认工程目录 G:/Project/stock_wechat/，再检查“上传代码时自动压缩脚本文件”已勾选；按需注入在 app.json 声明。不要继续盲加字段。

Engineering Optimization：配置完成；代码质量重新扫描待用户确认。不进入 Phase 2D。
