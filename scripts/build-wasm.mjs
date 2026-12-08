import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const CRATE_MANIFEST = path.join(ROOT, 'packages', 'cid-forensics-wasm', 'Cargo.toml');
const TARGET_WASM = path.join(
  ROOT,
  'packages',
  'cid-forensics-wasm',
  'target',
  'wasm32-unknown-unknown',
  'release',
  'cid_forensics_wasm.wasm',
);
const OUT_DIR = path.join(ROOT, 'apps', 'client', 'public', 'wasm');
const OUT_WASM = path.join(OUT_DIR, 'cid_forensics_wasm.wasm');

const cargoBin = path.join(os.homedir(), '.cargo', 'bin');
const env = { ...process.env };
if (fs.existsSync(cargoBin) && !(env.PATH || '').includes(cargoBin)) {
  env.PATH = `${cargoBin}${path.delimiter}${env.PATH || ''}`;
}

console.log('[WASM] Compiling packages/cid-forensics-wasm (wasm32-unknown-unknown --release)...');
execSync(
  `cargo build --manifest-path "${CRATE_MANIFEST}" --target wasm32-unknown-unknown --release`,
  { cwd: ROOT, env, stdio: 'inherit' },
);

if (!fs.existsSync(TARGET_WASM)) {
  throw new Error(`Compiled WASM binary missing at ${TARGET_WASM}`);
}

const bytes = fs.readFileSync(TARGET_WASM);
if (bytes.length >= 64 * 1024) {
  throw new Error(`Compiled WASM binary exceeds 64 KB budget: ${bytes.length} bytes`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_WASM, bytes);
console.log(`[WASM] Wrote ${OUT_WASM} (${(bytes.length / 1024).toFixed(2)} KB)`);
