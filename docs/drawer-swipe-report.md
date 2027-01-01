# Drawer Swipe-to-Close UX Fix

> 2026-10-04 真机否决与新优先级：Drawer Menu、Background Scroll Isolation、Drawer Swipe 均为 **TRUE DEVICE FAIL**。下文是旧实现/模型测试历史，不是当前真机通过结论。现在已断开 WXML 中全部 WXS 接线，普通菜单直达 TS；Swipe 暂停，等待 Menu、Scroll 真机两关通过才恢复调查。最新闭环见 [drawer-interaction-fix-report.md](drawer-interaction-fix-report.md)。当前状态：**DRAWER INTERACTION FIX CODE COMPLETE / WAITING FOR TRUE DEVICE RE-REVIEW**。

历史模型阶段（已被用户真机 FAIL 否决）：2026-10-04 · CODE COMPLETE · 当时待验收。

本轮仅修改已打开 Drawer 的交互。未进入 Phase 2D，未开发 CSV Export / Cloud / Server；未使用 Computer Use。真机 Drawer Swipe 尚未判定 PASS。

## 实现

- `miniprogram/components/flutter-drawer/index.wxml`：只在 Drawer view 绑定触摸事件与 WXS 配置回调；菜单 tap 经 WXS 过滤拖动尾随点击，再回到原 action。Mask 仍使用原 close / preventScroll；原 native scroll-view、四个菜单及开发区结构保留。
- `miniprogram/components/flutter-drawer/swipe.wxs`：新本地 WXS 文件。拖动在视图层执行，仅更新两个 view 的 transform / opacity / transition，touchmove 不调用 setData 或 callMethod。最终 close / 有效菜单 tap 才跨到组件逻辑层。无额外依赖、Canvas、H5、Flutter Runtime 或新 Component。
- `miniprogram/components/flutter-drawer/index.ts`：提供 viewport × .845 宽度、生命周期配置版本与最终事件接线。关闭 / 菜单白名单 / 开发区检查保持原实现；重复请求、旧版本回调和 detached 回调被阻止。open 改变、resize、hide 重置手势；无逐帧逻辑层数据更新。

Drawer `index.wxss` / `index.json` 未修改。Home 和所有其他生产文件未修改。Hamburger 仍负责打开，没有边缘右滑打开、右滑关闭或全局手势。

