const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const http = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function request(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: reqPath },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode, headers: res.headers, body });
        });
      }
    );
    req.on('error', reject);
  });
}

async function waitForServer(port) {
  for (let i = 0; i < 30; i += 1) {
    try {
      await request(port, '/');
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  throw new Error('Servidor PHP de teste não respondeu a tempo');
}

test('Integração HTTP local com router.php para /parceiros', async (t) => {
  const port = await getFreePort();
  const proc = spawn('php', ['-S', `127.0.0.1:${port}`, 'router.php'], {
    cwd: ROOT,
    stdio: 'ignore',
  });

  t.after(() => {
    if (!proc.killed) proc.kill();
  });

  await waitForServer(port);

  const pageRes = await request(port, '/parceiros');
  assert.equal(pageRes.status, 200);
  assert.match(pageRes.headers['content-type'] || '', /text\/html/);
  assert.match(pageRes.body, /Nossos Parceiros/);

  const redirectRes = await request(port, '/parceiros.html');
  assert.equal(redirectRes.status, 301);
  assert.equal(redirectRes.headers.location, '/parceiros');

  for (const asset of ['/css/parceiros.css', '/js/parceiros-data.js', '/js/parceiros.js']) {
    const assetRes = await request(port, asset);
    assert.equal(assetRes.status, 200, `Asset falhou: ${asset}`);
  }

  const privateRes = await request(port, '/tests/parceiros-data.test.js');
  assert.equal(privateRes.status, 404);
});
