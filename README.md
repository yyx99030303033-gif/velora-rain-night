# VELORA · 雨夜粉紫超跑

基于 **Three.js + WebGPU + TSL** 的雨夜街区驾驶 Demo：雨夜代客送车、氮气冲刺、车漆工坊改色。

> 原作与技术参考：[Threejs-Punk](https://github.com/ektogamat/threejs-conference)（Anderson Mancini / Sunag），代码 MIT。

![preview](source/public/preview.jpg)

## 快速开始

需要 Node.js 18+ 和支持 WebGPU 的 Chrome / Edge。

- **直接玩**：双击 `启动游戏.bat`（Windows）/ `启动游戏.command`（macOS）/ `启动游戏.sh`（Linux），本地服务器起在 http://127.0.0.1:8123 并自动打开浏览器。
- **本地开发**：

```bash
cd source
npm ci
npm run dev      # 开发服务器
npm run build    # 构建到根目录 dist/
npm test         # 33 项测试
```

## 玩法

扮演雨夜代客司机：把粉紫超跑从酒店送到 NOCTE 车行，途中可驶入 VELORA 车漆工坊改色、用氮气冲刺，停稳交付结算星级，再接下一单。

完整说明见 [游戏介绍.md](游戏介绍.md) 和 [先看这里.md](先看这里.md)。

## 目录

```
.
├── dist/                  # 已构建的游戏（启动脚本跑这个）
├── source/                # 源码（Vite + Three.js + TSL）
│   ├── src/               #   应用代码
│   ├── public/            #   素材（模型 / 贴图 / 音频 / 视频）
│   ├── tests/             #   33 项测试
│   └── docs/              #   技术文档
├── tools/serve.mjs        # 本地静态服务器
└── 启动游戏.bat / .command / .sh
```

## 版权与许可（分层）

本项目包含不同来源的内容，版权分层如下：

| 部分 | 许可 |
|---|---|
| 代码 | MIT（© Anderson Mancini / Sunag，见 `source/LICENSE`；本人玩法改动 © Raya，MIT） |
| Hi3D 车辆 / 人物资产 | © Raya，**禁止商业使用** |
| `public/` 其他素材 | 来源与授权见 `source/ASSET_SOURCES.md`，不因代码 MIT 自动获授权 |

详见 [OPEN_SOURCE.md](OPEN_SOURCE.md) 与 [source/ASSET_SOURCES.md](source/ASSET_SOURCES.md)。
