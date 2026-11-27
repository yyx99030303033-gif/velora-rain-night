import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createReadStream,existsSync} from 'node:fs';
import {realpath,stat} from 'node:fs/promises';
import {spawn} from 'node:child_process';

const base=path.dirname(fileURLToPath(import.meta.url));
const root=await realpath(path.join(base,'game'));
const args=process.argv.slice(2),noOpen=args.includes('--no-open');
const portArg=args.find(v=>v.startsWith('--port='));
const preferred=portArg?Number(portArg.slice(7)):5187;
if(!Number.isInteger(preferred)||preferred<0||preferred>65535)throw Error('Invalid --port');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 try{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
  const rel=decodeURIComponent(url.pathname==='/'?'/hi3d-rain-night.html':url.pathname);
  const candidate=path.resolve(root,'.'+rel);
  if(candidate!==root&&!candidate.startsWith(root+path.sep)){res.writeHead(403);res.end('Forbidden');return;}
  const file=await realpath(candidate);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end('Forbidden');return;}
  const info=await stat(file);
  if(!info.isFile()){res.writeHead(404);res.end('Not found');return;}
  const headers={'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':info.size,'Accept-Ranges':'bytes'};
  let start=0,end=info.size-1,status=200;
  if(req.headers.range){
   const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
   if(!match||!match[1]&&!match[2]){res.writeHead(416,{'Content-Range':'bytes */'+info.size});res.end();return;}
   if(!match[1])start=Math.max(0,info.size-Number(match[2]));
   else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));}
   if(start>end||start>=info.size){res.writeHead(416,{'Content-Range':'bytes */'+info.size});res.end();return;}
   status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+info.size;headers['Content-Length']=end-start+1;
  }
  res.writeHead(status,headers);
  if(req.method==='HEAD'){res.end();return;}
  const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());req.on('aborted',()=>stream.destroy());stream.pipe(res);
 }catch(error){res.writeHead(error.code==='ENOENT'||error.code==='ENOTDIR'?404:400,{'Content-Type':'text/plain; charset=utf-8'});res.end('Resource unavailable. 请完整解压文件夹后重试。');}
});
server.on('error',error=>{
 if(error.code==='EADDRINUSE'&&preferred!==0){console.log('默认端口已占用，正在选择空闲端口…');server.listen(0,'127.0.0.1');}
 else{console.error('启动失败：',error.message);process.exitCode=1;}
});
server.on('listening',()=>{
 const url='http://127.0.0.1:'+server.address().port+'/hi3d-rain-night.html';
 console.log('\nVELORA · 雨夜街区 / Windows 便携版\n');
 console.log('游戏地址： '+url+'\n');
 console.log('请保留此窗口。结束游玩后，关闭游戏标签页并按 Ctrl+C 停止服务。');
 console.log('需要最新版 Chrome/Edge、硬件加速与 WebGPU；全部资源由本机提供。\n');
 if(noOpen)return;
 const candidates=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean).flatMap(dir=>[path.join(dir,'Google','Chrome','Application','chrome.exe'),path.join(dir,'Microsoft','Edge','Application','msedge.exe')]);
 const browser=candidates.find(existsSync);
 if(!browser){console.log('未找到 Chrome/Edge，请手动复制上方地址到支持 WebGPU 的浏览器。');return;}
 const child=spawn(browser,[url],{stdio:'ignore',windowsHide:true});child.on('error',error=>console.log('未能自动打开浏览器，请手动复制上方地址。',error.message));child.unref();
});
server.listen(preferred,'127.0.0.1');
process.on('SIGINT',()=>server.close(()=>process.exit(0)));
process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
