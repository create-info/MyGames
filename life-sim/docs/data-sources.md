# 数据来源与简化说明

本原型的所有数字都是**公开统计的简化样本**，目的是让规则可解释、可对照，而不是精确预测。

| 数据项 | 来源 | 原型中的处理 |
| --- | --- | --- |
| 出生人口权重 | **World Bank API**：`SP.DYN.CBRT.IN` × `SP.POP.TOTL`，以 `WLD` 全球总量归一化 | 21 个国家/地区 + "其他地区" 残差桶；印度 17.5%、中国 7.2%（出生份额，不是人口份额） |
| 预期寿命 | **World Bank API** `SP.DYN.LE00.IN`（最新年份） | Weibull 分布形状 k=6，中位数校准到该国预期寿命 |
| 受教育年限 | UNESCO GEM 2023 / World Bank EDSTATS（内置快照） | 用作每年教育积累上限与入学概率的一部分；`SE.SCH.LIFE` 是预期上学年限、口径不同，故未替换 |
| 收入不平等 | **World Bank API** `SI.POV.GINI`（最新可得年份） | 决定收入的方差与事件结果概率的家庭资源修正 |
| 医疗覆盖 | WHO UHC Service Coverage Index 2023（内置快照） | 修改疾病事件的成功概率与死亡风险 |
| 社会保障 | World Bank Social Protection and Jobs；OECD SOCX 2023（内置快照） | 政策实验室中削减负面财富冲击与死亡风险 |
| 婴儿死亡率 | GBD 2023 | 在预期寿命低于 72 岁时增加 0–1 岁额外风险 |
| 概率推理 / 幸存者偏差 | 决策论；Kahneman《思考，快与慢》 | 作为 K7 / K8 规则写在 design/knowledge.json 中 |

## 明确不做的事

- 不对国家做"好/坏"排序。预期寿命、基尼系数等都是描述性统计量。
- 不把任何统计相关关系表述为对个人的因果承诺。游戏内反复强调"选择改变概率，不保证结果"。
- 不使用个人隐私数据；seed 与结果只存在浏览器 localStorage 中（仅知识图鉴解锁记录）。

## 如何替换成完整数据

运行时优先加载 `data/countries.json`（由 `node scripts/fetch-data.mjs` 生成）；网络失败时回退到 `game/data.js` 的内置快照。生产版本建议：
1. 从 World Bank API / UN Data 下载 CSV；
2. 用脚本生成 `data/countries.json`，保留 `id / weight / life / edu / gini / uhc / gdp / protect` 字段；
3. 每个字段附带 `sourceYear` 与 `sourceUrl`，在游戏内"数据来源"面板展示；
4. 事件卡从 `EVENTS` 迁移到独立 JSON，由内容团队维护。
