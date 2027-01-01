# Phase 2D-A — wx.shareFileMessage User Gesture Fix

日期：2026-10-04。

**SHARE USER GESTURE FIX CODE COMPLETE**  
**WAITING FOR TRUE DEVICE FILE OUTLET RE-REVIEW**  
**PHASE 2D-B — BLOCKED BY TRANSACTION SAFETY CONTRACT**

## ROOT CAUSE

用户真机报 shareFileMessage:fail can only be invoked by user TAP gesture。

旧生成阶段已经没有自动分享。实际问题是“发送”按钮 → async CsvExportService.share → await files.read → Promise 文件适配器 → wx.shareFileMessage：发送前异步回读打断了直接 TAP 调用链。不是 CSV 格式或 API 不可用。

## FIX

Stage 1：原生“导出 CSV” → 原 Repository 只读 → serializer → UTF-8 write / read → 原 parser / semantic compare；全部成功才保存页面 runtime artifact（path / fileName / csv / summary）、generatedAt，展示 FILE_GENERATED / 文件已生成并校验及“发送 CSV 文件”。绝不自动调用分享。

Stage 2：native button bindtap shareFile → 同步内存 busy / known-artifact reservation → 直接 wx.shareFileMessage。handler 不是 async，API 调用前没有 await、Promise / then / timer / nextTick、文件 / Storage / Repository 读取或重复 CSV 校验。旧服务 share 与文件适配器分享包装已删除，不能再从异步文件链发起发送。

内存 reservation 仅防止共享目录在 native send 期间被其他页面生成 / 清理，不是 CSV 重校验，不写 Storage。success / fail / 同步抛错均释放且幂等；重复发送中 tap 被忽略，卸载后晚到回调不 setData。生成文件摘要单独保留，不被 onShow 的 current 摘要替代。

| 状态 / 结果 | 行为 |
|---|---|
| IDLE | 尚无校验文件，可生成 |
| GENERATING | 文件写入及全部校验中，不发送 |
| FILE_GENERATED | 文件名及对应数据摘要已准备，显示发送 CSV 文件 |
| SHARING | 已在原 tap 栈发起原生 API，等待 callback |
| EXTERNAL_BACKUP_READY | 仅 success；显示外部备份已就绪 / CSV 已成功发送，仍可再次发送 |
| SHARE_CANCELLED | lastShareOutcome 记录取消，稳定 exportState 回到 FILE_GENERATED；静默 / 无红色错误，同文件可重试 |
| SHARE_FAILED | 文件已生成，但发送失败；原 artifact / 文件 / 摘要保留，可重新发送，不重新生成 |

没有永久备份 / 云端备份成功承诺，用户仍需在微信聊天确认文件存在、可访问 / 导入。

## FILES MODIFIED

生产只修改4个：

- miniprogram/pages/data-safety/index.ts：同步发送、状态、回调及生成摘要。
- miniprogram/pages/data-safety/index.wxml：导出 / 发送 / 重新发送 / 再次发送标签，绑定生成摘要；无布局 / WXSS 改动。
- miniprogram/services/csv-export-service.ts：删异步 share；增加同步内存 reservation；generate / 校验 / 三份文件保留策略不改。
- miniprogram/ui-adapter/export-file-port.ts：只保留原 Stage1 文件能力，删 Promise 分享包装。

测试：tests/phase2da.cjs，原75 case保留，5个旧服务分享断言调整到新直接 TAP / reservation 边界，新增16个实际调用栈、状态、取消 / 重发、零写入 / 字体、重复点击 / 卸载 / 目录竞争检查；不假装原生 TAP 已真机通过。

文档：AGENTS.md、docs/UI_SPEC.md、phase2d-plan / report / csv-export-format / data-safety-model、phase2da-safety-audit.json、此报告与 phase2da-share-gesture-fix-audit.json。原四份 STOP 审计正文哈希保持；批准截图不覆盖。

## VALIDATION

npm run typecheck：PASS。全部既有16个script（含 typecheck）运行通过；业务 / 历史 UI 共693项 PASS。test:phase2d-a：91 PASS / 0 FAIL，75 +16。合计 **784 PASS / 0 FAIL**。JSON路由 / WXML / handler / usingComponents / resource 静态检查 PASS，8页面 / 13WXML；不是微信真机编译 / 渲染证明。

新发送 success / cancel / fail / throw / retry 全部 current 0 write、previous 0 write、revision 0 change、UI Preference 0 write。Serializer / 33字段契约 / FormalImport / Frozen Snapshot / Repository / schema / Drawer interaction / Font Preference / Flutter Original：0 modified。Computer Use NONE，Swipe SUSPENDED，2D-B BLOCKED。

## TRUE DEVICE RE-REVIEW

1. 点击导出 CSV：生成并校验后显示发送按钮，不能自动打开原生发送界面。
2. 点击发送 CSV 文件：立即出现微信原生文件发送界面，无 TAP gesture 错误。
3. 第一次取消：静默回到 FILE_GENERATED，无红色错误，可再次发送。
4. 第二次发送成功：外部备份已就绪 / CSV 已成功发送，可再次发送到其他聊天。
5. 进入聊天确认 CSV 真实存在且可重新访问 / 导入。

请反馈 Native File Outlet / Share Cancel / External File Accessible：PASS / FAIL。截图最少3张：生成结果（发送按钮）、原生发送界面、聊天中的CSV文件；取消 / 重试行为用文字反馈即可。当前均 WAITING FOR TRUE DEVICE RE-REVIEW，不自行声明 PASS。
