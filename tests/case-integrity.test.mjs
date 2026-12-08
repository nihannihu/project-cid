import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');

const REQUIRED_EVIDENCE = [
  'cctv_e21_csmt.jpg',
  'cctv_e23_pantry.jpg',
  'e07_karjat_polaroid.jpg',
  'e08_door_lock_macro.jpg',
  'e09_uv_tray_ambient.jpg',
  'e13_monkey_hill_night.jpg',
  'phone_csmt_board.jpg',
  'phone_ledger_scan.jpg',
  'polaroid_2004_fire.jpg',
];

function stripJsonComments(text) {
  return text.replace(/^\s*\/\/.*$/gm, '');
}

function readJsonc(relPath) {
  const full = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(full), `Missing config file: ${relPath}`);
  return JSON.parse(stripJsonComments(fs.readFileSync(full, 'utf8')));
}

function verifyJpeg(filePath) {
  assert.ok(fs.existsSync(filePath), `Missing image asset: ${filePath}`);
  const stat = fs.statSync(filePath);
  assert.ok(stat.size > 10_000, `Evidence image suspiciously small (${stat.size} bytes): ${filePath}`);
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(2);
    fs.readSync(fd, header, 0, 2, 0);
    assert.equal(header[0], 0xff, `Invalid JPEG SOI byte 0 in ${filePath}`);
    assert.equal(header[1], 0xd8, `Invalid JPEG SOI byte 1 in ${filePath}`);
  } finally {
    fs.closeSync(fd);
  }
}

// 1. Verify source evidence images + manifest
const publicDir = path.join(ROOT, 'apps', 'client', 'public');
assert.ok(fs.existsSync(path.join(publicDir, 'manifest.webmanifest')), 'Missing public/manifest.webmanifest');
for (const file of REQUIRED_EVIDENCE) {
  verifyJpeg(path.join(publicDir, 'evidence', file));
}
console.log(`[INTEGRITY] Verified ${REQUIRED_EVIDENCE.length} photorealistic evidence JPEGs + manifest in public/`);

// 2. Verify compiled client dist bundle & ensure no hardcoded dev hosts leaked
const distDir = path.join(ROOT, 'apps', 'client', 'dist');
const distHtmlPath = path.join(distDir, 'index.html');
assert.ok(fs.existsSync(distHtmlPath), 'Missing apps/client/dist/index.html — run client build first');
const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
assert.match(distHtml, /<div id="root"><\/div>/, 'Built index.html missing #root mount');

for (const file of REQUIRED_EVIDENCE) {
  verifyJpeg(path.join(distDir, 'evidence', file));
}

const distAssetsDir = path.join(distDir, 'assets');
assert.ok(fs.existsSync(distAssetsDir), 'Missing apps/client/dist/assets directory');
const jsBundles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.js'));
assert.ok(jsBundles.length >= 1, 'Expected at least 1 JS bundle in apps/client/dist/assets');
for (const bundle of jsBundles) {
  const code = fs.readFileSync(path.join(distAssetsDir, bundle), 'utf8');
  assert.ok(
    !code.includes('http://localhost:8080') && !code.includes('http://127.0.0.1:8080'),
    `Built client bundle ${bundle} contains hardcoded localhost/127.0.0.1:8080 URL`,
  );
}
console.log(`[INTEGRITY] Verified apps/client/dist (${jsBundles.length} JS bundles, ${REQUIRED_EVIDENCE.length} copied evidence files)`);

// 3. Verify Cloudflare 3-Worker wrangler.jsonc topology, observability & bindings
const gw = readJsonc('apps/cloudflare/gateway/wrangler.jsonc');
const wr = readJsonc('apps/cloudflare/warroom/wrangler.jsonc');
const lb = readJsonc('apps/cloudflare/leaderboard/wrangler.jsonc');

for (const [label, cfg] of [['gateway', gw], ['warroom', wr], ['leaderboard', lb]]) {
  assert.ok(cfg.compatibility_date, `${label}: missing compatibility_date`);
  assert.equal(cfg.observability?.enabled, true, `${label}: observability.enabled must be true`);
  assert.equal(cfg.observability?.traces?.enabled, true, `${label}: observability.traces.enabled must be true`);
}

assert.equal(gw.compatibility_date, wr.compatibility_date, 'compatibility_date mismatch between gateway and warroom');
assert.equal(gw.compatibility_date, lb.compatibility_date, 'compatibility_date mismatch between gateway and leaderboard');

assert.equal(gw.assets?.directory, '../../client/dist', 'gateway assets.directory must point to ../../client/dist');
assert.equal(gw.assets?.binding, 'ASSETS', 'gateway assets.binding must be ASSETS');
assert.ok(Array.isArray(gw.assets?.run_worker_first), 'gateway run_worker_first must be array');
assert.ok(gw.assets.run_worker_first.includes('/api/*'), 'gateway run_worker_first must include /api/*');
assert.ok(gw.assets.run_worker_first.includes('/ws/*'), 'gateway run_worker_first must include /ws/*');

const gwServices = new Map((gw.services || []).map((s) => [s.binding, s.service]));
assert.equal(gwServices.get('WARROOM_SERVICE'), wr.name, 'gateway WARROOM_SERVICE mismatch');
assert.equal(gwServices.get('LEADERBOARD_SERVICE'), lb.name, 'gateway LEADERBOARD_SERVICE mismatch');

assert.ok(
  wr.durable_objects?.bindings?.some((b) => b.name === 'WAR_ROOM' && b.class_name === 'WarRoomDurableObject'),
  'warroom missing WAR_ROOM Durable Object binding',
);
assert.ok(
  wr.migrations?.some((m) => Array.isArray(m.new_sqlite_classes) && m.new_sqlite_classes.includes('WarRoomDurableObject')),
  'warroom missing SQLite Durable Object migration',
);

assert.ok(
  lb.d1_databases?.some((d) => d.binding === 'LEADERBOARD_DB' && d.database_name === 'project-cid-leaderboard' && d.database_id),
  'leaderboard missing LEADERBOARD_DB D1 binding',
);

console.log('[INTEGRITY] Verified 3-Worker Cloudflare wrangler.jsonc bindings, observability, and compatibility alignment');
