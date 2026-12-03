const http = require('http');

function request(method, path, payload = null) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 3000,
        path,
        method,
        headers: data
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
          : {}
      },
      res => {
        let body = '';
        res.on('data', c => (body += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(body), raw: body });
          } catch (e) {
            resolve({ status: res.statusCode, raw: body });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function run() {
  let passed = 0;
  let failed = 0;

  const t1 = await request('GET', '/');
  if (t1.status === 200 && t1.raw.includes('Barta (Chat)')) {
    console.log('✅ PASS: GET / serves Barta Web index.html');
    passed++;
  } else {
    console.error('❌ FAIL: GET /', t1.status);
    failed++;
  }

  const t2 = await request('GET', '/assets/barta_logo_circle.svg');
  if (t2.status === 200 && t2.raw.includes('<svg')) {
    console.log('✅ PASS: Official Barta SVG logo served');
    passed++;
  } else {
    console.error('❌ FAIL: SVG logo', t2.status);
    failed++;
  }

  const t3 = await request('GET', '/api/ai');
  if (t3.status === 200 && t3.body && t3.body.status === 'ok') {
    console.log('✅ PASS: GET /api/ai health check ok');
    passed++;
  } else {
    console.error('❌ FAIL: GET /api/ai', t3);
    failed++;
  }

  const t4 = await request('POST', '/api/ai', { message: 'হ্যালো কেমন আছো?' });
  if (t4.status === 200 && t4.body && typeof t4.body.reply === 'string' && t4.body.reply.length > 0) {
    console.log('✅ PASS: POST /api/ai responded in Bengali fallback/AI mode');
    passed++;
  } else {
    console.error('❌ FAIL: POST /api/ai', t4);
    failed++;
  }

  const t5 = await request('POST', '/api/ai', {});
  if (t5.status === 400) {
    console.log('✅ PASS: POST /api/ai rejects empty payload with 400');
    passed++;
  } else {
    console.error('❌ FAIL: POST /api/ai empty payload', t5);
    failed++;
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
