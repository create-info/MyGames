# 《回家过年》真实素材清单

这个原型已经支持真实图片：**图片放进去就生效，没有则回退程序化画面**。
入口：`/game/cny.html`

## 你需要给我的图片

放 `game/assets/cny/` 目录：

| 文件名 | 场景 | 建议尺寸 | 核心画面 |
| --- | --- | --- | --- |
| `map.jpg` | 主地图 | 2560×1440 | 冬天中国城乡街道，红灯笼，回家的人流 |
| `station.jpg` | 火车站 | 1920×1080 | 春运候车厅，行李、人群、电子屏 |
| `home.jpg` | 老家堂屋 | 1920×1080 | 贴春联的大门、年夜饭桌、暖光 |
| `market.jpg` | 年货集市 | 1920×1080 | 红色年货摊、灯笼、糖果、春联 |
| `kitchen.jpg` | 厨房 | 1920×1080 | 和面、擀皮、锅里的饺子、热气 |
| `street.jpg` | 家门口街道 | 1920×1080 | 红灯笼、薄雪、邻居打招呼 |
| `relative.jpg` | 亲戚家 | 1920×1080 | 长辈坐在沙发上、小孩拿红包 |
| `temple.jpg` | 庙会 | 1920×1080 | 舞狮、糖画摊、拥挤人群 |
| `square.jpg` | 烟花广场 | 1920×1080 | 夜空烟花、仰头看的人群 |

角色：
- `game/assets/characters/avatar.png` — 返乡青年，透明背景 PNG，512×1024
- `game/assets/characters/npc-1.png` / `npc-2.png` / `npc-3.png` — 长辈、摊主、小孩，透明背景 PNG

## 统一提示词要求

中文：
> 中国春节真实摄影，照片级真实，自然光与生活痕迹，红色元素但不过度饱和，无卡通无插画无3D渲染感，无文字无水印，宽幅构图

English:
> Photorealistic Chinese Lunar New Year scene, natural light, real life textures, red festive details, documentary photography style, no cartoon, no illustration, no 3D render, no text, no watermark, wide composition

负面词：
`cartoon, illustration, anime, 3d render, painting, text, watermark, logo, oversaturated, plastic skin, distorted hands`

## 可以直接用的分场景提示词

- **station**：春运火车站候车厅， carrying luggage, 人群密集，冬季衣服，真实纪实摄影
- **home**：北方老家堂屋，贴好的春联，年夜饭桌，暖黄色灯光，家人忙碌的背影
- **market**：春节前年货集市，红色灯笼与春联摊位，糖果干货，人流，冬日阳光
- **kitchen**：春节厨房，案板上的面团和擀面杖，锅里翻滚的饺子，蒸汽，真实家庭厨房
- **street**：中国小城街道挂满红灯笼，地上有薄雪，邻居互相问候，傍晚
- **relative**：亲戚家客厅，长辈坐在沙发上微笑，小孩手里拿着红包，温暖室内光
- **temple**：春节庙会，舞狮队伍，糖画摊，拥挤人群，红灯笼，傍晚
- **square**：夜晚广场烟花绽放，人群仰头观看，笑脸被烟花照亮，长曝光写实
- **map**：冬天傍晚的中国城乡道路，红灯笼沿街挂起，远处有车站和村庄，航拍视角

## 玩法内容（已经做好）

9 件过年大事，任务链：
1. 回家（火车站取票→候车厅）
2. 贴春联（大门→春联）
3. 办年货（年货摊→灯笼）
4. 包饺子（面团→锅）
5. 年夜饭（饭桌→迎门）
6. 拜年收红包（长辈→小孩）
7. 逛庙会（舞狮→糖画摊）
8. 放烟花（烟花→夜空）
9. 走亲访友（邻居→灯笼）

完成得红包，可生成「我的过年足迹」分享图。

## 上微信小游戏

这个原型验证玩法后，可以复用 `minigame/` 的适配层做成春节限定小游戏。春节档期的关键是**分享足迹图**和**拜年互动**，注意不要做「分享得红包」诱导分享。
