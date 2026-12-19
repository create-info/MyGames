# 参考技能与采用情况

用户提供的四份参考资料，落地情况如下。

## 1. game-feel（操作手感）

来源：[awesome-gamedev-agent-skills / game-feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/disciplines/game-feel)

已采用：
- **trauma 平方衰减震动**：`feel.js` 的 `addTrauma()` / `shakeOffset()`，用真实时间衰减，不用每帧随机数（避免电流式抖动）
- **分级反馈**：选择成功 0.18、失败 0.34、死亡 0.85；不做 hit-stop（本作没有高频战斗，冻结会伤节奏）
- **数字弹出 / 按钮回弹 / 闪光**：`numberPop()` / `pop()` / `flash()`，用 WAAPI，结束强制回到静止值
- **可访问性**：网页有独立的「动效」与「闪光」开关，小游戏有「动效」开关；闪光只在死亡时一次，远低于 WCAG 每秒三次限制
- **可读性优化**：小游戏虚拟字号整体上调，弱化文字颜色从 `#6b7c85` 改为 `#53646d`，对比度从约 3.8:1 提升到约 5.5:1（达到 4.5:1 要求）

未采用：hit-stop（理由如上）、squash & stretch 用于角色移动（本作无角色移动）。

## 2. game-ui-ux（界面交互）

来源：[awesome-gamedev-agent-skills / game-ui-ux](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/disciplines/game-ui-ux)

已采用：
- **事件驱动 HUD**：状态条/日志/对照人生只改文字和宽度，不重建 DOM（修掉了自动推进闪烁）
- **固定锚点控制栏**：「推进一年 / 做出选择 / 速度 / 场景」位置永不移动，只改禁用与配色
- **文字对比度与尺寸**：正文 17–26px，关键数值用橙色强调且不单靠颜色区分（同时有文字标签）
- **屏幕栈**：弹窗（引导/图鉴/实验室/场景）有明确的返回路径，不看下面的屏幕

待补：安全区 inset（微信真机上底部按钮可能被手势条遮挡）、手柄/键盘焦点遍历。

## 3. develop-web-game（网页游戏开发循环）

来源：[openai/skills / develop-web-game](https://github.com/openai/skills/tree/30444aed500c00c85294d12074f6e3ee794f808a/skills/.curated/develop-web-game)

已采用：
- `window.render_game_to_text()`：导出 mode / seed / age / 国家 / 六维 / 待选事件 / 五条人生
- `window.advanceTime(ms)`：确定性推进，便于自动化回归
- `progress.md`：记录原始需求、已采用参考、TODO 与坑

未采用：官方 Playwright 客户端脚本（环境未安装，改用本地无头 Chrome + DOM 检查 + 模拟 wx 的 Node 冒烟测试）。

## 4. threejs-game-ui-designer / img2threejs（3D 界面）

来源：[img2threejs/img2threejs](https://github.com/img2threejs/img2threejs)（18.6k star）

项目定位：给一张参考图，生成带贴图的 Three.js 模型；默认路径依赖 Tripo 图像生成 + Blender + Jev 校验（付费外部服务），另提供 `--profile procedural-*` 的**纯代码原语重建**。

我们的做法：采用其**程序化原语重建**思路，用 Canvas 多边形做轻量 2.5D 等距场景（`game/scenes.js`）：老家、学校、工厂、写字楼、寺庙、医院、马路、公园。8 个场景随年龄与事件切换，可点开停留，配程序化环境音。

为什么不用完整 img2threejs：
- 需要外部付费生成服务与 Blender 运行时，当前离线环境不可用
- 微信小游戏对包体和 WebGL 支持有限，Canvas 2D 更稳
- 本作核心是「概率与制度」的可读性，2.5D 信息密度比写实 3D 更高

升级路径（若后续要真 3D）：
1. 用 img2threejs 为每个场景生成 GLB
2. 网页版加载 Three.js + GLB，保留现有 2D 场景作为低性能回退
3. ~~加入可旋转/缩放/设备点选与实时数据面板~~ **已在 2D 完成**：每个场景 3 个热点，点选后显示该对象的实时人生数据（见 `scenes.js` 的 `HOTSPOTS` / `panelData`）；下一步才是 3D 旋转缩放
4. 小游戏继续用 Canvas 2D 版本
