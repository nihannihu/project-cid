import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const CF_DIR = path.join(ROOT, 'apps', 'cloudflare');
const PORT = 18787;
const BASE_HTTP = `http://127.0.0.1:${PORT}`;
const BASE_WS = `ws://127.0.0.1:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForCluster(timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_HTTP}/api/health`);
      if (res.ok) {
        const body = await res.json();
        if (body.ok && body.architecture === 'cloudflare-3-worker') return;
      }
    } catch {
      // Wrangler / Miniflare still starting
    }
    await sleep(400);
  }
  throw new Error(`Cloudflare 3-Worker Miniflare cluster did not become ready within ${timeoutMs}ms`);
}

function connectWs(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const messages = [];
    const waiters = [];

    ws.addEventListener('message', (ev) => {
      const parsed = JSON.parse(String(ev.data));
      messages.push(parsed);
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].pred(parsed)) {
          const w = waiters.splice(i, 1)[0];
          clearTimeout(w.timer);
          w.resolve(parsed);
        }
      }
    });

    ws.addEventListener('open', () =>
      resolve({
        ws,
        waitFor(pred, label, timeoutMs = 10_000) {
          const hit = messages.find(pred);
          if (hit) return Promise.resolve(hit);
          return new Promise((res, rej) => {
            const entry = {
              pred,
              resolve: res,
              timer: setTimeout(() => {
                const idx = waiters.indexOf(entry);
                if (idx >= 0) waiters.splice(idx, 1);
                rej(new Error(`WS timeout (${label}); received: ${JSON.stringify(messages)}`));
              }, timeoutMs),
            };
            waiters.push(entry);
          });
        },
      }),
    );

    ws.addEventListener('error', (err) => reject(new Error(`WS error: ${err?.message || 'unknown'}`)));
    setTimeout(() => reject(new Error(`WS open timeout: ${url}`)), 10_000);
  });
}

function killClusterTree(child) {
  if (!child?.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        child.kill('SIGTERM');
      }
    }
  } catch {
    // Already exited
  }
}

