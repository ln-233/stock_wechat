# UX Polish 01 — User Evidence

**WAITING FOR USER MOTION REVIEW**。没有自行生成或覆盖截图，没有Computer Use或真机动效/无闪屏PASS结论。

字体截图建议：

1. 01_home_typography.png：四列总览、当前/持仓卡、长名称、数量/价格、status Chip。
2. 02_drawer_typography.png：品牌标题、菜单标题/说明；普通模式可使用启动参数userMode=1。
3. 03_add_typography.png：保留主视觉、Label/input/底部Save。
4. 04_detail_typography.png：长标题、参数值、查看卖出记录、持仓header与记录；如方便再补一个业务输入表单。
5. 05_history_typography.png：摘要、日期、价格/数量/盈亏、原生三点菜单入口。
6. 06_cleared_typography.png：Info Banner、名称、四统计、查看记录。

可用最新截图同时完成Batch01尚缺八图，字体组不必重复上传同一页面；需补Batch01未要求的Sell History。开发Verify为可选额外参考。

Drawer人工观察：真机开/关3次，点击mask和选择菜单，尝试快速关闭/重新打开，确认滚动正常、关闭后Home可点击。回复 **SMOOTH / ISSUES**；有问题再提供短录屏，指出设备/系统/微信版本及复现步骤。

Loading人工观察：连续 **Home → Detail → History → 返回 → Home → Add**，并观察Home下拉/onShow。回复 **FLASH：YES / NO**；如YES提供该路径短录屏，注明闪的是Loading、空态还是旧数据。代码测试不能替代肉眼/录屏判断。

不强迫加载等待、不清用户数据、不生成测试金融数据做视觉替代。业务写入应仍只来自用户明确执行的正常操作，导航价格重算规则保持原实现。
