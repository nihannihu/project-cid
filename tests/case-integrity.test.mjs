import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');

const REQUIRED_KEYS = [
  'cctv_e21_csmt',
  'cctv_e23_pantry',
  'e07_karjat_polaroid',
  'e08_door_lock_macro',
  'e09_uv_tray_ambient',
  'e13_monkey_hill_night',
  'phone_csmt_board',
  'phone_ledger_scan',
  'polaroid_2004_fire',
];

function stripJsonComments(text) {
  return text.replace(/^\s*\/\/.*$/gm, '');
}

function readJsonc(relPath) {
  const full = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(full), `Missing config file: ${relPath}`);
  return JSON.parse(stripJsonComments(fs.readFileSync(full, 'utf8')));
}

function verifyWebp(filePath, maxBytes) {
  assert.ok(fs.existsSync(filePath), `Missing WebP asset: ${filePath}`);
  const stat = fs.statSync(filePath);
  assert.ok(stat.size > 1_000, `WebP asset suspiciously small (${stat.size} bytes): ${filePath}`);
  assert.ok(stat.size < maxBytes, `WebP asset exceeds budget (${stat.size} >= ${maxBytes}): ${filePath}`);

  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(12);
    fs.readSync(fd, header, 0, 12, 0);
    assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid RIFF header in ${filePath}`);
    assert.equal(header.subarray(8, 12).toString('ascii'), 'WEBP', `Invalid WEBP signature in ${filePath}`);
  } finally {
    fs.closeSync(fd);
  }
  return stat.size;
}

// 1. Verify tiered WebP evidence assets & portrait-first manifest in public/
const publicDir = path.join(ROOT, 'apps', 'client', 'public');
const manifestPath = path.join(publicDir, 'manifest.webmanifest');
assert.ok(fs.existsSync(manifestPath), 'Missing public/manifest.webmanifest');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.equal(manifest.orientation, 'portrait', 'manifest.webmanifest orientation must be portrait');

let combinedPublicBytes = 0;
for (const key of REQUIRED_KEYS) {
  combinedPublicBytes += verifyWebp(path.join(publicDir, 'evidence', `${key}.webp`), 200 * 1024);
  combinedPublicBytes += verifyWebp(path.join(publicDir, 'evidence', 'thumb', `${key}.webp`), 45 * 1024);
}
assert.ok(
  combinedPublicBytes < 1_500_000,
  `Combined full + thumb WebP budget exceeded (${combinedPublicBytes} bytes >= 1.5MB)`,
);
console.log(
  `[INTEGRITY] Verified 18 tiered WebP files (${Math.round(combinedPublicBytes / 1024)} KB total) + portrait manifest`,
);

// 2. Verify client source has no legacy evidence JPG links or forced landscape locks
const srcDir = path.join(ROOT, 'apps', 'client', 'src');
function walkSource(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSource(p);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      const code = fs.readFileSync(p, 'utf8');
      assert.ok(!/\/evidence\/[^'"`]+\.jpg/.test(code), `Legacy .jpg evidence path found in ${p}`);
      assert.ok(!code.includes("orientation.lock('landscape')"), `Forbidden landscape lock found in ${p}`);
    }
  }
}
walkSource(srcDir);
console.log('[INTEGRITY] Confirmed zero legacy .jpg evidence paths and zero landscape orientation locks');

// 2b. Verify image-backed forensic stations invoke their ready-state setters after loading
const forensicDir = path.join(srcDir, 'stations', 'forensics');
const stationContracts = [
  ['UVScannerStation.tsx', "loadEvidenceImage('/evidence/e09_uv_tray_ambient.webp')", 'setPhotoLoaded(true)'],
  ['MagnifierStation.tsx', 'loadEvidenceImage(', 'setImageReady(true)'],
  ['DarkroomStation.tsx', "loadEvidenceImage('/evidence/e13_monkey_hill_night.webp')", 'setSourceLoaded(true)'],
];
for (const [file, loaderCall, readySetter] of stationContracts) {
  const code = fs.readFileSync(path.join(forensicDir, file), 'utf8');
  assert.ok(code.includes(loaderCall), `${file} missing expected ${loaderCall}`);
  assert.ok(code.includes(readySetter), `${file} must invoke ${readySetter} when image loads`);
}
console.log('[INTEGRITY] Confirmed all image-backed forensic stations trigger ready-state setters');

// 2c. Verify Cloudflare Workers Static Assets _headers exists in public/ and dist/
const expectedHeaderPaths = ['/assets/*', '/evidence/*', '/wasm/*'];
for (const [label, dir] of [['public', publicDir], ['dist', path.join(ROOT, 'apps', 'client', 'dist')]]) {
  const headersPath = path.join(dir, '_headers');
  assert.ok(fs.existsSync(headersPath), `Missing ${label}/_headers for edge immutable caching`);
  const hdrText = fs.readFileSync(headersPath, 'utf8');
  assert.ok(hdrText.includes('! Cache-Control'), `${label}/_headers must detach default Cache-Control`);
  assert.ok(
    hdrText.includes('Cache-Control: public, max-age=31536000, immutable'),
    `${label}/_headers missing immutable Cache-Control directive`,
  );
  for (const p of expectedHeaderPaths) {
    assert.ok(hdrText.includes(p), `${label}/_headers missing path rule for ${p}`);
  }
}
console.log('[INTEGRITY] Verified public/_headers and dist/_headers immutable cache rules');

