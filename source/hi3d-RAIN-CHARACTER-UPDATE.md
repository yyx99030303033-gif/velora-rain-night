# 雨夜街区与人物接入 · 2026-11-22

实际工程：用户现有 threejs-conference。入口 `http://127.0.0.1:5175/?miami`，启动 `npm run dev:coast`。原作者 `?original` 与历史海滨分支保留；没有公开部署。

## 本轮完成

- 对照原版 createWorld、createGround、collisionRain、cyberpunkLook、scene 灯光接线和技术文档，继续使用同一 WebGPU/TSL 渲染器与单一循环。
- 修正建筑底色与夜间照明双重压暗；调整冷色天空、冷暖光源、雾深度、MRT 霓虹辉光。保留现有建筑、车库和霓虹设计。
- 沥青仍使用原作者手动平面反射，粗糙区/积水区重新分配，反射降扭曲；墙面、金属、人行道增加世界坐标湿润变化。未加入 SSR。
- 粉紫车漆以颜料近似压缩贴图中的固定明暗，保留粉/紫面板识别；清漆、粗糙度与金属度收敛，新增随车移动的路面车灯。不是重烘干净 albedo，也未修改车辆原件。
- 已有角色接入第三人称：WASD 行走、Shift 跑步、Idle/Walk/Run 混合，按移动速度匹配步频，转身阻尼。步行控制相机只负责角色位置和碰撞，渲染相机独立跟随与避障。
- E 上车立即隐藏人物并自动启动；停车按 E 在安全位置下车恢复人物。车库换漆、圆形小地图、黄色导航、送车任务、Shift 氮气和音频生命周期保留。
- 邻近点光源池、半/四分辨率辉光、隔帧平面反射、原项目自适应 DPR；低帧率时不再简单丢弃 50 ms 之后的全部移动时间。

## 文件

修改：`src/miami/hi3d-main.js`、`hi3d-world.js`、`hi3d-weather.js`、`hi3d-post.js`、`hi3d-paint.js`。

新增：`src/miami/hi3d-character.js`、`hi3d-rain-finish.js`；`public/models/character/hi3d-urban-runner-street-14.glb` 与动作许可文本。

人物登记版本：`hi3d-都市行者_2.glb`。18 万三角面、23 骨骼、Idle/Walk/Run、米制。街区用 GLB 与登记文件同源；可编辑工程 `exports/character/hi3d-urban-runner-street-14.blend`，贴图打包。

检查点：`exports/miami/hi3d-before-rain-character-13.zip`，包含实施前现有修改、未跟踪源码/资源与 git diff。工作分支 `hi3d/rain-character-20261122`，没有 reset 或覆盖下载原件。

## 验证

- `npm test`：26/26 通过，车辆物理、导航、任务、车库、车漆、氮气规则。
- `npm run build`：通过，最终构建 4.63 秒；保留 Three.js 大 chunk 的体积提示。
- Chrome WebGPU、本地 HTTP、禁用缓存：80 条本地响应，0 脚本异常、0 失败请求、0 远程依赖。实际运行使用了 GLB 内嵌贴图和三个动画；车库与任务交互也已触发。
- 本轮 18 项浏览器检查通过：键盘走跑待机、E 上下车/自动启动、墙体碰撞、失焦清输入、氮气与松键熄火、车库驶入/改色取消/下车、任务交付。
- 酒店附近步行靠近与上车、短段驾驶使用真实按键。墙体、车库入口和任务停车位使用明示测试起点；不宣称完成全地图连续实驾或所有墙面的碰撞验收。
- 性能短样本：1440×900，DPR 0.85，酒店起点约 22.8 FPS。不是全地图/所有设备性能保证，尚未达到稳定 60 FPS。
- 自动测试结束已挂起音频、退出到空白页，不保留后台雨声。开发服务继续运行。

## 真实浏览器截图

- [第三人称与街角](screenshots/hi3d-rain-street-character-13.png)
- [跑步](screenshots/hi3d-character-running-13.png)
- [跟车](screenshots/hi3d-rain-car-follow-13.png)
- [车库](screenshots/hi3d-rain-garage-13.png)
- [对街立面](screenshots/hi3d-rain-opposite-quarter-13.png)

## 剩余限制

- 人物几何、绑定和动画复用上一版。曾试修局部权重，但数值结果变差，实验版未接入。最终材质版只改非金属布料显示；旧版全帧检查的限制仍适用：Walk 最多 1 个、Run 最多 4 个细长面触发拉伸判据，不能称最终蒙皮已全部通过。
- 未增加面部/手指动画、坐姿、开门、衣物物理或楼梯脚锁。当前仅单个可控角色，没有 NPC 系统。
- 车辆原始重建表面仍有几何噪声，材质调整不能消除所有凹凸。没有新增/冒用 UV1，也未把原车专用雨珠材质套满轮胎灯具。
- 建筑仍是现有模块与立面资产，未替换为影视级扫描资产；远景和反射分辨率有预算限制。

## 来源与授权

保留 Anderson Mancini、Sunag 和原项目 LICENSE。角色外观源于先前已生成 Hi3D 模型，商业使用与再分发依服务条款核实。动作来自 Quaternius Universal Animation Library Standard（CC0），许可文本随包保留。

湿地纹理、天空噪声等继续来自原仓库；代码 MIT 不自动覆盖美术资产。当前仅本地开发，未公开发布整个 public 目录。
