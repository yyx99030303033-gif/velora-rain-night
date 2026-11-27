# VELORA · 雨夜街区

一个基于 **Three.js + WebGPU** 的雨夜街区场景 Demo：粉色超跑、街头跑者、送车委托玩法、车漆工坊改色。

## 玩法

- 点击左上角任务卡接取送车委托，沿小地图黄色路线前往目的地。
- 把车摆正停稳在黄色框内，点击「下车并完成交车」（或先按 E 下车，再点「完成交车」）。
- 把车驶入 VELORA 车漆工坊，停稳后自动打开改色面板，可预览颜色 / 金属度 / 清漆并保留或取消。
- 改色预设保存在当前浏览器本地，换电脑不自动同步。

## 操作

| 按键 | 功能 |
| --- | --- |
| WASD | 步行 / 驾驶 |
| Shift（步行） | 跑步 |
| E | 上车 / 下车 |
| W + Shift（驾驶中） | 氮气推进 |
| S（驾驶中） | 制动 / 倒车 |
| L | 车前灯 |
| H | 喇叭 |
| M | 静音 / 声音 |
| Esc | 暂停 / 声音开关 / 回酒店重置 |

## 如何运行

需要 **Node.js 18+**（无需安装 Hi3D 或其他依赖，资源均在本仓库内，运行时无需联网）。

```bash
node hi3d-server.mjs
```

Windows 也可以直接双击 `hi3d-start.cmd`。启动后按提示打开浏览器地址（默认 http://127.0.0.1:5187）。

## 电脑要求

- 支持 **WebGPU** 的显卡、较新驱动，以及最新版 Chrome / Edge。
- 浏览器需开启「使用图形加速」。
- 本版没有 WebGL 兼容渲染；集成显卡可能较慢，可缩小窗口。

## 目录结构

```
.
├── game/                      # 游戏入口、打包脚本与全部资产
│   ├── hi3d-rain-night.html   # 入口页
│   ├── hi3d-help.html         # 帮助与操作说明
│   ├── assets/                # 打包后的 JS / CSS
│   ├── models/                # 车辆、人物模型（GLB）
│   ├── miami/                 # 街区场景资产
│   └── textures/              # 湿地、水花等纹理
├── hi3d-server.mjs            # 本地静态服务器（Node）
├── hi3d-start.cmd             # Windows 一键启动脚本
├── licenses/                  # 第三方库许可（MIT / CC0）
└── hi3d-asset-notices.txt     # 资产来源与许可说明
```

## 著作权与许可

© 2026 **Raya**。本项目中的代码、场景、模型与美术资产，著作权归 Raya 所有，保留所有权利。

采用 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/legalcode) 许可：

- ✅ 允许分享、复制、传播与改编
- ⚠️ 必须署名（保留 Raya 与来源链接）
- ❌ **禁止商业使用**

第三方依赖遵循各自许可：原技术项目 [threejs-conference](https://github.com/ektogamat/threejs-conference)（MIT）、Three.js（MIT）、three-mesh-bvh（MIT）、Quaternius 动画库（CC0）。详见 `licenses/` 与 `hi3d-asset-notices.txt`。

## 已知范围

- 保留现有角色动作、粉紫车辆、街区与玩法，不是完整开放世界游戏。
- 人物局部动画仍可能有细小拉伸，车辆重建曲面仍有几何噪声。
- 本仓库为可运行的打包产物（游戏逻辑为压缩后的 bundle），不含可读源码工程。