async function run() {
  const persistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cid-cf-e2e-'));
  const child = spawn(
    'npx',
    [
      'wrangler',
      'dev',
      '-c',
      'gateway/wrangler.jsonc',
      '-c',
      'warroom/wrangler.jsonc',
      '-c',
      'leaderboard/wrangler.jsonc',
      '--ip',
      '127.0.0.1',
      '--port',
      String(PORT),
      '--inspector-port',
      '0',
      '--persist-to',
      persistDir,
    ],
    {
      cwd: CF_DIR,
      detached: process.platform !== 'win32',
      shell: process.platform === 'win32',
      env: { ...process.env, CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  let logs = '';
  child.stdout.on('data', (d) => (logs += d.toString()));
  child.stderr.on('data', (d) => (logs += d.toString()));

  try {
    await waitForCluster();

    // 1. Gateway Static Assets -> SPA
    const idxRes = await fetch(`${BASE_HTTP}/`);
    assert.equal(idxRes.status, 200);
    assert.match(await idxRes.text(), /<div id="root"><\/div>/);

    // 2. Gateway -> Service Binding -> Leaderboard Worker -> D1
    const hJson = await (await fetch(`${BASE_HTTP}/api/health`)).json();
    assert.equal(hJson.ok, true);
    assert.equal(hJson.architecture, 'cloudflare-3-worker');
    assert.equal(typeof hJson.totalRuns, 'number');

    const lb1 = await (await fetch(`${BASE_HTTP}/api/leaderboard`)).json();
    assert.equal(lb1.ok, true);
    assert.ok(Array.isArray(lb1.runs));
    assert.ok(!lb1.runs.some((r) => String(r.id).startsWith('seed-')));

    const sub = await (
      await fetch(`${BASE_HTTP}/api/leaderboard/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officerName: 'CF_CI_Gate_Officer',
          rank: 'Senior PI',
          mode: 'hardcore',
          grade: 'S',
          credibility: 100,
          resourcesSaved: 6,
          elapsedSeconds: 1500,
          firstTry: true,
          squadCode: 'SCB-1878',
        }),
      })
    ).json();
    assert.equal(sub.ok, true);
    assert.ok(sub.runs.some((r) => r.officerName === 'CF_CI_Gate_Officer'));

    // 3. Gateway Charge Sheet Validation
    const rejectRes = await (
      await fetch(`${BASE_HTTP}/api/cases/0418/verify-chargesheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count1Accused: 'rohan',
          count1Method: 'carafe-cyanide',
          count1Time: '21:42',
          count1Motive: 'bhiwandi-2004-brother',
          count1Exhibits: ['E-07', 'E-09'],
          count2Accused: 'devendra',
          count2Action: 'tkey-watch-stage',
          count2Exhibits: ['E-05B', 'E-08'],
          count3Accused: 'suresh',
          count3Action: 'culvert-drop-2158',
          count3Exhibits: ['E-13', 'E-23'],
        }),
      })
    ).json();
    assert.equal(rejectRes.ok, false);

    const acceptRes = await (
      await fetch(`${BASE_HTTP}/api/cases/0418/verify-chargesheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count1Accused: 'kavita',
          count1Method: 'carafe-cyanide',
          count1Time: '21:42',
          count1Motive: 'bhiwandi-2004-brother',
          count1Exhibits: ['E-07', 'E-09', 'E-11'],
          count2Accused: 'devendra',
          count2Action: 'tkey-watch-stage',
          count2Exhibits: ['E-05B', 'E-08'],
          count3Accused: 'suresh',
          count3Action: 'culvert-drop-2158',
          count3Exhibits: ['E-13', 'E-23'],
        }),
      })
    ).json();
    assert.equal(acceptRes.ok, true);

    // 4. Gateway -> WARROOM_SERVICE -> Durable Object WebSocket Sync
    const sqCreate = await (
      await fetch(`${BASE_HTTP}/api/squads/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'CF-CI-P1',
          officerName: 'CF_CI_Host',
          role: 'Lead Inspector',
          difficultyMode: 'hardcore',
        }),
      })
    ).json();
    assert.equal(sqCreate.ok, true);
    const code = sqCreate.squad.code;

    const sqGet = await (await fetch(`${BASE_HTTP}/api/squads/${code}`)).json();
    assert.equal(sqGet.ok, true);
    assert.equal(sqGet.squad.code, code);

    const c1 = await connectWs(`${BASE_WS}/ws/warroom/${code}`);
    c1.ws.send(
      JSON.stringify({
        type: 'join',
        playerId: 'CF-CI-P1',
        officerName: 'CF_CI_Host',
        role: 'Lead Inspector',
        difficultyMode: 'hardcore',
        asHost: true,
      }),
    );
    await c1.waitFor((m) => m.type === 'snapshot', 'c1 snapshot');

    const c2 = await connectWs(`${BASE_WS}/ws/warroom/${code}`);
    c2.ws.send(
      JSON.stringify({
        type: 'join',
        playerId: 'CF-CI-P2',
        officerName: 'CF_CI_Partner',
        role: 'Digital Forensics',
        difficultyMode: 'hardcore',
      }),
    );
    await Promise.all([
      c2.waitFor((m) => m.type === 'snapshot', 'c2 snapshot'),
      c1.waitFor((m) => m.type === 'roster' && m.members?.length === 2, '2/4 roster'),
    ]);

    c1.ws.send(JSON.stringify({ type: 'clue', clue: { id: 'clue-cf-ci', title: 'CF Gate Check' } }));
    c1.ws.send(JSON.stringify({ type: 'chat', text: 'CF_CLUSTER_CI_OK' }));

    await Promise.all([
      c2.waitFor((m) => m.type === 'clue' && m.clue?.id === 'clue-cf-ci', 'c2 clue'),
      c2.waitFor((m) => m.type === 'chat' && m.message?.text === 'CF_CLUSTER_CI_OK', 'c2 chat'),
    ]);

    c1.ws.close(1000, 'DONE');
    c2.ws.close(1000, 'DONE');
    console.log('[CLOUDFLARE-E2E] 3-Worker Gateway + Service Bindings + D1 + Durable Object WebSocket checks PASSED');
  } catch (err) {
    console.error('[CLOUDFLARE-E2E] Wrangler logs:\n', logs);
    throw err;
  } finally {
    killClusterTree(child);
    await sleep(300);
    fs.rmSync(persistDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('[CLOUDFLARE-E2E FAILED]', err);
  process.exit(1);
});
