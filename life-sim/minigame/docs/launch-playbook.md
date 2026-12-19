# 提审操作手册：拿到账号后 30 分钟跑起来

> 前提：已有微信公众平台账号、小游戏 AppID、微信开发者工具。
> 目标：本机跑通 → 真机验证 → 提交审核。合规材料见 [submission-kit.md](submission-kit.md)。

---

## 0. 先确认合规状态（决定能不能开广告）

| 事项 | 在哪里确认 | 影响 |
| --- | --- | --- |
| 小游戏类目 | 微信公众平台 → 设置 → 基本设置 | 必须是「游戏-小游戏」类目 |
| 备案 / 版号 | 微信公众平台 → 游戏管理 | 广告与付费能力通常需要完成备案或提供版号；个人/企业主体可开通能力不同 |
| 隐私政策 | 公众平台 → 版本与合规 | 本作只用本地存储、不申请权限，可提交 submission-kit 里的简化版 |

如果备案/版号还没下来：**先提交无广告版本**（`REWARDED_AD_UNIT_ID` 留空，广告按钮自动隐藏），过审后再补广告位。

## 1. 导入项目（5 分钟）

1. 打开**微信开发者工具** → 新建项目
2. 项目类型选 **小游戏**（不是小程序）
3. 目录：`/Users/xxm/Apps/MyGames/life-sim/minigame`
4. AppID：填自己的小游戏 AppID；没有就选测试号
5. 点「编译」

`project.config.json` 里的 `"appid": "touristappid"` 是占位符，导入后工具会替换。

**检查点**：模拟器里出现三页新手引导 → 跳过 → 开始页显示种子/挑战/时代/最佳记录。

## 2. 配置激励视频广告位（2 分钟）

只有完成备案/版号后才做这步：

1. 微信公众平台 → 流量主 → 广告位管理 → 新建**激励式视频广告位**
2. 复制 `adunit-` 开头的 ID
3. 编辑 `life-sim/minigame/src/app.js` 顶部：

```js
const REWARDED_AD_UNIT_ID = 'adunit-xxxxxxxx';
```

未填写时报告页的三个广告按钮全部隐藏，核心流程不受影响。

### 可选：用 DevTools CLI 代替手点

微信开发者工具自带命令行（需在「设置 → 安全」里打开服务端口）：

```bash
# macOS
<微信开发者工具安装目录>/Contents/MacOS/cli open --project /Users/xxm/Apps/MyGames/life-sim/minigame
<微信开发者工具安装目录>/Contents/MacOS/cli preview --project /Users/xxm/Apps/MyGames/life-sim/minigame

# 上传（只在你明确要发版时执行；上传/审核/发布是三个独立步骤）
<微信开发者工具安装目录>/Contents/MacOS/cli upload --project /Users/xxm/Apps/MyGames/life-sim/minigame -v 0.1.0 -d "首次提审：数据驱动人生模拟"
```

注意：上传 key 不要放进工作区或对话里；上传结果未知时先查状态，不要直接重试。
（这点是 OhMyGame 的 `wechat-minigame` Skill 里给出的做法，见 `docs/ohmygame-assessment.md`。）

## 3. 真机验证（10 分钟）

点开发者工具「预览」扫码，按 [device-checklist.md](device-checklist.md) 逐屏检查。优先看这五项：

- [ ] 底部按钮没被 iPhone 手势条挡住（已做安全区上移）
- [ ] 顶部「自动/暂停」按钮点击热区够大，暂停后画面静止不闪
- [ ] 「推进一年」能逐年走，有事件时自动禁用
- [ ] 场景页发光圆点能点，数据面板正确
- [ ] 分享卡片是 5:4 的人生报告图，不是默认 logo

## 4. 上传与提审（5 分钟）

1. 开发者工具点「上传」，版本号建议 `0.1.0`，备注写 `首次提审：数据驱动人生模拟，无诱导分享`
2. 公众平台 → 版本管理 → 提交审核
3. 从 [submission-kit.md](submission-kit.md) 复制：游戏简介、详细介绍、提审备注、隐私政策、分级问卷答案
4. 素材：图标 512×512（可用 `assets/community-icon.svg` 导出）、5 张截图（可从 `qa/screenshots/` 取网页版示意，建议换成真机截图）

审核周期通常 1–7 天。

## 5. 常见拒绝原因与处理

| 拒绝原因 | 处理 |
| --- | --- |
| 类目不符 | 改为游戏-小游戏类目 |
| 缺少隐私政策 | 提交简化版并说明仅本地存储 |
| 诱导分享 | 检查文案里没有「分享得奖励」，我们本来没有 |
| 广告位未开通却出现广告按钮 | 确认 `REWARDED_AD_UNIT_ID` 留空时按钮隐藏 |
| 内容深度不足 | 备注里写明 150 事件卡 / 80 年龄点 / 图鉴 / 挑战 / 政策实验室 |
| 无法体验完整流程 | 备注里写：无需登录，点「开始抽签」→「推进一年」或「自动推进」→ 报告页 |

## 6. 过审之后

1. 打开广告位 ID，重新上传一次
2. 按 [`../../docs/content-calendar.md`](../../docs/content-calendar.md) 发第一批内容
3. 盯四个指标：单局完成率、分享率、人均局数、次日留存（健康值见 [`../../docs/growth-plan.md`](../../docs/growth-plan.md)）
4. 任何代码改动都要跑一遍：

```bash
cd /Users/xxm/Apps/MyGames/life-sim
node tests/fuzz.mjs
node minigame/tests/smoke.mjs
```

## 7. 可选：用 OhMyGame 加速

`wechat-minigame` 插件**不是工程转换器**，只是给 agent 的 Skill（诊断、CLI、合规提醒）。它能帮你少敲命令，但不能替代本手册的手动步骤。评估见 [`../../docs/ohmygame-assessment.md`](../../docs/ohmygame-assessment.md)。

**不要**让 AI 重写核心模拟逻辑：事件、概率、政策、传承都经过校准，重写会削掉深度。
