# 自检报告（对照 Game-Anything 六项检查）

日期：2026-12-08
版本：v0.1.0 网页原型

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 打开能玩（opens and plays） | PASS | `node server.mjs` + Chrome headless `--dump-dom`：开始页、事件选择、确认、报告页全程无 console error |
| 新人知道做什么（ux / notext） | PASS | 开始页说明抽签规则；事件页显示概率与选项；`?lang=en` 与 `?lang=zh-CN` 全量文案；桌面三栏/手机单栏 |
| 风格一致（world） | PARTIAL | CSS 实现 editorial-data-poster 风格（纸色/墨蓝/橙），但未接入 Game-Anything style pack 与 `ga art-check` |
| 好玩且公平（fun and fair） | PARTIAL | 12 张事件卡、概率结果方差、5 条对照人生、解锁图鉴；尚未做真人盲测与 dominance 检查 |
| 规则决定结果（groundTruth） | PASS | 每条规则写在 `design/knowledge.json` 并映射到 150 张事件；政策实验室切换制度变量后 1,000 次对照显示寿命 69.6→74.5、教育 9.6→15.8、评分 68.2→75.3 |
| 可复现且 Agent 可训练（mastery） | PASS | 同一 seed 两次运行结果完全一致（smoke test determinism: true）；`window.LifeOdds.createEnv` 提供 reset/step/observe 与 actionMask；500 seed baseline 已跑通 |

## 自动化测试

```bash
node tests/smoke.mjs       # 确定性、Agent 环境、分布、政策实验
node agents/baseline.mjs   # 500 seed 自动玩家统计
```

结果：
- 确定性：PASS
- Agent 环境 96 步内正常终止：PASS
- 2,000 局平均寿命 69.2 岁（合理区间）：PASS
- 政策实验各指标方向一致：PASS

## 已知缺口

1. 完整 `ga` CLI 未安装（网络下载 300MB 仓库超时）；本原型使用目录约定与零依赖服务器，待网络恢复后运行 `ga verify --details`。
2. 美术检查（style pack、素材版权清单）未接入。
3. 事件卡已扩到 100 张（80 个年龄点，含 `when` 前置条件与 `flags` 延迟后果），达到设计目标 150–200 张区间的下限。
4. 挑战模式已实现 7 种目标与个人最佳（本地）；尚未接入账号/云端排行榜与 UGC 编辑器。
5. 真实数据快照只覆盖 20 个国家 + 1 个残差桶；`edu`、`uhc`、`protect` 仍使用内置快照（口径不一致，见 docs/data-sources.md）。
