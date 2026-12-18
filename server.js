// Runs ROOMIE as one Node server (for Railway, Render, Fly or any host that
// runs `npm start`). It serves the built web app from dist/ and the server
// code in api/ at the same paths Vercel would (/api/checkout, /api/admin/session...).
//
//   npm run build   → builds the web app into dist/
//   npm start       → starts the server on $PORT (Railway sets it)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const API = path.join(ROOT, 'api');
const PORT = Number(process.env.PORT) || 3000;

// Pages handled by the app itself (invite links, parent page, admin page).
const APP_ROUTES = [/^\/i\/[^/]+\/?$/, /^\/parent\/?$/, /^\/admin\/?$/];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
};

// API handlers, loaded once. Only plain names: files starting with _ are helpers.
const handlers = new Map();
async function apiHandler(pathname) {
  const m = pathname.match(/^\/api\/((?:admin\/)?[a-z][a-z0-9-]*)\/?$/);
  if (!m) return null;
  const file = path.join(API, `${m[1]}.js`);
  if (!fs.existsSync(file)) return null;
  if (!handlers.has(file)) handlers.set(file, (await import(pathToFileURL(file).href)).default);
  return handlers.get(file);
}

function sendFile(res, file, status = 200) {
  const ext = path.extname(file).toLowerCase();
  const name = path.basename(file);
  res.statusCode = status;
  res.setHeader('Content-Type', TYPES[ext] ?? 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (name === 'sw.js' || ext === '.html') res.setHeader('Cache-Control', 'no-cache');
  else if (file.includes(`${path.sep}_expo${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  else res.setHeader('Cache-Control', 'public, max-age=3600');
  fs.createReadStream(file).pipe(res);
}

// Maps a URL path to a file inside dist/, or null. Never leaves dist/.
function staticFile(pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const file = path.resolve(DIST, `.${rel}`);
  if (file !== DIST && !file.startsWith(DIST + path.sep)) return null;
  for (const f of [file, path.join(file, 'index.html')]) {
    try {
      if (fs.statSync(f).isFile()) return f;
    } catch {}
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://local');
  try {
    if (pathname.startsWith('/api/')) {
      const handler = await apiHandler(pathname);
      if (!handler) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ error: 'Not found' }));
      }
      return await handler(req, res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      return res.end();
    }
    if (pathname === '/healthz') return res.end('ok');
    const file = staticFile(pathname);
    if (file) return sendFile(res, file);
    if (APP_ROUTES.some((r) => r.test(pathname))) return sendFile(res, path.join(DIST, 'index.html'));
    const notFound = staticFile('/+not-found.html') ?? staticFile('/404.html');
    if (notFound) return sendFile(res, notFound, 404);
    res.statusCode = 404;
    res.end('Not found');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
    }
    res.end(JSON.stringify({ error: 'Server error' }));
  }
});

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.warn('dist/ is missing: run `npm run build` first. The API still works.');
}
server.listen(PORT, () => console.log(`ROOMIE running on port ${PORT}`));
