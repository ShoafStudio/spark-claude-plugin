/** node --test tests/spark-video.test.mjs   (no network: Spark is a small server on this computer) */
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/spark-video.mjs', import.meta.url)), TICKET = 'x'.repeat(40);
const chrome = ['/Applications/Google Chrome.app', '/Applications/Microsoft Edge.app', '/usr/bin/google-chrome', '/usr/bin/microsoft-edge'].some(existsSync) ? false : 'needs Chrome or Edge';
const temp = mkdtempSync(join(tmpdir(), 'plugin-test-')), env = { ...process.env, HOME: temp, TMPDIR: temp, SPARK_TICKET: TICKET };
const left = () => [readdirSync(temp).filter(n => n.startsWith('spark-video-')), execFileSync('ps', ['-axo', 'command'], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(l => l.includes(`--user-data-dir=${temp}`))];
const run = (args, more = {}) => new Promise(r => execFile(process.execPath, [script, ...args], { env: { ...env, ...more } }, (e, out) => r({ code: e?.code ?? 0, ...JSON.parse(out) })));

let server, origin, page = '';
before(async () => {
  server = createServer((req, res) => {
    if (page.startsWith('http')) { res.writeHead(302, { location: page }); return res.end(); }
    res.setHeader('content-type', 'text/html'); res.end(`<input id="files" type="file" multiple><script>${page}</script>`);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); rmSync(temp, { recursive: true, force: true }); });

test('any other address is refused before a browser starts', async () => {
  for (const other of ['https://example.com', 'http://www.sparkposts.ai', 'https://sparkposts.ai.example.com', 'https://user@www.sparkposts.ai', 'http://10.0.0.1', 'file:///etc/hosts', 'nonsense']) {
    const a = await run(['--project', 'p1', '--origin', other, 'reference']);
    assert.equal(a.code, 1); assert.match(a.error, /only works with/, other);
  }
});

test('says plainly what is missing', async () => {
  assert.match((await run(['--project', 'p1', '--origin', origin, 'reference'], { SPARK_TICKET: '' })).error, /start_local_work/);
  assert.match((await run(['--project', 'p1', 'clips', '/no/such.mp4'])).error, /no such file/);
  assert.match((await run(['--project', '../p1', 'reference'])).error, /project id/);
  assert.match((await run(['--project', 'p1', 'export'])).error, /--out/);
  assert.match((await run(['--project', 'p1', 'dance'])).error, /Say what to do/);
});

test('a refused ticket, a failed job and a page that breaks leave nothing behind', { skip: chrome }, async () => {
  page = `window.sparkWorker={open:async()=>({ok:false,error:'This ticket is over.'}),progress:()=>1}`;
  assert.equal((await run(['--project', 'p1', '--origin', origin, 'reference'])).error, 'This ticket is over.');
  assert.deepEqual(left(), [[], []]);
  page = `window.sparkWorker={open:async()=>({ok:true,value:{task:'reference',needs:[]}}),progress:()=>1,work:async()=>{throw new Error('boom')}}`;
  assert.match((await run(['--project', 'p1', '--origin', origin, 'reference'])).error, /boom/);
  assert.deepEqual(left(), [[], []]);
  page = `window.sparkWorker={open:async()=>({ok:true,value:{task:'export',needs:[]}}),progress:()=>1}`;
  assert.match((await run(['--project', 'p1', '--origin', origin, 'reference'])).error, /ticket is for "export"/);
  assert.deepEqual(left(), [[], []]);
});

test('stopped half way, it takes its browser along', { skip: chrome || process.platform === 'win32' }, async () => {
  page = `window.sparkWorker={open:async()=>({ok:true,value:{task:'reference',needs:[]}}),progress:()=>1,work:()=>new Promise(()=>{})}`;
  const child = spawn(process.execPath, [script, '--project', 'p1', '--origin', origin, 'reference'], { env, stdio: 'ignore' }), over = new Promise(r => child.once('exit', r));
  for (let i = 0; i < 100 && !left()[1].length; i++) await new Promise(r => setTimeout(r, 100));
  assert.ok(left()[1].length, 'it never started');
  child.kill('SIGTERM');
  await over;
  assert.deepEqual(left(), [[], []]);
});
