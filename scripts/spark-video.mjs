#!/usr/bin/env node
/**
 * Runs Spark's video engine on this computer, for Claude. Node 22 or later, no packages.
 *
 *   SPARK_TICKET=... node spark-video.mjs --project ID clips one.mp4 two.mov [--words words.json]
 *   SPARK_TICKET=... node spark-video.mjs --project ID reference
 *   SPARK_TICKET=... node spark-video.mjs --project ID stills [--at 0.5,3,7.2] [--out folder]
 *   SPARK_TICKET=... node spark-video.mjs --project ID export --out video.mp4
 *   SPARK_TICKET=... node spark-video.mjs --project ID finished video.mp4 [--words words.json]
 *
 * It starts the installed Chrome or Edge without a window and with an empty
 * profile of its own, opens Spark's worker page there, and hands it the files
 * named above and nothing else. Your own browser, its profile and its sign-ins
 * are never touched. The ticket comes from Spark (start_local_work), works once
 * and only for this project. Clips stay on this computer; Spark gets small
 * pictures of them, and a finished video that is to be posted. Where each clip
 * lies is noted in ~/.sparkposts. The browser and its profile are always
 * removed at the end.
 *
 * Prints one JSON object: { ok: true, ... } or { ok: false, error }.
 */
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, delimiter, dirname, join, resolve } from 'node:path';

const SPARK = 'https://www.sparkposts.ai';
const TASKS = ['clips', 'reference', 'stills', 'export', 'finished'];
const START_MS = 60_000, STALL_MS = 4 * 60_000, ALL_MS = 40 * 60_000;

class Plain extends Error {}
const stop = message => { throw new Plain(message); };
const wait = ms => new Promise(r => setTimeout(r, ms));

function readArgs(argv) {
  const named = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const name = /^--(project|out|words|at|origin)$/.exec(argv[i])?.[1];
    if (name) { if (argv[i + 1] === undefined) stop(`--${name} needs a value.`); named[name] = argv[++i]; }
    else if (argv[i].startsWith('--')) stop(`${argv[i]} is not known.`);
    else rest.push(argv[i]);
  }
  const [task, ...files] = rest;
  if (!TASKS.includes(task)) stop(`Say what to do: ${TASKS.join(', ')}.`);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(named.project ?? '')) stop('--project needs the project id.');
  if (!['clips', 'finished'].includes(task) && files.length) stop('Only clips and finished take files.');
  if (task === 'clips' && !files.length) stop('Name the files to add.');
  if (task === 'finished' && files.length !== 1) stop('Name the one finished video.');
  if (task === 'export' && !named.out) stop('--out needs the name of the finished video.');
  return { task, files, ...named };
}

/** Only Spark itself, or a Spark that runs on this computer. */
function originOf(given) {
  if (given === undefined) return SPARK;
  let url = null;
  try { url = new URL(given); } catch { /* said below */ }
  const here = url?.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!url || url.username || url.password || (url.origin !== SPARK && !here)) stop(`This only works with ${SPARK}.`);
  return url.origin;
}

function browser() {
  const { env, platform } = process, found = [];
  if (platform === 'darwin') for (const root of ['/Applications', join(homedir(), 'Applications')]) for (const app of ['Google Chrome', 'Microsoft Edge']) found.push(join(root, `${app}.app`, 'Contents', 'MacOS', app));
  else if (platform === 'win32') for (const root of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean)) found.push(join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
  else for (const name of ['google-chrome', 'google-chrome-stable', 'microsoft-edge', 'microsoft-edge-stable', 'chromium', 'chromium-browser']) for (const dir of (env.PATH ?? '').split(delimiter).filter(Boolean)) found.push(join(dir, name));
  return found.find(p => existsSync(p)) ?? stop('Google Chrome or Microsoft Edge is needed and was not found. Install one, or edit with your own tools and send the finished file with upload_video.');
}

const isFile = path => { try { return statSync(path).isFile(); } catch { return false; } };
const inFull = path => resolve(path.startsWith('~/') ? join(homedir(), path.slice(2)) : path);

/** Where the clips of a project lie on this computer. */
const book = project => join(homedir(), '.sparkposts', `${project}.json`);
function readBook(project) { try { const b = JSON.parse(readFileSync(book(project), 'utf8')); return b && typeof b === 'object' ? b : {}; } catch { return {}; } }

