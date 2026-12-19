# 真实素材生成指南

探索原型已支持「有图片就用图片」：把生成好的图片放到指定路径即可自动生效，缺失时回退程序化美术。路径见 `game/assets/README.md`。

## 统一风格要求

所有图片必须满足：
- **照片级真实**（photorealistic），不要卡通、不要插画、不要 3D 渲染感
- 自然光、真实材质、生活痕迹（灰尘、磨损、杂物）
- 无文字、无 logo、无水印
- 横向场景图 1920×1080；地图 2560×1440；角色立绘 512×1024 透明背景 PNG

负面提示词（负面词）：
`cartoon, illustration, anime, 3d render, painting, text, watermark, logo, oversaturated, plastic skin, distorted hands`

## 角色立绘

`characters/avatar.png`

> 中文提示词：一个普通东亚青年的全身真实照片，自然站姿，穿着朴素的橙色夹克和深色裤子，真实皮肤质感与毛孔细节，柔和自然光，纯色浅灰背景，正面半身偏全身，照片级真实，无文字

English prompt:
> Full-body photorealistic portrait of an ordinary East Asian young adult standing naturally, plain orange jacket and dark trousers, realistic skin texture with subtle pores, soft natural daylight, plain light-gray seamless background, neutral expression, no text, no watermark

要求：透明背景 PNG（生成后用抠图工具去背景）；如果拿不到透明背景，浅灰背景也可以，程序会直接贴上去。

## 八个地点

### `locations/home.jpg` — 老家院子
> 中国北方县城老房子的院子，真实生活痕迹，晾衣绳、水泥地、墙角堆放的杂物，一棵老槐树，午后阳光，照片级真实，宽幅构图，无人物特写，无文字

### `locations/school.jpg` — 学校
> 中国乡镇小学的教室和操场，旧课桌、黑板、操场旗杆，真实拍摄质感，上午自然光，有生活痕迹，照片级真实，宽幅，无文字

### `locations/factory.jpg` — 工厂
> 中国制造业工厂车间，流水线、机器、安全帽、真实工业照明与灰尘，工人远景不清晰，纪实摄影风格，照片级真实，宽幅，无文字

### `locations/office.jpg` — 写字楼
> 现代城市写字楼玻璃幕墙与内部办公区，真实商务环境，窗外城市天际线，自然光，照片级真实，宽幅，无文字

### `locations/temple.jpg` — 寺庙
> 中国传统寺庙庭院，香炉、青烟、古树、红墙，真实材质与光线，清晨薄雾，照片级真实，宽幅，无文字

### `locations/hospital.jpg` — 医院
> 真实医院走廊与候诊区，柔和顶灯、座椅、指示牌（不含可读文字），干净但有生活痕迹，照片级真实，宽幅，无文字

### `locations/road.jpg` — 马路
> 中国城市街道，斑马线、车流、行道树、自行车道，黄昏自然光，真实街拍质感，照片级真实，宽幅，无文字

### `locations/park.jpg` — 公园
> 城市社区公园，长椅、树荫、散步的人（远景虚化），午后阳光，真实自然色彩，照片级真实，宽幅，无文字

### `locations/map.jpg` — 地图背景
> 一条延伸向远方的中国城乡道路航拍或高机位照片，远处有山与城镇，道路两侧有上述地点类型的建筑，真实自然光，照片级真实，超宽幅 16:9，无文字

## 生成途径

1. **OhMyGame**（你已经在关注）：打开项目的 media canvas，选图像生成，逐条粘贴提示词；或让它批量生成并放到上述目录
2. **其它图像模型**：Midjourney / SDXL / 即梦 / 可灵 均可，按上面提示词出图
3. **版权**：AI 生成图在多数平台可商用，但请保留生成记录；若用图库照片，确认授权类型

## 放置后验证

```bash
# 直接打开
http://localhost:8080/game/explore.html
# 强制进入某场景检查图片
http://localhost:8080/game/explore.html?scene=school&hotspot=0
```

图片加载失败会自动回退到程序化场景，不会白屏。

## 下一步：从"真实"到"能玩"

真实图片只解决"看起来真"。要真正好玩，还需要：
1. 每个地点内部有**可操作的小游戏**（学校答题、工厂排线、医院分诊）
2. 角色有更细的动作与表情（走路、惊讶、疲惫）
3. 好友互访：输入好友 seed 去他的城镇旅游，比较足迹
