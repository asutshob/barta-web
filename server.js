const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const t = line.trim();
    if (t && !t.startsWith('#')) {
      const idx = t.indexOf('=');
      if (idx > -1) {
        const k = t.substring(0, idx).trim();
        let v = t.substring(idx + 1).trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1);
        }
        if (!(k in process.env)) process.env[k] = v;
      }
    }
  });
}

const aiHandler = require('./api/ai');
const PORT = parseInt(process.env.PORT || '3000', 10);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.apk': 'application/vnd.android.package-archive'
};

function createResponseAdapter(rawRes) {
  return {
    statusCode: 200,
    setHeader(k, v) { rawRes.setHeader(k, v); },
    status(code) { this.statusCode = code; rawRes.statusCode = code; return this; },
    json(data) {
      rawRes.setHeader('Content-Type', 'application/json; charset=UTF-8');
      rawRes.statusCode = this.statusCode;
      rawRes.end(JSON.stringify(data));
    },
    send(data) { rawRes.statusCode = this.statusCode; rawRes.end(data); },
    end(data) { rawRes.statusCode = this.statusCode; rawRes.end(data); }
  };
}

const server = http.createServer((rawReq, rawRes) => {
  const parsed = new URL(rawReq.url, `http://${rawReq.headers.host || '127.0.0.1'}`);
  const pathname = parsed.pathname;
  const res = createResponseAdapter(rawRes);

  let bodyBuffer = '';
  rawReq.on('data', chunk => { bodyBuffer += chunk; });
  rawReq.on('end', async () => {
    rawReq.body = bodyBuffer;
    if (bodyBuffer && (rawReq.headers['content-type'] || '').includes('application/json')) {
      try { rawReq.body = JSON.parse(bodyBuffer); } catch (e) { /* keep raw */ }
    }

    if (pathname === '/api/ai') {
      return aiHandler(rawReq, res);
    }

    const reqPath = pathname === '/' ? '/index.html' : pathname;
    const safePath = path.normalize(path.join(PUBLIC_DIR, reqPath));
    if (!safePath.startsWith(PUBLIC_DIR)) {
      return res.status(403).send('Forbidden');
    }

    fs.stat(safePath, (err, stats) => {
      if (err || !stats.isFile()) {
        const idx = path.join(PUBLIC_DIR, 'index.html');
        if (fs.existsSync(idx)) {
          rawRes.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
          return fs.createReadStream(idx).pipe(rawRes);
        }
        return res.status(404).send('Not Found');
      }
      const ext = path.extname(safePath).toLowerCase();
      const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream', 'Content-Length': stats.size };
      if (ext === '.apk') {
        headers['Content-Disposition'] = `attachment; filename="${path.basename(safePath)}"`;
      }
      rawRes.writeHead(200, headers);
      fs.createReadStream(safePath).pipe(rawRes);
    });
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Barta Web running at http://localhost:${PORT}`);
});
