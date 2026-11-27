> 2026-11-22：雨夜街区与第三人称人物已接入，最新范围、验证和限制见 [本轮记录](hi3d-RAIN-CHARACTER-UPDATE.md)。角色外观为已有 Hi3D 生成资产；Idle/Walk/Run 源于 Quaternius Universal Animation Library Standard（CC0），许可保留于 public/models/character/hi3d-motion-license.txt。生成资产和原仓库美术仍须分别核实发布权。

> 2026-11-21 新增独立高层霓虹街角 `/?miami`；当前范围、实测、素材授权和限制见 [街角评审记录](hi3d-MIAMI-CORNER.md)。下文历史记录不代表新街角或车辆美术已通过验收。

> 2026-11-21 最新状态：当前 `/?original` 实际使用原作者雨夜街区、HDR、贴图、广告视频等，以及本轮分件粉紫车；这些美术资源不因代码 MIT 自动可再分发。原车与历史资产保留，未公开部署。当前细节与版权边界见 [车辆评审记录](hi3d-VEHICLE-REVIEW.md)。

# 素材来源与发布状态

| 素材 | 来源 | 本版使用 | 发布状态 |
|---|---|---|---|
| 原项目代码、湿地反射、步行/BVH、动态云层 | ektogamat/threejs-conference，Anderson Mancini、Sunag | 保留并复用，LICENSE 原样保留 | 代码 MIT |
| Hi3D 超跑 | 用户提供 Downloads/Hi3D_Untitled_allparts_20261121_173720.glb | 原件副本、另存优化版和运行时材质拆分 | 源图归本人，模型归 Raya（已核实 Hi3D 条款）；本仓库按非商用发布 |
| 两张设计目标图、四视图 | 用户本地设计参考 | 仅用于对照设计，没有作为场景背景或实机截图 | 未打包到网页 |
| wet-puddles-albedo/normal/roughness.jpg | 原仓库 public/textures | 地面 PBR | 具体作者/授权未明确；原仓库 README 明确美术不随代码 MIT 授权 |
| custom_noise.webp、custom_perlin.webp | 原仓库 public | 动态天空 | 具体素材授权未核实 |
| 建筑、窗户纹理、棕榈、海面、街道、天际线、标牌、启动反馈 | 本次程序生成 | 默认海滨 Demo | 没有引入第三方下载素材 |
| 原仓库其他 GLB、HDR、视频、音频 | 原仓库 public | 默认海滨场景不加载，原场景保留可对照 | 仍保留在原仓库目录；不代表有公开再分发权 |

没有公开部署。若未来发布，请先确认 Hi3D 生成资产与原仓库贴图/噪声素材授权，并清理未使用原始素材。不得将整个 public 目录当作 MIT 美术资源发布。

原项目 surfaceRain.js 中 rocksdanister/rain 来源标注保留；默认海滨本版未启用整车雨滴图。
