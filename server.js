import { createServer } from 'node:http';
import { pipeline } from 'node:stream/promises';
import { open, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { writeInformationPages } from './scripts/information-pages.js';

const root = resolve(process.env.SHOESUNDER_STATIC_ROOT || 'public');
if (root === resolve('public')) await writeInformationPages(root);
const port = Number(process.env.PORT || 3000);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };

export function resolveRequest(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  const target = resolve(root, '.' + decoded);
  if (target !== root && !target.startsWith(root + sep)) return null;
  return target;
}

async function sendFile(target, request, response) {
  if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
  const file = await open(target, 'r');
  try {
    const info = await file.stat();
    if (!info.isFile()) throw Object.assign(new Error('Not a file'), { code: 'ENOENT' });
    response.writeHead(200, {
      'Content-Type': mime[extname(target)] || 'application/octet-stream',
      'Content-Length': info.size, 'Cache-Control': 'no-cache'
    });
    if (request.method === 'HEAD') response.end();
    else await pipeline(file.createReadStream(), response);
  } finally { await file.close(); }
}

async function handleRequest(request, response) {
  if (!URL.canParse(request.url, 'http://localhost')) {
    response.writeHead(400).end();
    return;
  }
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let target = resolveRequest(pathname);
  if (!target) { response.writeHead(400).end(); return; }
  try {
    await sendFile(target, request, response);
  } catch (error) {
    if (response.headersSent || !['ENOENT', 'ENOTDIR'].includes(error.code)) throw error;
    if (pathname === '/' || /^\/(?:shoe\/[^/]+|10|25|50|100|150|deals|today|category\/[^/]+)\/?$/.test(pathname)) {
      await sendFile(resolve(root, 'index.html'), request, response);
    } else response.writeHead(404).end('Not found');
  }
}

export const app = createServer((request, response) => {
  handleRequest(request, response).catch(() => {
    if (response.destroyed) return;
    if (response.headersSent) response.destroy();
    else response.writeHead(503, { 'Cache-Control': 'no-store' }).end('Temporarily unavailable');
  });
});

if (process.argv[1] && resolve(process.argv[1]) === resolve('server.js')) {
  app.listen(port, () => console.log(`ShoesUnder demo: http://localhost:${port}`));
}
