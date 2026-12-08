import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const targetSubdir = process.argv[2] ? path.resolve(projectRoot, process.argv[2]) : projectRoot;
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || '/').split('?')[0];
  let safePath = decodeURIComponent(rawUrl);
  if (safePath === '/' || safePath === '') {
    safePath = '/index.html';
  } else if (safePath.endsWith('/')) {
    safePath = `${safePath}index.html`;
  }

  let fullPath = path.resolve(targetSubdir, `.${safePath}`);
  if (!fullPath.startsWith(targetSubdir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  // Fallback for direct /menu.html style paths to /html/menu.html if needed
  if (!fs.existsSync(fullPath) && safePath.endsWith('.html') && !safePath.startsWith('/html/')) {
    const htmlCandidate = path.resolve(targetSubdir, `./html${safePath}`);
    if (htmlCandidate.startsWith(targetSubdir) && fs.existsSync(htmlCandidate)) {
      fullPath = htmlCandidate;
    }
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body><h1>404 — Page Not Found</h1><p><a href="/">Return to BellaVista Cafe &amp; Skybar</a></p></body></html>');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`BellaVista static server running at http://${HOST}:${PORT} (serving ${targetSubdir})`);
});
