# Home Overview Filter — Selected Indicator Motion

日期：2026-10-04。

**HOME FILTER MOTION CODE COMPLETE**

**WAITING FOR USER TRUE DEVICE MOTION REVIEW**

## Delivered

Home 的总览原来由四个按钮的 selected class 分别显示背景，切换时旧格消失、新格出现。现在只有一个共享 selection-indicator，在原四列容器内移动；四个 native button 的 tap、aria-pressed、label、value、图标、触摸范围和 selected class 保留。

已批准的白色背景 rgba(255,255,255,.28)、2rpx 白色 inset 描边 rgba(255,255,255,.65)、24rpx 圆角不变。Indicator 是 pointer-events:none / aria-hidden 的纯装饰，z-index0；按钮和分隔线在其上方。原渐变、分隔线宽度、四列尺寸、字号、字体偏好和其他 Home 布局不改。

只有 transform transition：**180ms cubic-bezier(.2,.8,.2,1)**。CURRENT/HOLDING/WATCHING/CLEARED 对应视觉 index0/1/2/3，直接使用现有 filter class，不创建第二份 activeIndex 状态。Indicator 宽度 calc(25% - .75rpx)，扣除三条1rpx分隔线；目标位移分别0、单列宽+1rpx、两列宽+2rpx、三列宽+3rpx，全部通过 translate3d 实现。

首次 CURRENT 的基础和目标 transform 都为0，没有入场动作；同一 indicator 保持 mounted，onShow/reload 不改变 filter 时不会重新启动位置过渡。快速点击直接更新最新 CSS 目标，从正在过渡的位置转向新目标，不排队、不等待动画、不锁操作。无文字微动效、scale、spring、keyframes、Animation API、WXS、第三方库或每帧 setData。left/width 仅静态几何，均不动画。

Home TypeScript **完全未修改**：筛选立即更新并调用原 reload，原 VM/查询、Empty state、CURRENT/HOLDING/WATCHING/CLEARED 语义、清仓卡及重新开仓保持。Drawer Swipe 继续 SUSPENDED，不涉及 Phase2D Export/Data Safety。

## Files

生产文件仅2个：

- `miniprogram/pages/home/index.wxml`：容器中新增一个装饰 view。
- `miniprogram/pages/home/index.wxss`：将选中背景迁入共享 indicator，增加位置/transition 和层级规则。

测试与运行配置：

- `tests/home-filter-motion.cjs`：21项静态/页面模型检查。
- `tests/overview-motion-compat.cjs`：仅移除精确授权的 indicator 行/样式，恢复历史 Home 字节保护；不豁免其他源码变化。
- `tests/batch02-revision01.cjs`、`tests/drawer-revision02-compat.cjs`、`tests/drawer-revision02.cjs`：保留既有断言及历史基线，通过上述窄范围归一化兼容本次视觉修改。
- `tests/ui-optimization.cjs`：选中颜色/描边断言检查当前真实共享 indicator。
- `tests/ui-system.cjs`：仅批准本次精确文件/selector/property/transform 值，不放宽普通图标偏移检查。
- `package.json`：仅新增 `test:filter-motion`，无依赖变化。

文档与证据：`AGENTS.md`、`docs/UI_SPEC.md`、本报告、`docs/home-filter-motion-baseline.json`、`docs/home-filter-motion-test-results.json`。历史 baseline、批准真机截图、Phase2D 阻断报告均未覆盖。

## Verification

| 检查 | PASS | FAIL |
|---|---:|---:|
| 原有全部自动化 scripts | 672 | 0 |
| test:filter-motion | 21 | 0 |
| **合计** | **693** | **0** |

`npm run typecheck`：**PASS（TypeScript strict）**。

本轮已运行 test、test:acceptance、test:ui、test:csv-import、test:phase2b、test:phase2c、test:ui-system、test:ui-optimization、test:ux-polish、test:batch02-revision01、test:drawer-swipe、test:font-settings、test:drawer-interaction、test:drawer-revision02 和新增 test:filter-motion。dormant Swipe 模型结果不代表启用真实 Swipe。

21项新检查覆盖四个按钮/aria、单一装饰层、pointer-events/层级、四个 index、transform 参数、无 scale/bounce/layout animation、首次无入场、快速切换最新状态、即时过滤/零写入、onShow/reload/pull-down 不重播、320至768px几何对齐、批准视觉不变、精确归一化、保护文件、package 范围及 WXML/resource 静态检查。

保护清单205个生产/批准证据文件逐项 hash 相同；Frozen manifest14个文件 hash 相同。Business / Filter Logic / Domain / Repository / Storage / CSV / Home TS / Drawer / Flutter Original：**0 modified**。所有旧测试保留、未删除断言或覆盖历史 baseline；旧测试输出报告最终保持原结果。

WXML/resource 检查属于静态结构、事件、路由、组件和资源检查，不是开发者工具渲染或真机动画验证。Computer Use：**NONE**。Filter Motion 真机状态：**PENDING**，不自行标 SMOOTH/PASS。

## User acceptance

真机打开 Home，依次点击：CURRENT → HOLDING → WATCHING → CLEARED → CURRENT；再快速点击 CURRENT → CLEARED → HOLDING。

观察连续移动是否自然、速度是否合适、有无跳动或遮字、快速切换是否落在最新筛选；新建 Home 应直接位于 CURRENT，原 filter 下 onShow/下拉刷新不应重播。

请反馈：**Filter Motion：SMOOTH / ISSUES**。无需 Computer Use 或固定截图清单；动画问题以用户真机观察为准。代码完成后停止，不继续 Phase2D 的其他功能。
