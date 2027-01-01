# Round-02 微信实际截图

**PHASE 2A APPROVED BASELINE**。2026-10-01 用户明确确认 Keyboard Layout、True Device Storage Persistence、True Device CSV Import 均 PASS。Phase 2A 已关闭，状态为 PHASE 2A COMPLETE / READY FOR PHASE 2B；以下捕获过程作为历史证据保留，未补造软键盘截图，不创建 Round-03。

本轮通过 Computer Use 直接操作微信开发者工具 Stable 2.02.2608080，普通编译后归档实际渲染。工程为 `G:/Project/stock_wechat/`，模拟器为 iPhone 15 Pro Max，自适应显示比例 65%，基础库 3.17.3。

已保存：

1. `01_wechat_home.png`：首页顶部总览、两层资产卡和FAB。
2. `05_wechat_drawer.png`：展开 Drawer；本轮实际确认可滚动到底、遮罩可关闭、开发验收菜单可导航。
3. `06_wechat_add_asset.png`：添加页，未聚焦输入，显示输入卡及底部保存。
4. `05b_wechat_drawer_bottom.png`：实际滚动到底后的状态。
5. `06c_wechat_add_asset_input_focus.png`：聚焦原生 input 并输入“视觉验收（未保存）”；没有保存资产。

**缺失：`06b_wechat_add_asset_keyboard.png`。** 本机模拟器点击 input 后可以获得焦点、接收文字，但始终未出现屏幕软键盘。焦点截图不能代替键盘截图。需要用户在真机或能够弹出软键盘的实际环境中补充此图，确认输入框可见、页面滚动、保存按钮可达和安全区。

每张截图的 `*_devtools.png` 是 `sky.get_window_state` 返回的原始完整窗口捕获；对应主图仅裁剪已观察到的模拟器区域 `(1057, 90, 1338, 697)`，尺寸 281×607，未缩放、合成或改动像素。不同手机截图按内容宽度比较，不能用设备边框直接比较。

保留原Round-01：`G:/Project/stock_wechat/docs/wechat-actual/round-01/`，不覆盖或移动。不清Storage，不需要为了截图重新导入CSV或创建资产。本轮截图只作视觉比较，不代替真机导入/退出重开持久化验收。