/** A browser of our own, spoken to through a pipe: no port is opened that another program could use. */
class Own {
  constructor(path) {
    this.profile = mkdtempSync(join(tmpdir(), 'spark-video-'));
    this.waiting = new Map(); this.events = new Set(); this.count = 0;
    this.child = spawn(path, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${this.profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--mute-audio', '--use-mock-keychain', '--password-store=basic', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
    this.gone = new Promise(r => { this.child.once('exit', r); this.child.once('error', r); });
    void this.gone.then(() => { this.over = true; for (const { no } of this.waiting.values()) no(new Plain('The browser closed before the work was done.')); this.waiting.clear(); });
    this.child.stdio[3].on('error', () => {}); this.child.stdio[4].on('error', () => {});
    let rest = [];
    this.child.stdio[4].on('data', piece => {
      for (let end; (end = piece.indexOf(0)) >= 0; piece = piece.subarray(end + 1)) { const text = Buffer.concat([...rest, piece.subarray(0, end)]).toString('utf8'); rest = []; this.hear(JSON.parse(text)); }
      if (piece.length) rest.push(piece);
    });
  }
  hear(m) {
    if (!m.id) { for (const listen of this.events) listen(m); return; }
    const to = this.waiting.get(m.id); this.waiting.delete(m.id);
    if (to) { if (m.error) to.no(new Error(`${to.method}: ${m.error.message}`)); else to.yes(m.result); }
  }
  send(method, params = {}, sessionId = undefined) {
    if (this.over) return Promise.reject(new Plain('The browser could not be started.'));
    return new Promise((yes, no) => { const id = ++this.count; this.waiting.set(id, { yes, no, method }); this.child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`); });
  }
  async close() {
    this.send('Browser.close').catch(() => {});
    await Promise.race([this.gone, wait(3000)]);
    if (!this.over) { this.child.kill('SIGKILL'); await Promise.race([this.gone, wait(3000)]); }
    // Its helpers may still write for a moment.
    for (let i = 0; i < 40; i++) { try { rmSync(this.profile, { recursive: true, force: true }); return; } catch { await wait(250); } }
  }
}

async function openWorker(own, origin) {
  const { targetId } = await own.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await own.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => own.send(method, params, sessionId);
  const run = async expression => {
    const { result, exceptionDetails } = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? 'The page failed.');
    return result.value;
  };
  const { errorText } = await page('Page.navigate', { url: `${origin}/worker` });
  if (errorText) stop('Spark could not be reached. Check the internet connection.');
  for (const end = Date.now() + START_MS; ;) {
    // Nothing is handed to any other page, whatever it was sent on to.
    const at = await run('({ origin: location.origin, path: location.pathname, ready: !!window.sparkWorker })').catch(() => null);
    if (at?.ready && at.origin === origin && at.path === '/worker') break;
    if (Date.now() > end) stop('Spark did not open here. Try again in a minute.');
    await wait(150);
  }
  /** The page answers { ok, value } or { ok, error }. */
  const ask = async (what, given) => { const said = await run(`window.sparkWorker.${what}(${JSON.stringify(given)})`); return said?.ok ? said.value : stop(said?.error ?? 'Something went wrong.'); };
  return { page, run, ask };
}

/** The answer of `job`, unless nothing moves for a long time. */
async function watched(job, run) {
  let last = '', moved = Date.now(), over = false;
  const begun = moved, watch = (async () => {
    while (!over) {
      await wait(1000);
      const now = JSON.stringify(await Promise.race([run('window.sparkWorker?.progress()').catch(() => null), wait(5000)]));
      if (now !== last && now) { last = now; moved = Date.now(); }
      if (Date.now() - moved > STALL_MS || Date.now() - begun > ALL_MS) stop('This took too long and was stopped. Try again, with fewer or shorter clips.');
    }
  })();
  try { return await Promise.race([job, watch]); } finally { over = true; }
}

function readWords(path, files) {
  if (!path) return undefined;
  let all;
  try { all = JSON.parse(readFileSync(inFull(path), 'utf8')); } catch { stop('The words file could not be read. It is JSON: { "clip.mp4": [{ "word": "Hi", "start": 0.1, "end": 0.4 }] }'); }
  return files.map(f => { const said = all?.[f] ?? all?.[basename(f)]; return Array.isArray(said) ? said.map(({ word, start, end }) => ({ word, start, end })) : null; });
}

async function work({ task, files, project, out, words, at, origin: given }, begin) {
  const origin = originOf(given), ticket = process.env.SPARK_TICKET ?? '';
  if (!/^[A-Za-z0-9]{40}$/.test(ticket)) stop('SPARK_TICKET is missing. Claude gets one from Spark with start_local_work.');
  const moments = at === undefined ? undefined : at.split(',').map(Number);
  if (moments?.some(n => !Number.isFinite(n) || n < 0) || moments?.length > 8) stop('--at takes up to 8 seconds, like 0.5,3,7.2.');
  let paths = files.map(inFull);
  const missing = paths.filter(p => !isFile(p));
  if (missing.length) stop(`There is no such file: ${missing.join(', ')}`);
  const said = readWords(words, paths), target = out && inFull(out);
  if (task === 'export' && !/\.mp4$/i.test(target)) stop('--out has to end in .mp4.');

  const own = begin(new Own(browser())), { page, run, ask } = await openWorker(own, origin);
  const { task: allowed, needs } = await ask('open', ticket);
  if (allowed !== task) stop(`This ticket is for "${allowed}". Get one for "${task}" with start_local_work.`);
  const drawn = task === 'stills' || task === 'export';
  if (drawn) {
    const known = readBook(project), lost = needs.filter(n => !known[n.id] || !isFile(known[n.id]));
    if (lost.length) stop(`Not found on this computer: ${lost.map(n => (known[n.id] ? `${n.name} (was ${known[n.id]})` : n.name)).join(', ')}. Add ${lost.length === 1 ? 'it' : 'them'} again from where the file is now: start_local_work with task clips, then this script with clips and the path.`);
    paths = needs.map(n => known[n.id]);
  }
  if (paths.length) {
    const { root } = await page('DOM.getDocument'), { nodeId } = await page('DOM.querySelector', { nodeId: root.nodeId, selector: '#files' });
    await page('DOM.setFileInputFiles', { nodeId, files: paths });
  }
  let saved = null;
  if (task === 'export') {
    const folder = join(own.profile, 'video');
    mkdirSync(folder);
    await own.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: folder, eventsEnabled: true });
    saved = new Promise((yes, no) => own.events.add(({ method, params }) => {
      if (method !== 'Browser.downloadProgress' || params.state === 'inProgress') return;
      if (params.state === 'completed') yes(join(folder, params.guid)); else no(new Plain('The finished video could not be saved. Is the disk full?'));
    }));
    saved.catch(() => {});
  }
  const done = await watched(ask('work', { ids: needs.map(n => n.id), at: moments, words: said }), run);
  if (done.fault) return { ok: false, error: `The edit does not run: ${done.fault.message}`, fault: done.fault };

  if (task === 'clips' || task === 'finished') {
    const known = readBook(project);
    for (const c of done.clips) known[c.id] = paths[c.file];
    mkdirSync(dirname(book(project)), { recursive: true, mode: 0o700 });
    writeFileSync(book(project), JSON.stringify(known, null, 2), { mode: 0o600 });
    return {
      ok: done.clips.length > 0, ...(done.clips.length ? {} : { error: 'No clip was added.' }), clips: done.clips.map(({ file, ...c }) => ({ ...c, file: paths[file] })),
      ...(done.failed?.length ? { failed: done.failed.map(({ file, error }) => ({ file: paths[file], error })) } : {}), ...(done.reference === undefined ? {} : { reference: done.reference ?? 'The picked video could not be measured.' }),
      next: task === 'clips' ? 'look_at_clips shows them.' : 'count_variations says how many versions it gives.',
    };
  }
  if (task === 'reference') return { ok: true, reference: done.reference, next: 'look_at_clips with include_reference shows it.' };
  if (task === 'stills') {
    const folder = target ?? join(tmpdir(), 'sparkposts', project);
    mkdirSync(folder, { recursive: true });
    return { ok: true, stills: done.stills.map(s => { const file = join(folder, `at-${s.atSec.toFixed(2)}.jpg`); writeFileSync(file, Buffer.from(s.jpeg, 'base64')); return { second: s.atSec, file }; }) };
  }
  const file = await Promise.race([saved, wait(60_000).then(() => stop('The finished video could not be saved.'))]);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(file, target);
  return {
    ok: true, file: target, ...done.video, upload_id: done.uploadId ?? null,
    next: done.uploadId ? 'It is in Spark too. Look at frames of it, open it for the user, then post_video with this upload_id.'
      : done.uploadProblem ? `It was not sent to Spark: ${done.uploadProblem} To post it, use upload_video.` : 'Posting by assistants is not on for this account, so it was only saved here.',
  };
}

let own = null, closing = null;
const close = () => (closing ??= own?.close() ?? Promise.resolve());
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(signal, () => void close().then(() => process.exit(code)));

let answer;
try { answer = await work(readArgs(process.argv.slice(2)), made => (own = made)); }
catch (e) { answer = { ok: false, error: e instanceof Plain ? e.message : `Something went wrong in the browser: ${e instanceof Error ? e.message.split('\n')[0] : 'unknown'}` }; }
await close();
process.stdout.write(`${JSON.stringify(answer, null, 2)}\n`, () => process.exit(answer.ok ? 0 : 1));
