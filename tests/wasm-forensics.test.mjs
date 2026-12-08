import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const WASM_PATH = path.join(ROOT, 'apps', 'client', 'public', 'wasm', 'cid_forensics_wasm.wasm');

assert.ok(fs.existsSync(WASM_PATH), `Missing WASM binary: ${WASM_PATH}`);
const wasmBytes = fs.readFileSync(WASM_PATH);
assert.ok(wasmBytes.length > 512, 'WASM binary suspiciously tiny');
assert.ok(wasmBytes.length < 64 * 1024, `WASM binary exceeds 64 KB budget (${wasmBytes.length} bytes)`);
assert.equal(wasmBytes.subarray(0, 4).toString('ascii'), '\0asm', 'Invalid WASM magic header');

const { instance } = await WebAssembly.instantiate(wasmBytes, {});
const wasm = instance.exports;

// 1. Darkroom 840x472 crush + LUT enlarger + 64-bin histogram benchmark
{
  const W = 840;
  const H = 472;
  const pxCount = W * H;
  const byteLen = pxCount * 4;

  const srcPtr = wasm.alloc_bytes(byteLen);
  const rawPtr = wasm.alloc_bytes(byteLen);
  const dstPtr = wasm.alloc_bytes(byteLen);
  const histPtr = wasm.alloc_bytes(64 * 4);
  assert.ok(srcPtr && rawPtr && dstPtr && histPtr, 'WASM memory allocation failed');

  try {
    const src = new Uint8Array(byteLen);
    for (let i = 0; i < pxCount; i++) {
      const b = i * 4;
      src[b] = (i * 3) & 255;
      src[b + 1] = (i * 5) & 255;
      src[b + 2] = (i * 7) & 255;
      src[b + 3] = 255;
    }

    new Uint8Array(wasm.memory.buffer, srcPtr, byteLen).set(src);
    wasm.darkroom_crush_negative(srcPtr, rawPtr, pxCount);

    const t0 = performance.now();
    wasm.darkroom_process_frame(rawPtr, dstPtr, histPtr, pxCount, 3.0, 1.75, 1.25, 70.0, 12345);
    const dtMs = performance.now() - t0;

    const dst = new Uint8Array(wasm.memory.buffer, dstPtr, byteLen);
    const hist = new Uint32Array(wasm.memory.buffer, histPtr, 64);

    assert.equal(dst[3], 255, 'Expected opaque alpha');
    assert.equal(dst[byteLen - 1], 255, 'Expected trailing opaque alpha');

    let histSum = 0;
    for (let b = 0; b < 64; b++) histSum += hist[b];
    assert.equal(histSum, pxCount, `Expected histogram total ${pxCount}, got ${histSum}`);
    assert.ok(dtMs < 50, `Darkroom WASM frame took too long: ${dtMs.toFixed(2)} ms`);
    console.log(`[WASM-TEST] Darkroom 840x472 frame + LUT + 64-bin histogram: ${dtMs.toFixed(2)} ms`);
  } finally {
    wasm.free_bytes(srcPtr, byteLen);
    wasm.free_bytes(rawPtr, byteLen);
    wasm.free_bytes(dstPtr, byteLen);
    wasm.free_bytes(histPtr, 64 * 4);
  }
}

// 2. Audio 16s stereo 48kHz synthesis kernel check
{
  const sr = 48000;
  const dur = 16;
  const samples = sr * dur;
  const leftPtr = wasm.alloc_f32(samples);
  const rightPtr = wasm.alloc_f32(samples);
  assert.ok(leftPtr && rightPtr, 'WASM f32 allocation failed');

  try {
    const t0 = performance.now();
    wasm.audio_synth_voice_memo(leftPtr, rightPtr, sr, dur);
    const dtMs = performance.now() - t0;

    const left = new Float32Array(wasm.memory.buffer, leftPtr, samples);
    const right = new Float32Array(wasm.memory.buffer, rightPtr, samples);

    for (let i = 0; i < samples; i += 97) {
      assert.ok(Number.isFinite(left[i]) && left[i] >= -0.95 && left[i] <= 0.95);
      assert.ok(Number.isFinite(right[i]) && right[i] >= -0.95 && right[i] <= 0.95);
    }

    // Verify measurable WAG-9 horn energy around t=5.0s
    let sumSq = 0;
    const start = sr * 5;
    for (let i = start; i < start + 4800; i++) sumSq += left[i] * left[i];
    const rms = Math.sqrt(sumSq / 4800);
    assert.ok(rms > 0.04, `Expected horn RMS > 0.04, got ${rms}`);
    console.log(`[WASM-TEST] Audio 16s @48kHz stereo PCM synthesis: ${dtMs.toFixed(2)} ms (horn RMS=${rms.toFixed(3)})`);
  } finally {
    wasm.free_f32(leftPtr, samples);
    wasm.free_f32(rightPtr, samples);
  }
}

// 3. Fingerprint correlation & FNV-1a microSeed parity
{
  const aligned = wasm.fingerprint_correlation_score(1, 0, 0, 1.0);
  const mismatch = wasm.fingerprint_correlation_score(0, 18, 0, 1.0);
  assert.ok(aligned > 95, `Expected aligned score > 95, got ${aligned}`);
  assert.ok(mismatch < 45, `Expected mismatch score < 45, got ${mismatch}`);

  const str = 'CID-MH-2026-0418::SCB-4819';
  const enc = new TextEncoder().encode(str);
  const ptr = wasm.alloc_bytes(enc.length);
  try {
    new Uint8Array(wasm.memory.buffer, ptr, enc.length).set(enc);
    const rustHash = wasm.compute_squad_micro_seed(ptr, enc.length) >>> 0;

    let jsHash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      jsHash ^= str.charCodeAt(i);
      jsHash = Math.imul(jsHash, 0x01000193) >>> 0;
    }
    assert.equal(rustHash, jsHash, 'Rust vs JS FNV-1a microSeed parity mismatch');
  } finally {
    wasm.free_bytes(ptr, enc.length);
  }
  console.log('[WASM-TEST] Fingerprint correlation & FNV-1a microSeed parity PASSED');
}
