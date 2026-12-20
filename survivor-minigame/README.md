# 魔潮幸存者 · 微信小游戏版

网页版 `survivor/` 的微信小游戏移植版。玩法、数值、武器进化、无尽模式、局外商店完全一致；
DOM 界面已全部重写为 Canvas 绘制，广告/分享接入微信 API。

## 目录结构

```
game.js               入口
game.json             小游戏配置（竖屏）
project.config.json   开发者工具项目配置
js/
  platform.js         平台适配：屏幕/触摸/存储/音频/广告/分享
  config.js           全部数值配置（敌人/武器/被动/商店）
  ui.js               Canvas 即时模式 UI（按钮/卡片/命中检测）
  main.js             游戏逻辑 + 界面渲染
```

## 本地运行

1. 安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)（稳定版即可）
2. 导入本目录（`survivor-minigame/`），AppID 选「测试号」即可预览
3. 真机调试：工具栏「预览」扫码

## 上架前必改

| 位置 | 内容 |
| --- | --- |
| `project.config.json` | `appid` 换成你的小游戏 AppID |
| `js/platform.js` | `AD_UNIT_ID` 换成流量主后台的激励视频广告位 ID |
| `js/platform.js` | `DEV_FREE_ADS` 改为 `false`（目前是免广告发奖励，方便开发和过审演示） |
| `js/platform.js` | 分享可加 `imageUrl` 截图提升传播（用 `canvas.toTempFilePath` 生成） |

## 上架步骤（2026-12 口径，以官方最新文档为准）

1. **注册**：mp.weixin.qq.com 注册小程序，类目选「游戏」。个人主体即可，实名微信最多注册 5 个
2. **资质**：个人主体需要《自审自查报告》（平台内在线提交）；软著不强制，有更好
3. **备案**：小程序备案 + 游戏类目备案，官方流程可能需数周，尽早提交
4. **流量主**：累计独立访客 UV > 100 且无违规即可开通，开通后创建「激励视频」广告位，把 ID 填进 `AD_UNIT_ID`
5. **审核发布**：开发者工具「上传」→ mp 后台「版本管理」提交审核 → 发布后生效

注意：个人主体不能接内购支付（广告变现不受影响）；要内购需企业主体 + 版号。

## 与网页版的差异

- 键盘操作移除，仅触屏摇杆；Esc 暂停改为 HUD 暂停按钮
- 网页的模拟广告浮层移除，直接走 `wx.createRewardedVideoAd`
- 分享战绩改为 `wx.shareAppMessage`（被动分享已挂 `onShareAppMessage`）
- localStorage → wx.Storage（接口已封装在 platform.js）

数值调参统一在 `js/config.js`，与网页版 `game.js` 顶部配置保持同步。