视图层响应方式参考 [Tencent WXS interaction documentation](https://www.tencentcloud.com/document/product/1219/61744) 的 getState / selectComponent / setStyle / callMethod、属性 change 回调和返回 false 的事件消费机制；以 [Tencent TDesign native swipe-cell WXS](https://github.com/Tencent/tdesign-miniprogram/blob/develop/packages/components/swipe-cell/swipe-cell.wxs) 校对原生触摸事件用法。没有引入 TDesign 手势组件或运行库。WeChat 官方文档页面本轮访问失败，以上是可读取的第一方资料；静态检查不代替当前开发者工具实际编译。

## 手势与安全边界

1. touchstart 记录起点、时间和 pointer ID。左移至少 10px 且水平幅度大于垂直幅度 × 1.2 才锁定横拖。
2. 垂直优先 / 右向优先手势锁定方向，不消费事件，不移动 Drawer；小于意图阈值的手抖仍允许菜单 tap。只有明确横拖返回 false，消费该拖动事件。
3. translateX 限制为 [-drawerWidth,0]。Mask opacity = 1 - 左移距离 / drawerWidth，乘以原 WXSS 背景 alpha；不修改 width / left / margin，不向右越过打开位置。
4. 拖动时 transition 为 none；释放 / 回弹恢复原 Drawer `220ms cubic-bezier(.2,0,0,1)` 和 Mask `200ms ease`。
5. 距离达到 Drawer 宽度 28%，或者左移至少 32px 且最近采样左向速度达到 .65px/ms，调用原 close；否则回弹。速度取最近 100ms、至多 8 个采样，长停顿不会使用过期速度。距离比较仅加 .001px 浮点误差容忍，避免小数像素恰好达到阈值却未关闭。
6. touchcancel、多指中断、错误 pointer / 坐标始终结束拖动并回弹，不因取消触发关闭。关闭中不重复处理拖动，等待原 open 属性确认；重新打开使用新的版本，旧回调无效。
7. 明确拖动后过滤尾随菜单 tap；下一次独立 touchstart 恢复普通点击。原菜单 action 白名单 / 开发模式隔离仍在逻辑层复核。

## 自动化结果

| 命令 | PASS | FAIL |
|---|---:|---:|
| npm test | 120 | 0 |
| npm run test:acceptance | 18 | 0 |
| npm run test:ui | 47 | 0 |
| npm run test:csv-import | 18 | 0 |
| npm run test:phase2b | 72 | 0 |
| npm run test:phase2c | 67 | 0 |
| npm run test:ui-system | 16 | 0 |
| npm run test:ui-optimization | 62 | 0 |
| npm run test:ux-polish | 30 | 0 |
| npm run test:batch02-revision01 | 45 | 0 |
| npm run test:drawer-swipe | 32 | 0 |
| **合计** | **527** | **0** |

`npm run typecheck`：TypeScript strict PASS。原有 495 个测试保留；新增 32 个手势测试。原三个 Drawer 测试 fixture 仅补齐真实组件新增的 data / setData 初始化，没有删除断言或缩减用例。

新增测试直接执行 WXS 模块与编译后的真实 Drawer TS，用原生视图 descriptor 模型记录样式和调用：覆盖阈值关闭/回弹、快速滑动、长按后快速滑动、垂直/右向意图、手抖、菜单/遮罩、取消、多指、重复开关、生命周期/旧回调、零写入。100 次 move 检查到 0 logic bridge / 0 setData / 0 Storage read / 0 Storage write；释放仅请求原 close。结果：`docs/drawer-swipe-test-results.json`。

资源检查覆盖 6 页面 / 11 WXML、WXS 本地文件与导出 handler、组件和图标引用。`tools/check-ui-resources.py` 增加 WXS 校验；不宣称实际微信编译或真机动画已验证。真实滚动竞争、事件分发和 frame pacing 待用户设备验收。

## 修改范围审计

`docs/drawer-swipe-baseline.json` 是代码修改前快照，不覆盖。`tools/drawer-swipe-audit.cjs` 逐文件核对 Flutter 原项目 7175 个文件、335 个受保护项目文件、Frozen Core 及批准图像证据：

- Flutter Original Modified / Added：0 / 0。
- Frozen Core Modified：0；Protected Files Modified：0。
- Home / Domain / Repository / Storage / CSV / Business Rules Modified：0。
- Production Scope Violations：0；生产文件仅上述 Drawer TS / WXML / 新 WXS。
- 已批准 ui-system-consolidation-01 真机图片保持原始 hash，未覆盖。

输出：`docs/drawer-swipe-safety-audit.json`。其他变化仅 package 测试脚本、测试 fixture / 新测试、静态资源校验和本报告 / 规范 / 结果文件。AGENTS.md、docs/UI_SPEC.md、docs/component-inventory.md 记录该交互授权边界；图标系统未变。

## 用户真机验收

请先在微信开发者工具重新编译，再在真机执行；本轮不要求动画截图或长时间 Computer Use。

| 操作 | 预期 |
|---|---|
| A. Hamburger 打开，慢慢左拖一半并松手 | 跟随手指，Mask 同步变淡，松手完成关闭 |
| B. 重新打开，缓慢左拖少量并松手 | 平滑回弹至完全打开；可继续正常点击菜单 |
| C. Drawer 内上下滑动 | 保持原生滚动，不误关闭 |
| D. 重新打开，快速左滑 | 顺畅完成关闭 |

顺带确认 Mask 关闭、菜单点击、Hamburger 重新打开和快速重复开关。若当前内容能完整显示、不需要纵向滚动，C 仍应确认纵向拖动不会关 Drawer。

请反馈 **Drawer Swipe：SMOOTH / ISSUES**。如有 ISSUES，说明 A–D 中哪一步、是否出现误关闭/卡顿/无法点击及设备系统即可。当前保持 **WAITING FOR USER DRAWER SWIPE REVIEW**，不进入下一阶段。
