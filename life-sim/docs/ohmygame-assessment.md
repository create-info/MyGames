# OhMyGame 评估：对我们有没有用

来源：[WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame) · 6.1k star · Apache-2.0 · 活跃维护（2026-12-11 仍在更新）

## 它是什么

一句话：**「一个人游戏工作室」的桌面应用**——你用自然语言描述游戏，AI agent 写设计文档、写代码、生成美术/视频/3D/音频、在实时预览里试玩并修 bug，最后发布成一个可打开的网页链接。

关键特征：
- 桌面端（macOS Apple Silicon / Windows x64），beta 阶段
- **自带模型？不**——首次启动要接你自己的模型商或 coding agent（Claude Code / Codex / OpenCode 等，40+ provider），BYOK，没有按次积分
- 一个 canvas 统一管理设计文档、图片、视频、3D、音频与代码
- 发布到链接，带多人房间、登录、存档、排行榜
- 可装 Skills（教 agent 某种工作，比如像素风格或打击感）和 Plugins（给 agent 新工具/新项目类型）
- 预装插件里有 **Godot / Unity / Unreal / Cocos / Blender / Aseprite / Tiled**，以及 **wechat-minigame / douyin-minigame / taptap-maker**

## 对我们的价值判断

**结论：有用，但定位是「素材生产 + 平台打包 + 自动试玩」的加速器，不是替换我们引擎的方案。**

### 值得用的三件事

| 场景 | 怎么用 | 收益 |
| --- | --- | --- |
| 美术升级 | 用 canvas 生成 8 个场景的背景图/贴图，替换或叠加在我们程序化 2.5D 场景上 | 现在场景全是多边形，视觉上限低；这是最直接的提升 |
| 音频生产 | 用 elevenlabs / doubao-voice / minimax 插件生成旁白、环境音、UI 音效 | 我们现在的音效是脚本合成的极简波形 |
| 微信小游戏打包 | 试用 `wechat-minigame` 插件处理我们已有的 `minigame/` 工程 | **已查实：它不是转换器**，只提供 Skill（见下），价值在诊断与命令行辅助 |
| 自动试玩 | 让 agent 用我们的 `render_game_to_text` / `advanceTime` 钩子跑一遍全流程 | 我们已有 8 项浏览器回归；agent 可做更广的探索性测试 |
| Skills 复用 | 把 `game-feel` / `game-ui-ux` 参考资料做成项目 Skill | 后续让 agent 改代码时自动遵守手感与可读性规范 |

### 不要用的地方

- **不要让 agent 重写模拟核心**。我们的价值在 150 张事件卡、六维耦合、慢性病/债务/宏观周期、政策实验室、代际传递——这些是经过校准的确定性系统。AI 生成的「看起来像」的代码很容易把深度削掉。
- **不要用它的数据**。国家权重、预期寿命、基尼系数来自 World Bank 快照且带来源；AI 编的数字不可用。
- **不要依赖它的发布当正式渠道**。它发布的是网页链接和社区展示；微信提审、备案、广告位仍要走微信公众平台。

## 微信小游戏插件：已查实

读了 [ohmygame-plugins 的 wechat-minigame 源码](https://github.com/WhiteTowerAI/ohmygame-plugins/tree/main/plugins/wechat-minigame)，结论：

- 插件本体只贡献一个 **Skill**（`skills/wechat-minigame/SKILL.md`），没有转换代码、没有原生模块
- 它明确写：**通用 Web/WebGL 构建不是小游戏，不要手写转换**；要走引擎自己的导出路线（Cocos 的 `wechatgame` target、Unity 转换 SDK）
- 它要求用 **WeChat DevTools**（不是微信聊天窗口），并给出 CLI：`cli open --project <DIR>`、`cli preview --project <DIR>`、`cli upload --project <DIR> -v <VERSION> -d <DESCRIPTION>`；上传必须用户明确要求，上传/审核/发布是三个独立步骤
- 它提醒检查包体限制、域名白名单、基础库版本

**对我们的判断**：我们已经是纯 Canvas + `wx` API 的原生小游戏工程，不需要「Web转小游戏」。这个插件的实际价值是：
1. 让 agent 用 DevTools CLI 自动开预览、查模拟器诊断、上传
2. 作为合规 checklist 提醒（包体、域名、基础库、AppID）
3. 不能替代我们已有的 `minigame/` 工程，也不能省掉手动适配

所以「用 OhMyGame 打包微信小游戏」这件事，**预期收益从「省很多人工」下调为「省一点命令操作 + 少踩坑」**。

## 落地建议（按优先级）

1. **先小范围试点**：拿一份项目副本，只让 OhMyGame 做 8 张场景背景图 + 5 段环境音，看质量与成本
2. **验证 wechat-minigame 插件**：读插件文档确认输入格式；如果是「从描述新建」，对我们现有工程价值有限；如果是「导入已有 web 项目并适配」，价值很大
3. **把 Skills 装进去**：把我们的手感/UI 规范做成 Skill，以后让它改界面代码时不破坏已有设计
4. **保留我们的测试链**：任何由它生成或修改的代码，都必须过 `tests/fuzz.mjs` 和 `tests/browser-regression.mjs`

## 成本与风险

- 需要自己的模型 API key，成本随生成量走；先小额试
- beta 阶段，README 自己说「expect rough edges」
- 桌面应用仅 Apple Silicon / Windows x64；Intel Mac 与 Linux 尚未支持
- 项目与 key 存在本地，发布才需要账号；release 版默认发送使用数据，可在设置里关
- 插件来自插件市场，有签名校验机制，但仍建议先看 `docs/plugin-security.md`

## 一句话

**把它当「素材与打包的外包同事」，别当「核心系统工程师」。** 我们真正的护城河是规则、数据和内容，不是代码量。
