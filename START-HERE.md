# Life Odds / 人生概率 — 项目导航

> 最后更新：2026-12-09
> 一句话：按真实人口出生份额随机投胎的人生模拟游戏，用规则本身教概率、统计与公共政策。

---

## 现在能跑的东西

| 入口 | 地址 / 位置 | 状态 |
| --- | --- | --- |
| 网页原型 | `cd life-sim && node server.mjs 8080` → http://localhost:8080/game/ | 可玩 |
| 愿望单落地页 | http://localhost:8080/landing/ | 可用（邮箱暂存本地） |
| 微信小游戏 | 微信开发者工具 → 新建「小游戏」→ 目录选 `life-sim/minigame` | 可导入、待真机验证 |
| 数据管线 | `node scripts/fetch-data.mjs` | 可从 World Bank API 重新拉取 |

## 游戏内容

- **150 张事件卡**（100 基础 + 50 扩展），覆盖 **80 个年龄点**（1–84 岁）
- **5 个极简音效**（点击/确认/成功/失败/结束），两个渠道共用
- **6 种 Steam 商店图**已导出 PNG（`life-sim/steam-assets/`）
- **5 条并行命运**：你 + 4 个同刻出生者，同一套规则
- **六维耦合状态**：健康 / 教育 / 财富 / 关系 / 心理 / 地位
- **72 个事件支持 `when` 前置条件与 `flags` 延迟后果**（童年营养不良 → 48 岁慢性病）
- **8 条知识规则**（`design/knowledge.json`），每条含来源与准确度
- **7 种挑战** + 个人最佳 + 8 个知识图鉴词条
- **政策实验室**：固定 1,000 个 seed，切换制度变量看分布变化
  - 基线 → 全开：寿命 69.6 → 74.5 岁，教育 9.6 → 15.8 年，评分 68.2 → 75.3
- **三套 5:4 分享模板**：数据海报 / 五命对照 / 挑战徽章
- **输种子复现**：好友输入同一个 seed 就能玩同一条人生

## 文件地图

```
.
├── 游戏设计方案.md              商业设计（定位、财务模型、6 个月路线）
└── life-sim/
    ├── README.md                 项目总说明
    ├── ga.json / requirements.json / design/    Game-Anything 约定
    ├── game/                     网页版（原生 ES 模块，零依赖）
    ├── minigame/                 微信小游戏（纯 Canvas）
    │   ├── README.md             导入步骤与配置
    │   ├── docs/device-checklist.md   提审前真机检查
    │   └── docs/submission-kit.md     提审文案（可复制）
    ├── landing/                  愿望单落地页
    ├── assets/                   Steam 矢量主图
    ├── data/countries.json       World Bank 数据快照
    └── docs/
        ├── steam-page.md         Steam 商店页 + 预告片脚本
        ├── press-kit.md          媒体资料包
        ├── growth-plan.md        小游戏 30 天冷启动
        ├── content-calendar.md   30 天逐日内容脚本
        └── data-sources.md       数据来源与口径
```

## 验证命令

```bash
cd life-sim
node tests/smoke.mjs            # 引擎：确定性、环境、分布、政策实验
node agents/baseline.mjs        # 500 seed 自动玩家
node minigame/tests/smoke.mjs   # 模拟 wx 环境跑通小游戏全流程
```

## 当前状态判断

**已就绪**：产品功能、内容量、双渠道代码、上线文案、增长方案。
**卡在账号侧**：微信 AppID、小游戏备案/版号、激励视频广告位 ID、真机走查；Steamworks 账号（$100）。这些无法由代码产出。
**下一步建议**：走 `minigame/docs/submission-kit.md` 提审；同步按 `docs/content-calendar.md` 发第一批内容。

## 设计原则（别丢掉）

1. 知识必须写在规则里，不贴在结果上
2. 选择改变概率，不保证结果——好决策也可能坏结局
3. 数据可追溯、可对照，不对国家做优劣排名
4. 分享图是内容本身，不是广告
