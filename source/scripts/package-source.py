"""Package a source handoff; never include dependencies, credentials or Git history."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import hashlib
import json
import zipfile

root = Path(__file__).resolve().parents[1]
output_dir = root.parent / 'exports'
output_dir.mkdir(exist_ok=True)
try:
    timestamp = datetime.now(ZoneInfo('Asia/Shanghai')).strftime('%Y%m%d-%H%M%S')
except Exception:
    timestamp = datetime.now().strftime('%Y%m%d-%H%M%S')
archive = output_dir / f'threejs-conference-source-{timestamp}.zip'
if archive.exists():
    raise SystemExit('Output already exists; run again with a new timestamp.')

folders = ['src', 'public', 'assets', 'design-references', 'screenshots', 'scripts', 'tests', 'docs']
root_names = {'LICENSE', 'package.json', 'package-lock.json', 'index.html', 'vite.config.js', 'vite.local.config.js', '.gitignore', '.gitattributes', 'AGENTS.md'}
files = [p for p in root.iterdir() if p.is_file() and (p.name in root_names or p.suffix.lower() == '.md')]
for folder in folders:
    files.extend(p for p in (root / folder).rglob('*') if p.is_file())
excluded_dirs = {'.git', 'node_modules', 'dist', '.tools', '__pycache__', '.cache', '.vercel', '.aws', '.codex', '.agents', '.cursor'}
def safe(p):
    relative = p.relative_to(root)
    if any(part in excluded_dirs for part in relative.parts):
        return False
    name = p.name.lower()
    return not (name.startswith('.env') or name in {'.npmrc', '.netrc', 'credentials', 'id_rsa', 'id_ed25519'} or p.suffix.lower() in {'.log', '.pem', '.key', '.p12', '.pfx', '.pyc'})
files = sorted({p for p in files if safe(p)}, key=lambda p: p.relative_to(root).as_posix())

readme = '''# 收到源码包后怎么运行

这是完整源码及本地资源交接包，不需要叠加其他增量包。
请先完整解压；不要直接双击 index.html，浏览器不能通过 file:// 正常加载此 WebGPU 项目。

## 1. 环境与首次安装

需要 Node.js 和 npm，以及支持 WebGPU 的桌面浏览器。
本次打包所在环境为 Node.js v24.16.0 / npm 11.13.0，可优先使用 Node.js 24 LTS。
首次安装需要网络访问 npm 注册表；node_modules 没有打进压缩包。

在解压后的 threejs-conference 文件夹打开终端：

```powershell
npm ci
npm run dev:coast
```

## 2. 打开正确入口

当前完整版（街区、车库、改色等）：
http://127.0.0.1:5175/?miami

原作者雨夜对照场景：
http://127.0.0.1:5175/?original

旧海滨原型：
http://127.0.0.1:5175/

不要因为启动脚本名叫 dev:coast 就以为当前完整版是海滨。
端口占用时可运行 npm run dev:coast -- --port 5176，并相应修改访问地址。
服务默认仅监听本机，接收方需要在自己的电脑解压并启动。

## 3. 基本操作与检查

WASD 步行，拖动鼠标观察；靠近车辆按 E 上车。WASD 驾驶，停稳后 E 下车。
当前版更多操作、车库与改色流程以 hi3d-DELIVERY-DEMO.md 和实际界面为准。

```powershell
npm test
npm run build
```

源码包包含 src、public、package-lock.json、配置、测试、文档、模型原件、参考图和截图。
排除了 node_modules、dist、.git、.tools、日志、环境变量与常见凭据文件。
车辆原件保存在 assets/source，运行资源在 public。
scripts 中的 Python 模型处理脚本属于离线辅助工具，正常运行网页不需要 Python。
重跑这些工具需要自行安装其依赖，.tools/python 没有打包。

## 4. 交接与授权

先阅读 AGENTS.md 和最新 hi3d-*.md；其他旧版说明及验收记录可能对应历史版本。
SOURCE-MANIFEST.json 记录包内原始文件的大小与 SHA256，可用于核对交接完整性。
不含用户浏览器保存的车漆设置、游戏进度或依赖用户电脑其他目录的安装内容。

保留 LICENSE 及原作者版权。代码 MIT 不自动覆盖模型、贴图、音频和视频。
本包用于项目交接；公开发布或商业再分发前，请查看 ASSET_SOURCES.md 并核实相关素材许可。
'''
manifest = {'format': 1, 'project': root.name, 'created': timestamp, 'files': []}
with zipfile.ZipFile(archive, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for p in files:
        raw = p.read_bytes()
        rel = p.relative_to(root).as_posix()
        z.writestr('threejs-conference/' + rel, raw)
        manifest['files'].append({'path': rel, 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()})
    z.writestr('threejs-conference/START-HERE-zh-CN.md', readme.encode('utf-8'))
    z.writestr('threejs-conference/SOURCE-MANIFEST.json', json.dumps(manifest, ensure_ascii=False, indent=2).encode('utf-8'))

with zipfile.ZipFile(archive) as z:
    bad = z.testzip()
    if bad:
        raise SystemExit('Archive CRC verification failed: ' + bad)
    required = ['src/miami/hi3d-main.js', 'src/entry.js', 'package.json', 'package-lock.json', 'public/models/pink-hypercar/hi3d-pink-hypercar-web.glb', 'LICENSE', 'START-HERE-zh-CN.md']
    for name in required:
        if 'threejs-conference/' + name not in z.namelist():
            raise SystemExit('Missing required file: ' + name)
    for entry in manifest['files']:
        raw = z.read('threejs-conference/' + entry['path'])
        if hashlib.sha256(raw).hexdigest() != entry['sha256']:
            raise SystemExit('Content verification failed: ' + entry['path'])
sha = hashlib.sha256(archive.read_bytes()).hexdigest()
checksum = archive.with_suffix('.zip.sha256')
checksum.write_text(f'{sha}  {archive.name}\n', encoding='ascii')
print(json.dumps({'archive': str(archive), 'size_mib': round(archive.stat().st_size / 1048576, 1), 'files': len(files) + 2, 'verified': True, 'checksum': str(checksum)}, ensure_ascii=False))
