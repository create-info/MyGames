# MyGames

游戏的实验与开发工作区。当前主项目是 **Life Odds / 人生概率** 及其衍生玩法。

## 入口

- [START-HERE.md](START-HERE.md) — 项目导航、当前状态与 TODO
- [life-sim/README.md](life-sim/README.md) — 完整项目说明

## 包含内容

- `tile-match/` — 《叠了个叠》：类羊了个羊的三消叠块小游戏（纯网页，打开 `tile-match/index.html` 即玩）
- `survivor/` — 《魔潮幸存者》：幸存者 Like 割草原型（纯 Canvas，打开 `survivor/index.html` 即玩）
- `life-sim/game/` — 网页原型：数据驱动的人生模拟、150 张事件卡、6 套时代世界包、政策实验室
- `life-sim/game/cny.html` — 《人生概率·春节篇》：真实场景、走动、拜年任务、红包
- `life-sim/game/explore.html` / `world.html` — 探索类玩法原型
- `life-sim/minigame/` — 微信小游戏工程（纯 Canvas，可导入微信开发者工具）
- `life-sim/docs/` — 商业化、上线、素材与增长文档

## 本地运行

```bash
cd life-sim
node server.mjs 8080
# 打开 http://localhost:8080/game/
```

## 测试

```bash
cd life-sim
node tests/smoke.mjs
node tests/fuzz.mjs
node tests/i18n-check.mjs
node minigame/tests/smoke.mjs
node tests/browser-regression.mjs
```
