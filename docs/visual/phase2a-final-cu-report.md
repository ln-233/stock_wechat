# Phase 2A Final Computer Use Visual Validation

最终状态：**PHASE 2A COMPLETE — READY FOR PHASE 2B**。

2026-10-01 用户明确确认软键盘、真正关闭再重开 Storage、修复后的真实 Flutter CSV 真机导入均 PASS，无异常。Round-02 为 PHASE 2A APPROVED BASELINE。最终状态见 `G:/Project/stock_wechat/docs/phase2a-final-true-device-acceptance.md`。下文保留原 Computer Use 的实际观察边界；当时的待人工验收事项现已关闭。

首页、Drawer 和添加资产页的实际微信渲染已通过 Computer Use 查看，未发现明显布局错误。软键盘始终未在本机模拟器显示，因此键盘遮挡和滚动后的保存可达性未完成验收；不能建议关闭 Phase 2A。没有进入 Phase 2B。

Computer Use：USED。微信实际普通编译：PASS。Console：CLEAN（应用运行错误 0；存在平台提示，详见下文）。

窗口工程名 stock-wechat-phase1，已通过工程详情实际确认本地目录 `G:/Project/stock_wechat/`。开发者工具 Stable 2.02.2608080；基础库 3.17.3；iPhone 15 Pro Max；自适应显示比例 65%。基准为 `G:/Project/stock_wechat/docs/visual/flutter-baseline/` 的 01、05、06 Flutter 原始图片。

| 实际查看 | 结果 |
|---|---|
| 首页 | YES |
| Drawer | YES |
| 添加资产 | YES |
| 键盘状态 | NO：聚焦与文字输入已验证，屏幕软键盘未显示 |

| 项目 | 状态 | 说明 |
|---|---|---|
| 顶部导航 | ACCEPTABLE PLATFORM DIFFERENCE | hamburger、居中标题、刷新和返回箭头可见；微信胶囊保留并避让 |
| 页面背景 | MATCH | 浅灰蓝背景、白色卡片层次正常 |
| 总览卡 | MATCH | 蓝紫渐变、宽高、圆角、四个图标和装饰正常 |
| 四列统计 | MATCH | 2 / 2 / 0 / 0，图标、label、数字同高，分隔线可见 |
| 资产外卡 | MATCH | 中证红利ETF、自由现金流均显示，header 留白、菜单和间距正常 |
| 数据子卡 | MATCH | 浅色嵌套面板、三列数据和两列价格布局正常 |
| 状态 Chip | MATCH | 浅绿胶囊、持仓中文字与菜单分离 |
| 红绿价格 | MATCH | 第一资产 1.557 红 / 1.526 绿，第二资产 1.301 红 / 1.269 绿 |
| FAB | MATCH | 蓝紫、+、添加资产、右边距正常；已显示数据字段未被遮挡 |
| Drawer | ACCEPTABLE PLATFORM DIFFERENCE | 宽度、浅蓝紫背景、遮罩、渐变、两个装饰和菜单层次符合基准；微信胶囊常驻，开发验收区可滚动 |
| 添加资产页 | MATCH | 返回、标题、圆形趋势图、文字、label、搜索、原生 input 和蓝色保存按钮正常 |
| 键盘状态 | NEEDS MANUAL REVIEW | 本机没有软键盘，不能确认键盘遮挡和键盘开启后的滚动布局 |
| Safe Area | NEEDS MANUAL REVIEW | 未开启软键盘时 FAB、保存按钮和 Home Indicator 间距正常；键盘开启状态待补验 |

实际操作：Drawer 能滚动到最后一个开发验收菜单；遮罩能关闭；CSV 导入 / 开发验收菜单能打开验证页并返回。展开与关闭未观察到明显布局跳动，此结果是人工观察，不是性能测量。添加页能获得焦点并显示输入文字；未保存，返回首页仍为原有 2 个资产。在没有软键盘的状态下执行滚动未出现布局跳动，但这不证明键盘开启后的行为。

首页没有重复“我的资产”正文，没有总持仓数量 / 成本 / 收益行，没有“查看 >”，没有整宽绿色添加按钮。正式 CSV 导入入口和之前的存储命名空间修复保持不变。

本次代码修改仅 5 个文件：

- `G:/Project/stock_wechat/miniprogram/components/asset-card/index.wxml` 与 `index.wxss`：给菜单图标增加 class，替换组件内标签选择器。
- `G:/Project/stock_wechat/miniprogram/components/flutter-drawer/index.wxml` 与 `index.wxss`：图标、欢迎文字、菜单文字改用 class；去掉 `button.menu-card` 标签限定。保持原有样式数值和动作接线。
- `G:/Project/stock_wechat/miniprogram/pages/verify/index.wxml`：CSV 报告文字的 `selectable` 改用平台提示的 `user-select`，保持可选择文本。

组件选择器警告已在普通编译后消失。Console 观察到的其余提示来自灰度基础库、开发者工具脚本 preload、自动热重载，以及 `WAWorker.js` 的 `reportRealtimeAction:fail not support`。界面调试器显示 Errors: 0；未观察到项目运行异常。CLEAN 的含义为应用错误清洁，并非零条平台警告。原始读取记录：`G:/Project/stock_wechat/docs/visual/phase2a-final-cu-console.txt`。

最终回归：

| 命令 | 结果 |
|---|---|
| npm run typecheck | TypeScript strict PASS |
| npm test | 120 / 120 PASS，0 FAIL |
| npm run test:acceptance | 18 / 18 PASS |
| npm run test:ui | 47 / 47 PASS（41 + 6） |
| npm run test:csv-import | 18 / 18 PASS |

五份完整日志在 `G:/Project/stock_wechat/docs/visual/phase2a-final-cu-*.log`。WXML / 路由 / 本地资源静态检查通过（4 页、7 个 WXML）。静态检查不能代替本轮实际微信观察。

Flutter 原项目修改：0。冻结核心修改：0。完整只读文件哈希比较覆盖 7175 个 Flutter 文件，含 Git；Git status 未变。14 个冻结文件和 23 个受保护层文件均未修改。结果见 `G:/Project/stock_wechat/docs/phase2a-final-cu-safety-audit.json`。

Round-02 目录：`G:/Project/stock_wechat/docs/visual/wechat-actual/round-02/`。

| 截图 | 状态 |
|---|---|
| 01_wechat_home.png | SAVED |
| 05_wechat_drawer.png | SAVED |
| 06_wechat_add_asset.png | SAVED |
| 06b_wechat_add_asset_keyboard.png | NEED USER SCREENSHOT |

完整窗口原始捕获随 `*_devtools.png` 保存；主图仅裁剪模拟器区域，未缩放或合成。额外保存 Drawer 底部和 input 焦点图；后者明确不能代替软键盘截图。原 Round-01 和六张 Flutter baseline 未改动。

Storage 真机真正关闭重开：**PENDING TRUE DEVICE RETEST**。真机 CSV 修复最终复测：**PENDING TRUE DEVICE RETEST**。模拟器停止 / 重新编译后的 2 个资产显示不作为真机验收证据。

仍需人工执行：

1. 在实际能弹出软键盘的设备中打开添加资产页，聚焦名称 input，检查可见性、滚动和保存按钮可达性，补充 `06b_wechat_add_asset_keyboard.png`。
2. 真正关闭微信中的小程序后重新打开，对照已有资产与记录。
3. 使用真实 Flutter CSV 完成修复后的真机导入最终复测，对照导入报告与首页资产。

本轮验收停留在 Phase 2A-R；待键盘项补齐且用户最终确认后，再决定是否关闭 Phase 2A。
