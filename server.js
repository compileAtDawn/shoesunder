import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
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

export const app = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const pathname = new URL(request.url, 'http://localhost').pathname;
  let target = resolveRequest(pathname);
  if (!target) { response.writeHead(400).end(); return; }
  try {
    if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
    const bytes = await readFile(target);
    response.writeHead(200, { 'Content-Type': mime[extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : bytes);
  } catch {
    if (/^\/(?:shoe\/[^/]+|10|25|50|100|150|deals|today|category\/[^/]+)\/?$/.test(pathname)) {
      const bytes = await readFile(resolve(root, 'index.html'));
      response.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-cache' });
      response.end(request.method === 'HEAD' ? undefined : bytes);
    } else response.writeHead(404).end('Not found');
  }
});

if (process.argv[1] && resolve(process.argv[1]) === resolve('server.js')) {
  app.listen(port, () => console.log(`ShoesUnder demo: http://localhost:${port}`));
}
