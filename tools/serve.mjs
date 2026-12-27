// Local server that behaves like GitHub Pages: same base path, 404.html fallback.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
import { BASE } from '../src/js/route.js';

const port = Number(process.env.PORT || 8097);
const dist = new URL('../dist/', import.meta.url);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  let file = path.startsWith(BASE) ? path.slice(BASE.length) : '404.html';
  if (file === '' || file.endsWith('/')) file += 'index.html';
  try {
    const body = await readFile(new URL(file, dist));
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': types['.html'] }).end(await readFile(new URL('404.html', dist)));
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}${BASE}`));
