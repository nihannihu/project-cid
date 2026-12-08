import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  '.wrangler',
  'target',
  'data',
]);

const TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.jsonc',
  '.yml',
  '.yaml',
  '.md',
  '.html',
  '.css',
  '.rs',
  '.toml',
  '.sql',
  '.webmanifest',
]);

const SECRET_RULES = [
  { name: 'GitHub PAT', regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/ },
  { name: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Private Key Block', regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'Cloudflare Bearer Token', regex: /Authorization:\s*Bearer\s+[A-Za-z0-9_-]{32,}/i },
];

const FORBIDDEN_ENV_FILES = /^\.env(?!\.example$)/i;

const findings = [];
let filesScanned = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(ROOT, fullPath);

    if (entry.isDirectory()) {
      walk(fullPath);
      continue;
    }

    if (FORBIDDEN_ENV_FILES.test(entry.name)) {
      findings.push(`Committed env file forbidden: ${relPath}`);
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;

    // Avoid self-matching regex literals in this test file
    if (relPath.replace(/\\/g, '/') === 'tests/security-hygiene.test.mjs') continue;

    filesScanned++;
    const content = fs.readFileSync(fullPath, 'utf8');
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(content)) {
        findings.push(`${rule.name} detected in ${relPath}`);
      }
    }
  }
}

walk(ROOT);

assert.equal(findings.length, 0, `Security hygiene failures:\n- ${findings.join('\n- ')}`);
console.log(`[HYGIENE] Scanned ${filesScanned} source/config files — zero secret leaks or forbidden env files.`);
