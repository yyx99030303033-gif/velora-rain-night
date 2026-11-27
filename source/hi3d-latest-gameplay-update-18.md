# 交车流程与前灯修复 · 18

本地工程已更新。本轮按要求没有制作 ZIP 或更新便携包，也未公开部署。

## 修改

原交车确认要求先下车熄火，车内停稳时按钮仍禁用，接近车位时导航仍可能让用户继续转弯。现在停车确认只检查整车入框、朝向与停稳；确认后按钮显示“下车并完成交车”，点击时调用原安全下车逻辑，成功下车熄火后才结算。车侧无空间、仍在移动、车身在框外或角色距离太远时均不会交付。按 E 下车后再点击交车的原流程仍可使用，防止重复结算。

交付框与判定统一为 5.4×10.4 米，仍在同一道路内；补全四边标线和未完全入框的提示。到位时显示明确的交付入口。

前灯增加实际白色近光照明：两盏始终存在的聚光灯与软光斑纹理，照亮 PBR 路面，位置和目标均跟随车身。上车自动亮，L 开关，灯罩同步显示白光；下车熄火后关闭。室内降低强度；不增加阴影通道、第二渲染循环或 SSR，保留原霓虹照明和车库预热。

## 文件（相对用户工程根目录）

- src/miami/hi3d-main.js
- src/miami/hi3d-delivery.js
- src/miami/hi3d-delivery-state.js
- src/miami/hi3d-district.json
- src/miami/hi3d-rain-finish.js
- src/miami/hi3d-headlights.js（新增）
- src/world/car/hi3d-pinkHypercarMaterials.js
- tests/hi3d-delivery.test.js
- tests/hi3d-headlights.test.js（新增）

修改前文件保存在本任务目录 before/，本轮代码副本在 source/；未重置仓库或覆盖模型原件。

## 验证

- npm test：34/34 通过。
- npm run build：通过，Vite 6.59 秒，保留既有大 chunk 提示。
- 本地 HTTP 的 ?miami 最终入口，真实 Chrome/WebGPU，1440×900，禁用缓存和 Service Worker，15 项浏览器检查全部通过。
- 使用实际 W/S 按键从车位前方驶入并制动，确认时车在 (95.50, 9.34)，发动机仍在运转，按钮可用；点击后安全下车并完成交车。
- 再次验证 E 下车后点击交付；两种入口均成功。
- 全部 14 个运行资产加载使用，无远程资源、失败请求或脚本错误。
- 同一位置开/关灯实机截图对照：前方道路区域 [480, 370, 980, 445] 的显示亮度均值 14.4 → 26.3。这只是截图的显示亮度比较，不是照度计或真实流明测量。
- 验收结束挂起音频并离开测试页，避免后台雨声。

真实截图：hi3d-delivery-ready-18.png、hi3d-delivery-complete-18.png、hi3d-headlights-on-road-18.png、hi3d-headlights-off-road-18.png。
详细数据：hi3d-delivery-lights-validation-18.json、hi3d-headlight-image-check-18.json。

## 游玩

本地启动仍为 npm run dev:coast，雨夜街区入口 http://127.0.0.1:5175/?miami；旧页面请强制刷新。
先接送车任务，再将整车摆正停稳在黄色框内，点击“下车并完成交车”；也可以 E 下车再交付。
上车后 L 切换近光灯。

保留之前的车辆朝向修复和车库优化。前灯采用非阴影聚光灯控制成本；本轮没有重新开展全街区性能对照，也不代表所有设备稳定 60fps。原有素材许可状态保持不变。
