# Life Odds / 人生概率（网页原型 v0.1）

一个数据驱动的人生模拟游戏原型，按 [Game-Anything](https://github.com/HKUDS/Game-Anything) 的约定组织：`ga.json`、`design/knowledge.json`、`design/levels.json`、`requirements.json`、双语 i18n、可复现 seed、Agent 环境接口。

**核心主张**：知识不是贴在结果上的卡片，而是决定结果的规则本身。

## 运行

```bash
cd /Users/xxm/Apps/MyGames/life-sim
node server.mjs 8080
# 打开 http://localhost:8080/game/
# 英文版：http://localhost:8080/game/?lang=en
# 自动演示：http://localhost:8080/game/?seed=12345&auto=1&speed=4
```

零依赖（只用 Node 标准库）。`npm start` 等价。

## 已实现

| 功能 | 说明 |
| --- | --- |
| 真实数据抽签 | 21 个国家/地区按**真实出生数**权重抽样（印度 17.5%、中国 7.2%…），不可选择；预期寿命/基尼/GDP/出生权重来自 World Bank API 快照，运行时自动加载 |
| 五条并行命运 | 玩家 + 4 个对照人生，同一时刻出生、同一套规则自动推进；每人有程序化头像，顶部显示本局目标 |
| 六维状态 | 健康 / 教育 / 财富 / 关系 / 心理 / 地位，互相耦合 |
| 代际传递 | 每局结束把教育/财富/健康/关系/慢性病压缩成家族档案，下一局只有玩家继承（教育起点、家庭位置、社会资本、家族病史），四条对照人生始终从零开始 |
| 深层模拟系统 | 慢性病累积、技能（通用/技术/社交）、社会资本、职业阶梯、收入-消费-债务存量模型、共享宏观经济周期（衰退/繁荣/大流行）；决策产生跨数十年的连锁后果 |
| 开局抽签 | 12 种随机天赋 + SSR/SR/R/N 稀有度（由出生国人口权重与家庭位置决定）；同 seed 长相与天赋一致 |
| 150 张事件卡 | 80 个年龄点（1–84 岁），每个选择只改变概率；支持 `when` 前置条件与 `flags` 延迟后果（如童年营养不良 → 48 岁慢性病）；全部文案已改写为生活片段式叙事（`events-lit-*.js`，原文作为回退） |
| 手动 / 自动双模式 | 底部固定「推进一年 / 做出选择 / 速度」控制栏；可完全手动逐年推进，也可切自动并用顶部大按钮暂停；1× 为 1.2 秒/年 |
| 渲染稳定性 | 状态条、轨迹与对照人生只更新文字/宽度，不重建 DOM 节点；小游戏只在状态变化时重绘，暂停后画面完全静止 |
| 新手引导 | 首次进入三页图文引导（出生抽签 / 两种推进 / 概率与结果），可跳过且只显示一次 |
| 选择可读性 | 每个选项显示如愿概率与**预期影响**（按引擎真实系数换算），玩家卡片显示童年/求学/工作/退休阶段 |
| 挑战与目标 | 7 种目标（长寿/财富/幸福/教育/逆境/平衡/自由），结算判定达成，个人最佳存 localStorage |
| 时代设定 | 6 套世界包：当下 / 1990s 东亚 / 2035 AI / 1950s 战后 / 2045 气候危机 / 2077 赛博都市。改变 GDP、寿命、教育、基尼、技术收益与灾害频率；AI 与赛博时代有通用技能折旧 |
| 每日命运 | 一键用当天日期作为 seed，全玩家同一天抽同一条人生；报告中标记「今日命运」 |
| 最佳记录 | 本地 Top 10 记录（评分/寿命/挑战/种子/稀有度/是否今日命运），可反复挑战 |
| 复盘知识卡 | 结束后按 `ruleHits` 选出真正影响结局的 3 条机制，附真实数据与来源 |
| 知识图鉴 | 8 个词条，玩到相关机制才解锁，存 localStorage |
| 政策实验室 | 固定 1,000 个 seed，切换全民医疗/义务教育/社会保障，对照寿命、教育、财富、人生评分 |
| 2.5D 场景 | 8 个程序化场景（老家/学校/工厂/写字楼/寺庙/医院/马路/公园）随年龄与事件切换；**游玩面板内嵌实时场景**，一边推进一边看画面变化，点击可展开详情。渐变天空、云、飞鸟、车流等动画；每个场景 3 个可点选对象，显示实时数据面板 |
| 角色头像 | 半写实风格程序化头像：渐变肤色、小杏仁眼、自然眉鼻嘴、发丝高光；儿童头身比、老人白发眼镜，玩家有高亮环 |
| 操作手感 | trauma 震动、数字弹出、按钮回弹、闪光；提供「动效」「闪光」两个独立开关 |
| 可读性 | 小游戏虚拟字号整体上调（手机端实际 10–14px），弱化文字对比度从 3.8:1 提到约 5.5:1 |
| 可分享卡片 | 三套模板（数据海报/五命对照/挑战徽章），Canvas 生成 640×800 PNG，含 seed 与关键机制 |
| 双语 + 响应式 | `?lang=en` / `?lang=zh-CN`；桌面三栏、平板两栏、手机单栏 |
| Agent 接口 | `window.LifeOdds.createEnv(seed)` 提供 `reset` / `step` / `observe`，动作掩码与 Game-Anything 的 Agent API 契约一致 |

### 深层系统怎么互相咬合

- **天赋 → 技能 → 职业 → 收入**：开局天赋改变健康/教育/关系；教育年限 × 教育质量转化为通用技能；工作每年积累专科技能与社会资本；职业由教育+技能+地位共同决定，再决定收入。
- **收入 → 消费 → 债务 → 心理 → 健康**：收入扣除随家庭、年龄、疾病上升的消费；入不敷出产生债务并每年计息；债务压低心理与评分，并轻微提高死亡风险。
- **事件 → flag → 慢性病 → 死亡率**：童年的 `malnutrition` 标记会变成「发育迟缓」，中年健康低于阈值会出现慢性病；每种慢性病持续消耗健康并提高死亡风险；全民医疗能把它变成「已管理的慢性病」。
- **宏观周期**：同一 seed 的每一年对所有五条人生一致——衰退、繁荣、大流行会同时改变所有人的收入环境。这让「同秒出生的人结局不同」既有个人因素，也有时代因素。
- **反事实验证**：政策实验室用同一批 seed 跑 1,000 次，切换制度变量后财富中位数从 39.5 升到 53.0，评分从 68.2 升到 75.3。

这些系统都不是额外说明文字，而是直接参与 `stepYear()` 的计算。

## 结构

```
life-sim/
├── ga.json                    # 游戏清单（知识/规则声明、双语、视口、Agent 环境）
├── requirements.json          # 7 条需求与验收标准
├── design/
│   ├── knowledge.json         # 8 条规则，每条含 source / accuracy / dependsOn
│   └── levels.json            # 5 个教学节拍
├── game/
│   ├── index.html             # 入口
│   ├── main.js                # UI 与流程
│   ├── engine.js              # 确定性模拟核心（seeded，可复现）
│   ├── data.js                # 国家统计、知识卡、政策定义
│   ├── events.js              # 100 张基础事件卡（含 when / flags）
│   ├── events-extra2.js       # 50 张扩展事件卡（由 events.js 导入）
│   ├── events-lit-{1,2,3}.js  # 150 条文学化文案（只含 id/title/body）
│   ├── events-final.js        # 合并层：按 id 覆盖文案，缺项回退原文
│   ├── challenges.js          # 7 种挑战与个人最佳
│   ├── sfx/*.wav              # 5 个音效（点击/确认/成功/失败/结束）
│   ├── style.css
│   └── i18n/{zh-CN,en}.json
├── scripts/
│   ├── fetch-data.mjs         # World Bank API → data/countries.json
│   └── gen-sfx.mjs            # 生成 5 个 WAV 音效
├── data/countries.json        # 真实数据快照（运行时自动加载）
├── agents/baseline.mjs        # 自动玩家 baseline
├── landing/index.html         # 愿望单落地页（待部署）
├── assets/*.svg               # Steam 主图矢量稿
├── steam-assets/*.png         # 6 种 Steam 商店图（已导出 PNG）
├── docs/
│   ├── data-sources.md        # 数据来源与简化说明
│   ├── steam-page.md          # Steam 商店页文案 + 预告片脚本 + 素材清单
│   ├── press-kit.md           # 媒体资料包
│   ├── growth-plan.md         # 小游戏 30 天冷启动方案
│   ├── content-calendar.md    # 30 天逐日内容脚本
│   ├── competitor-notes.md    # 同类小程序竞品观察
│   ├── skill-references.md    # 参考技能采用情况（手感/UI/测试/3D）
│   ├── monetization-ux.md     # 变现入口的交互与文案规范
│   ├── ohmygame-assessment.md # OhMyGame 是否可用的评估
│   └── art-assets.md         # 真实场景/人物图片提示词与放置路径
├── progress.md                # 原始需求、TODO 与坑
├── tests/smoke.mjs            # 引擎冒烟测试
├── qa/verification.md         # 自检报告
└── server.mjs                 # 零依赖静态服务器
```

## 春节篇（Life Odds 春节章节）

`game/cny.html`（主游戏顶栏「春节篇」）是 Life Odds 的春节章节，可独立传播：真实中国年场景、可走动角色、**9 件过年大事任务链**（回家→贴春联→办年货→包饺子→年夜饭→拜年收红包→逛庙会→放烟花→走亲访友）、红包奖励与「我的过年足迹」分享图。

真实图片放 `game/assets/cny/`（清单与提示词见 `docs/cny-assets.md`），缺失时回退程序化画面。

## 探索原型：人生旅行团

`game/explore.html`（从主游戏顶栏「探索世界」进入）是一个**方向验证原型**：玩家有可走动的角色，在地图上移动到不同地点，进入场景后与对象互动、收集足迹（本地存档）。

- 8 个地点：老家 / 学校 / 工厂 / 写字楼 / 寺庙 / 医院 / 马路 / 公园
- 键盘 ← → 或屏幕按钮走动；靠近地点点「进入 / 互动」
- 场景内 3 个热点可互动，显示实时统计面板
- 每个到访地点可留下一枚足迹，显示在顶栏

这个原型回应用户反馈：原核心循环太像流水线，缺少「人进去玩」的空间感。

**真实素材支持**：把照片级图片放到 `game/assets/`（路径与提示词见 `docs/art-assets.md`），地图、场景与角色会自动切换为真实图片，缺失时回退程序化美术。用 `node scripts/check-assets.mjs` 检查素材齐全度。

下一步若要继续这个方向，重点是**地点内小游戏**、**好友互访/旅游分享**。

## 微信小游戏（优先渠道）

工程目录：`minigame/`。纯 Canvas 实现，导入微信开发者工具即可运行；详见 [minigame/README.md](minigame/README.md)。

```bash
node minigame/tests/smoke.mjs   # 模拟 wx 环境跑通全流程
node tests/browser-regression.mjs # 无头 Chrome 跑通完整交互并逐项断言
node tests/fuzz.mjs               # 3000 局不变量 + 200 组确定性检查
node tests/i18n-check.mjs         # 150 条事件中英一致 + UI key 对齐
```

浏览器回归检查 8 项：开始、手动推进、选择确认、报告到达、图鉴解锁、家族传承存档、政策生效、三套分享模板。界面快照在 `qa/screenshots/`。

核心逻辑（`engine.js` / `data.js` / `events.js` / `challenges.js`）在 `game/` 与 `minigame/src/` 各有一份副本，修改时需同步。

## 上线准备

- 愿望单落地页：`http://localhost:8080/landing/`（含邮箱订阅，当前存 localStorage）
- Steam 商店页完整文案、60 秒预告片脚本、素材规格与愿望单目标：[docs/steam-page.md](docs/steam-page.md)
- 媒体资料包：[docs/press-kit.md](docs/press-kit.md)
- 小游戏冷启动方案：[docs/growth-plan.md](docs/growth-plan.md)
- 30 天逐日内容脚本：[docs/content-calendar.md](docs/content-calendar.md)
- 矢量主图：`assets/library-hero.svg`（1920×620）、`assets/main-capsule.svg`（616×353）

## 测试

```bash
node tests/smoke.mjs
node agents/baseline.mjs
node scripts/fetch-data.mjs   # 重新拉取 World Bank 数据（需要网络）
```

## 数据来源与免责声明

数值取自 UN World Population Prospects 2024、WHO Life Tables 2023、World Bank WDI 2023、GBD 2023、UNESCO GEM 2023 的公开统计，并做了教学用简化（见 `docs/data-sources.md`）。本作是娱乐化模拟，不预测任何个人的实际人生，也不对任何国家或群体做优劣排序。

## 与完整 Game-Anything harness 的关系

本原型使用 Game-Anything 的**目录约定、manifest 字段、知识规则格式与 Agent 环境契约**，但当前网络环境无法在合理时间内下载完整 CLI（仓库约 300MB，Git sparse checkout 与源码包均超时），因此先用零依赖静态服务器运行。等网络可用时：

```bash
git clone https://github.com/HKUDS/Game-Anything.git
cd Game-Anything && npm install
node harness/cli/ga.mjs verify ../life-sim --details
node harness/cli/ga.mjs serve ../life-sim
```

`ga verify` 的六项检查中，本原型已覆盖：`groundTruth`（规则决定结果）、`mastery`（seed 可复现 + Agent API）、`ux`（新人引导与双语）、`feel`（选择反馈）、`coverage`（规则覆盖事件）。`world`（美术风格检查）与 `production`（商店素材）留待 Godot 商业版阶段。
