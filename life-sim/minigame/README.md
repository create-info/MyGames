# Life Odds / 人生概率 — 微信小游戏版

优先渠道版本。纯 Canvas 实现，不依赖 DOM，可直接导入微信开发者工具。

## 导入步骤

1. 打开**微信开发者工具** → 新建项目 → 项目类型选 **「小游戏」**。
2. 项目目录选择：`/Users/xxm/Apps/MyGames/life-sim/minigame`
3. AppID：填写你自己的小游戏 AppID；没有就选「测试号」体验。
4. 填入 AppID 后，点「编译」即可在模拟器里运行。
5. 真机预览：点「预览」扫码。分享、广告等能力在测试号下受限，需正式 AppID。

`project.config.json` 中 `"appid": "touristappid"` 是占位符，导入后由工具替换。

## 目录说明

```
minigame/
├── game.js                 # 入口
├── game.json               # 小游戏配置（竖屏）
├── project.config.json     # 微信开发者工具项目配置
├── src/
│   ├── app.js              # 主程序：四个屏幕、交互、游戏循环
│   ├── adapter.js          # wx Canvas / 触摸 / 存储 / 分享 / 广告适配
│   ├── render.js           # Canvas 绘制原语（圆角、文字、按钮、进度条）
│   ├── i18n.js             # 内置中英文案
│   ├── engine.js           # 模拟核心（game/engine.js 的副本）
│   ├── data.js             # 国家数据与知识卡（game/data.js 的副本）
│   ├── events.js           # 100 张基础事件卡（game/events.js 的副本）
│   ├── events-extra2.js    # 50 张扩展事件卡
│   ├── challenges.js       # 挑战系统（game/challenges.js 的副本）
│   └── sfx/*.wav           # 5 个音效（wx.createInnerAudioContext）
└── tests/smoke.mjs         # 模拟 wx 环境的 Node 冒烟测试
```

**重要**：`src/engine.js`、`data.js`、`events.js`、`challenges.js` 是从 `game/` 复制过来的。修改核心逻辑后要同步两处，否则网页版与小游戏版会不一致。

小游戏版**不请求外部 API**：国家数据使用 `data.js` 内置快照，避免 request 合法域名配置问题。包体约 **128 KB**，远低于主包限制。

## 已实现

- 竖屏 750×1334 虚拟画布，自动适配不同机型
- 首次进入的三页新手引导（可跳过，只显示一次）
- 开始页：随机种子 / 今日命运（全服同一种子）、三个制度开关、七种挑战切换、时代设定（三套世界包）、语言切换、最佳记录入口
- 游玩页：事件选择（显示如愿概率与预期影响）、人生阶段提示、自动推进、1×/2×/4× 速度、六维状态、五条并行命运
- 场景页：8 个程序化 2.5D 场景（老家/学校/工厂/写字楼/寺庙/医院/马路/公园），渐变天空 + 云 + 飞鸟动画，3 个可点热点显示实时数据，配 5 种环境音
- 底部固定控制栏「推进一年 / 做出选择 / 1×」，位置永不移动；不自动也能逐年手动推进
- 代际传递：上一局的家族档案只传给玩家，显示在开始页与报告页；小游戏底部安全区会自动上移 UI
- 顶部固定的「▶ 自动 / ⏸ 暂停」大按钮；1× 放慢到 1.2 秒/年；仅在状态变化时重绘，不再每帧刷新闪烁
- 程序化角色头像（同一 seed 长相固定）+ 顶部本局目标条，玩家与四条对照人生都有形象
- 报告页：人生评分、结局、排名、3 张复盘知识卡、挑战达成判定
- 知识图鉴：8 个词条，玩到相关机制才解锁，进度存 `wx.setStorageSync`
- 政策实验室：1,000 次对照模拟
- 主动分享：`wx.shareAppMessage`，分享图用离屏 Canvas 生成 500×400（5:4）人生报告，标题带分数与寿命，query 带 seed；右上角转发菜单也已开启
- 三套分享模板：数据海报 / 五命对照 / 挑战徽章，报告页可切换（选择会记住）
- 「输种子」：好友输入同一个 seed 即可复现同一条人生，用于社群挑战
- 点击反馈：`wx.vibrateShort` 轻震动 + 5 个极简 WAV 音效（不支持时静默）
- 个人最佳：存 `wx.setStorageSync`
- 激励视频广告接口（需填 adUnitId 才启用）：每局一次的**复活**、**平行人生详报**、以及看完广告再抽一次；每个入口都写明「看什么换什么」，核心体验、报告与分享全程免费无插屏。规范见 `../docs/monetization-ux.md`

## 待配置

### 1. 激励视频广告

在微信广告后台创建激励式视频广告位，拿到 `adunit-` 开头的 ID，替换 `src/app.js` 顶部：

```js
const REWARDED_AD_UNIT_ID = 'adunit-xxxxxxxx';
```

未填写时报告页的「看广告再抽一次」按钮会自动隐藏，不影响其他功能。

### 2. 自定义分享图

已实现：`createShareImage()` 用离屏 Canvas 画一张 500×400 的人生报告，通过 `canvas.toTempFilePathSync()` 生成 5:4 转发图，传给 `wx.shareAppMessage`。默认截图仅在离屏 Canvas 不可用时作为回退。官方接口见[转发文档](https://developers.weixin.qq.com/minigame/dev/api/share/wx.shareAppMessage.html)。

### 3. 合规（重要）

微信小游戏的广告与付费能力受平台规则约束，通常需要完成**小游戏备案**或提供**版号**后才能开通；个人主体与企业主体可开通的能力也不同。请在微信公众平台确认最新要求后再接入变现。本作内容不涉及暴力、裸露，分级压力较小。

页面内已包含免责声明：「数据为公开统计的简化样本，不构成对任何个人的预测」。

## 提审材料

- **拿到账号后照着做**：[docs/launch-playbook.md](docs/launch-playbook.md)
- 真机检查清单：[docs/device-checklist.md](docs/device-checklist.md)
- 可直接复制的提审文案、隐私政策与问卷答案：[docs/submission-kit.md](docs/submission-kit.md)

## 测试

```bash
node minigame/tests/smoke.mjs
```

该脚本用 Mock 的 `wx` 环境跑通：开始页 → 抽签 → 自动推进 → 报告页 → 分享 → 政策实验室，验证无运行时错误。

## 与网页版的关系

| 能力 | 网页版 | 小游戏版 |
| --- | --- | --- |
| 事件卡 / 规则 | 100 张 | 100 张（同源副本） |
| 真实数据 | 运行时加载 World Bank 快照 | 内置简化快照 |
| 挑战 / 图鉴 | 7 挑战 + 8 图鉴 | 7 挑战 + 8 图鉴 |
| 政策实验室 | ✓ | ✓ |
| 分享 | 下载 PNG | wx.shareAppMessage |
| 变现 | 待 Steam | 激励视频 / 后续内购 |

小游戏优先验证留存与传播；Steam / 其他渠道的版本沿用同一套引擎。