// 2d. Verify incoming team chat popup support in store and HUD
const officeStoreSrc = fs.readFileSync(path.join(srcDir, 'store', 'officeStore.ts'), 'utf8');
const diegeticHudSrc = fs.readFileSync(path.join(srcDir, 'ui', 'DiegeticHUD.tsx'), 'utf8');
assert.ok(officeStoreSrc.includes('incomingChatPopups'), 'officeStore.ts must define incomingChatPopups state');
assert.ok(diegeticHudSrc.includes('incomingChatPopups'), 'DiegeticHUD.tsx must render incomingChatPopups');
assert.ok(officeStoreSrc.includes('officerNameConfirmed'), 'officeStore.ts must track officerNameConfirmed state');
const lbWorkerSrc = fs.readFileSync(path.join(ROOT, 'apps', 'cloudflare', 'leaderboard', 'src', 'index.ts'), 'utf8');
const wrClientSrc = fs.readFileSync(path.join(srcDir, 'network', 'warRoomClient.ts'), 'utf8');
assert.ok(lbWorkerSrc.includes('no-store'), 'leaderboard worker must return Cache-Control: no-store');
assert.ok(wrClientSrc.includes("cache: 'no-store'"), 'warRoomClient.ts must bypass browser cache with cache: no-store');
const entranceSrc = fs.readFileSync(path.join(srcDir, 'ui', 'EntranceOverlay.tsx'), 'utf8');
assert.ok(
  !/(?:bg|text|border)-(?:emerald|sky|blue|green|violet)-/.test(entranceSrc),
  'EntranceOverlay.tsx must use archival obsidian/bone/brass art direction (no neon emerald/sky/blue/green/violet SaaS pills)',
);
assert.ok(
  /function detectInitialQualityTier\(\):\s*QualityTier\s*\{\s*return 'ultra';\s*\}/.test(officeStoreSrc),
  'officeStore.ts detectInitialQualityTier() must default all devices to ultra graphics',
);
const dossierSrc = fs.readFileSync(path.join(srcDir, 'stations', 'desk', 'TactileDossierWorkbench.tsx'), 'utf8');
const forensicWbSrc = fs.readFileSync(path.join(srcDir, 'stations', 'forensics', 'ForensicLabWorkbench.tsx'), 'utf8');
const appSrc = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf8');
for (const [label, code] of [
  ['TactileDossierWorkbench.tsx', dossierSrc],
  ['ForensicLabWorkbench.tsx', forensicWbSrc],
]) {
  assert.ok(code.includes('Step Back'), `${label} must render explicit top Step Back button`);
  assert.ok(
    !code.includes('hidden sm:inline">Desk View'),
    `${label} must not hide station return label behind hidden sm:inline Desk View`,
  );
}
assert.ok(appSrc.includes('OverlayHistoryGuard'), 'App.tsx must mount OverlayHistoryGuard for phone back navigation');
console.log('[INTEGRITY] Confirmed incoming squad chat popup, officer sign-in state, no-store, ultra default, Step Back navigation, and AAA noir palette guards');

// 3. Verify compiled client dist bundle & ensure no hardcoded dev hosts leaked
const distDir = path.join(ROOT, 'apps', 'client', 'dist');
const distHtmlPath = path.join(distDir, 'index.html');
assert.ok(fs.existsSync(distHtmlPath), 'Missing apps/client/dist/index.html — run client build first');
const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
assert.match(distHtml, /<div id="root"><\/div>/, 'Built index.html missing #root mount');

for (const key of REQUIRED_KEYS) {
  verifyWebp(path.join(distDir, 'evidence', `${key}.webp`), 200 * 1024);
  verifyWebp(path.join(distDir, 'evidence', 'thumb', `${key}.webp`), 45 * 1024);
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
console.log(`[INTEGRITY] Verified apps/client/dist (${jsBundles.length} JS bundles, 18 WebP assets)`);

// 3b. Verify compiled Rust/WASM Forensics module in public/ and dist/
function verifyWasm(filePath) {
  assert.ok(fs.existsSync(filePath), `Missing WASM module: ${filePath}`);
  const stat = fs.statSync(filePath);
  assert.ok(stat.size > 512, `WASM module suspiciously small (${stat.size} bytes): ${filePath}`);
  assert.ok(stat.size < 64 * 1024, `WASM module exceeds 64 KB budget (${stat.size} bytes): ${filePath}`);
  const fd = fs.openSync(filePath, 'r');
  try {
    const hdr = Buffer.alloc(4);
    fs.readSync(fd, hdr, 0, 4, 0);
    assert.equal(hdr.toString('ascii'), '\0asm', `Invalid WASM magic header in ${filePath}`);
  } finally {
    fs.closeSync(fd);
  }
  return stat.size;
}
const publicWasmSize = verifyWasm(path.join(publicDir, 'wasm', 'cid_forensics_wasm.wasm'));
verifyWasm(path.join(distDir, 'wasm', 'cid_forensics_wasm.wasm'));
console.log(`[INTEGRITY] Verified Rust/WASM module in public/ and dist/ (${(publicWasmSize / 1024).toFixed(2)} KB)`);

// 4. Verify Cloudflare 3-Worker wrangler.jsonc topology, observability & bindings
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
