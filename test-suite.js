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

  if (!t1.raw.includes('Barta AI') && !t1.raw.includes('openAiModalBtn')) {
    console.log('✅ PASS: Barta AI removed from index.html');
    passed++;
  } else {
    console.error('❌ FAIL: Barta AI still present in index.html');
    failed++;
  }

  const t4 = await request('GET', '/js/barta-features.js');
  if (t4.status === 200 && t4.raw.includes('openAccountSettingsModal')) {
    console.log('✅ PASS: barta-features.js served');
    passed++;
  } else {
    console.error('❌ FAIL: barta-features.js', t4.status);
    failed++;
  }

  const t5 = await new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: 3000, path: '/downloads/Barta-Chat.apk', method: 'HEAD' }, res => {
      resolve({ status: res.statusCode, headers: res.headers });
    });
    req.on('error', reject);
    req.end();
  });
  if (t5.status === 200 && t5.headers['content-type'] === 'application/vnd.android.package-archive') {
    console.log('✅ PASS: Barta-Chat.apk served for direct download');
    passed++;
  } else {
    console.error('❌ FAIL: Barta-Chat.apk HEAD', t5);
    failed++;
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
