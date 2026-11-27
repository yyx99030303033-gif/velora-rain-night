import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', 'dist');
const noOpen = process.argv.includes('--no-open');

const MIME = {
 '.html': 'text/html; charset=utf-8',
 '.js': 'text/javascript; charset=utf-8',
 '.mjs': 'text/javascript; charset=utf-8',
 '.css': 'text/css; charset=utf-8',
 '.json': 'application/json; charset=utf-8',
 '.wasm': 'application/wasm',
 '.glb': 'model/gltf-binary',
 '.gltf': 'model/gltf+json',
 '.bin': 'application/octet-stream',
 '.hdr': 'application/octet-stream',
 '.png': 'image/png',
 '.jpg': 'image/jpeg',
 '.jpeg': 'image/jpeg',
 '.webp': 'image/webp',
 '.svg': 'image/svg+xml',
 '.mp3': 'audio/mpeg',
 '.mp4': 'video/mp4',
 '.webm': 'video/webm',
 '.woff2': 'font/woff2',
 '.woff': 'font/woff',
 '.ttf': 'font/ttf',
 '.ktx2': 'image/ktx2',
 '.ico': 'image/x-icon',
};

function openBrowser(url) {
 try {
  const [cmd, args] =
   process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin'
     ? ['open', [url]]
     : ['xdg-open', [url]];
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  child.unref();
 } catch {}
}

const server = http.createServer((req, res) => {
 try {
  const raw = decodeURIComponent((req.url || '/').split('?')[0]);
  let rel = path.normalize(raw).replace(/^([/\\])+/, '');
  let file = path.join(root, rel);
  if (!file.startsWith(root + path.sep) && file !== root) {
   res.writeHead(403); res.end('Forbidden'); return;
  }
  let stat;
  try { stat = fs.statSync(file); }
  catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
  if (stat.isDirectory()) {
   file = path.join(file, 'index.html');
   try { stat = fs.statSync(file); }
   catch { res.writeHead(404); res.end('Not found'); return; }
  }
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const size = stat.size;
  res.setHeader('Content-Type', type);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', path.extname(file) === '.html' ? 'no-store' : 'public, max-age=3600');

  const range = req.headers.range;
  if (range) {
   const m = /^bytes=(\d*)-(\d*)$/.exec(range);
   if (m) {
    let start = m[1] ? Number(m[1]) : 0;
    let end = m[2] ? Number(m[2]) : size - 1;
    if (!m[1] && m[2]) { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    if (start > end || start >= size) {
     res.writeHead(416, { 'Content-Range': `bytes */${size}` }); res.end(); return;
    }
    end = Math.min(end, size - 1);
    res.writeHead(206, {
     'Content-Range': `bytes ${start}-${end}/${size}`,
     'Content-Length': String(end - start + 1),
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(res); return;
   }
  }
  res.writeHead(200, { 'Content-Length': String(size) });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(file).pipe(res);
 } catch {
  res.writeHead(500); res.end('Server error');
 }
});

let port = Number(process.env.PORT) || 8123;
function listen() {
 server.listen(port, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log(`\n  VELORA · local server\n  ${url}\n  Close this window or press Ctrl+C to stop.\n`);
  if (!noOpen) openBrowser(url);
 });
}
server.on('error', (err) => {
 if (err.code === 'EADDRINUSE' && port < 8140) { port += 1; setTimeout(listen, 80); }
 else { console.error(err.message); process.exit(1); }
});
listen();
