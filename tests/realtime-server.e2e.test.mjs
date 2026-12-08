import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 18080;
const BASE_HTTP = `http://127.0.0.1:${PORT}`;
const BASE_WS = `ws://127.0.0.1:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_HTTP}/api/health`);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await sleep(250);
  }
  throw new Error(`Realtime server failed to respond within ${timeoutMs}ms`);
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
        waitFor(pred, label, timeoutMs = 8000) {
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
    setTimeout(() => reject(new Error(`WS open timeout: ${url}`)), 8000);
  });
}

function killProcessTree(child) {
  if (!child?.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // Already exited
  }
}

async function run() {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cid-rt-e2e-'));
  const child = spawn(process.execPath, [path.join(ROOT, 'apps', 'realtime-server', 'src', 'server.mjs')], {
    cwd: path.join(ROOT, 'apps', 'realtime-server'),
    env: {
      ...process.env,
      PORT: String(PORT),
      HOST: '127.0.0.1',
      CID_DATA_DIR: tmpDataDir,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let logs = '';
  child.stdout.on('data', (d) => (logs += d.toString()));
  child.stderr.on('data', (d) => (logs += d.toString()));

  try {
    await waitForServer();

    // 1. Static SPA & Health
    const homeRes = await fetch(`${BASE_HTTP}/`);
    assert.equal(homeRes.status, 200);
    assert.match(await homeRes.text(), /<div id="root"><\/div>/);

    const health = await (await fetch(`${BASE_HTTP}/api/health`)).json();
    assert.equal(health.ok, true);

    // 2. Leaderboard read, validation & submit
    const lb1 = await (await fetch(`${BASE_HTTP}/api/leaderboard`)).json();
    assert.equal(lb1.ok, true);
    assert.ok(Array.isArray(lb1.runs) && lb1.runs.length === 0);

    const invalidSubmit = await fetch(`${BASE_HTTP}/api/leaderboard/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ officerName: '' }),
    });
    assert.equal(invalidSubmit.status, 400);

    const validSubmit = await (
      await fetch(`${BASE_HTTP}/api/leaderboard/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officerName: 'CI_Realtime_QA',
          rank: 'Senior PI',
          mode: 'hardcore',
          grade: 'S',
          credibility: 100,
          resourcesSaved: 5,
          elapsedSeconds: 1800,
          firstTry: true,
          squadCode: 'SCB-1808',
        }),
      })
    ).json();
    assert.equal(validSubmit.ok, true);
    assert.ok(validSubmit.runs.some((r) => r.officerName === 'CI_Realtime_QA'));

    // 3. Charge Sheet BNSS § 193 Negative & Positive Truth-Graph Checks
    const badAccused = await (
      await fetch(`${BASE_HTTP}/api/cases/0418/verify-chargesheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count1Accused: 'suresh',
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
    assert.equal(badAccused.ok, false);
    assert.match(badAccused.reason, /Pantry Car CCTV/);

    const badTime = await (
      await fetch(`${BASE_HTTP}/api/cases/0418/verify-chargesheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count1Accused: 'kavita',
          count1Method: 'carafe-cyanide',
          count1Time: '22:11-22:18',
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
    assert.equal(badTime.ok, false);
    assert.match(badTime.reason, /21:42/);

    const goodVerdict = await (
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
    assert.equal(goodVerdict.ok, true);

    // 4. Squad Creation, 404 Guard & 2-Player WebSocket Sync
    const missingSquad = await fetch(`${BASE_HTTP}/api/squads/ZZZZ-9999`);
    assert.equal(missingSquad.status, 404);

    const created = await (
      await fetch(`${BASE_HTTP}/api/squads/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: 'RT-P1',
          officerName: 'RT_Host',
          role: 'Lead Inspector',
          difficultyMode: 'hardcore',
        }),
      })
    ).json();
    assert.equal(created.ok, true);
    const code = created.squad.code;

    const c1 = await connectWs(`${BASE_WS}/ws/warroom/${code}`);
    c1.ws.send(
      JSON.stringify({
        type: 'join',
        playerId: 'RT-P1',
        officerName: 'RT_Host',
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
        playerId: 'RT-P2',
        officerName: 'RT_Partner',
        role: 'Forensic Tech',
        difficultyMode: 'hardcore',
      }),
    );
    await Promise.all([
      c2.waitFor((m) => m.type === 'snapshot', 'c2 snapshot'),
      c1.waitFor((m) => m.type === 'roster' && m.members?.length === 2, '2/4 roster'),
    ]);

    c1.ws.send(JSON.stringify({ type: 'clue', clue: { id: 'rt-clue-01', title: 'UV Carafe' } }));
    c1.ws.send(JSON.stringify({ type: 'chat', text: 'REALTIME_CI_SYNC_OK' }));

    await Promise.all([
      c2.waitFor((m) => m.type === 'clue' && m.clue?.id === 'rt-clue-01', 'c2 clue broadcast'),
      c2.waitFor((m) => m.type === 'chat' && m.message?.text === 'REALTIME_CI_SYNC_OK', 'c2 chat broadcast'),
    ]);

    c1.ws.close(1000, 'DONE');
    c2.ws.close(1000, 'DONE');
    console.log('[REALTIME-E2E] All SPA, Leaderboard, Charge Sheet Truth-Graph, and 2-Player WS checks PASSED');
  } catch (err) {
    console.error('[REALTIME-E2E] Server logs:\n', logs);
    throw err;
  } finally {
    killProcessTree(child);
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('[REALTIME-E2E FAILED]', err);
  process.exit(1);
});
