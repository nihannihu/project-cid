export interface ForensicsWasmExports extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  alloc_bytes: (len: number) => number;
  free_bytes: (ptr: number, len: number) => void;
  alloc_f32: (len: number) => number;
  free_f32: (ptr: number, len: number) => void;
  darkroom_crush_negative: (srcPtr: number, dstPtr: number, pixelCount: number) => void;
  darkroom_process_frame: (
    rawPtr: number,
    dstPtr: number,
    histPtr: number,
    pixelCount: number,
    exposure: number,
    gamma: number,
    contrast: number,
    denoise: number,
    seed: number,
  ) => void;
  audio_synth_voice_memo: (
    leftPtr: number,
    rightPtr: number,
    sampleRate: number,
    durationSec: number,
  ) => void;
  fingerprint_correlation_score: (
    patternMatch: number,
    rotationDeg: number,
    targetDeg: number,
    dustCoverage: number,
  ) => number;
  compute_squad_micro_seed: (ptr: number, len: number) => number;
}

export interface DarkroomWasmProcessor {
  process: (
    exposure: number,
    gamma: number,
    contrast: number,
    denoise: number,
    dstOut: Uint8ClampedArray,
    histOut: Uint32Array,
  ) => boolean;
  dispose: () => void;
}

let wasmInstancePromise: Promise<ForensicsWasmExports | null> | null = null;

import { resolveAssetUrl } from '../../utils/evidenceAssets';

async function instantiateWasm(): Promise<ForensicsWasmExports | null> {
  if (typeof WebAssembly === 'undefined' || typeof fetch === 'undefined') return null;

  try {
    const url =
      typeof window === 'undefined' && typeof self !== 'undefined' && self.location?.href
        ? new URL('../wasm/cid_forensics_wasm.wasm', self.location.href).href
        : resolveAssetUrl('/wasm/cid_forensics_wasm.wasm');
    const response = await fetch(url);
    if (!response.ok) return null;

    let result: WebAssembly.WebAssemblyInstantiatedSource;
    if (typeof WebAssembly.instantiateStreaming === 'function') {
      try {
        result = await WebAssembly.instantiateStreaming(response.clone(), {});
      } catch {
        const bytes = await response.arrayBuffer();
        result = await WebAssembly.instantiate(bytes, {});
      }
    } else {
      const bytes = await response.arrayBuffer();
      result = await WebAssembly.instantiate(bytes, {});
    }

    return result.instance.exports as ForensicsWasmExports;
  } catch {
    return null;
  }
}

export function getForensicsWasm(): Promise<ForensicsWasmExports | null> {
  if (!wasmInstancePromise) {
    wasmInstancePromise = instantiateWasm();
  }
  return wasmInstancePromise;
}

export function warmForensicsWasm(): void {
  void getForensicsWasm();
}

export async function crushNegativeWithWasm(srcRgba: Uint8ClampedArray): Promise<Uint8ClampedArray | null> {
  const wasm = await getForensicsWasm();
  if (!wasm) return null;

  const byteLen = srcRgba.length;
  const pixelCount = Math.floor(byteLen / 4);
  if (pixelCount <= 0) return null;

  const srcPtr = wasm.alloc_bytes(byteLen);
  const dstPtr = wasm.alloc_bytes(byteLen);
  if (!srcPtr || !dstPtr) {
    if (srcPtr) wasm.free_bytes(srcPtr, byteLen);
    if (dstPtr) wasm.free_bytes(dstPtr, byteLen);
    return null;
  }

  try {
    new Uint8Array(wasm.memory.buffer, srcPtr, byteLen).set(srcRgba);
    wasm.darkroom_crush_negative(srcPtr, dstPtr, pixelCount);
    const out = new Uint8ClampedArray(byteLen);
    out.set(new Uint8Array(wasm.memory.buffer, dstPtr, byteLen));
    return out;
  } finally {
    wasm.free_bytes(srcPtr, byteLen);
    wasm.free_bytes(dstPtr, byteLen);
  }
}

export async function createDarkroomProcessor(
  width: number,
  height: number,
  rawRgba: Uint8ClampedArray,
): Promise<DarkroomWasmProcessor | null> {
  const wasm = await getForensicsWasm();
  if (!wasm) return null;

  const pixelCount = width * height;
  const byteLen = pixelCount * 4;
  if (rawRgba.length !== byteLen) return null;

  const rawPtr = wasm.alloc_bytes(byteLen);
  const dstPtr = wasm.alloc_bytes(byteLen);
  const histBytes = 64 * 4;
  const histPtr = wasm.alloc_bytes(histBytes);
  if (!rawPtr || !dstPtr || !histPtr) {
    if (rawPtr) wasm.free_bytes(rawPtr, byteLen);
    if (dstPtr) wasm.free_bytes(dstPtr, byteLen);
    if (histPtr) wasm.free_bytes(histPtr, histBytes);
    return null;
  }

  new Uint8Array(wasm.memory.buffer, rawPtr, byteLen).set(rawRgba);

  let disposed = false;
  let frameCounter = 1;

  return {
    process(exposure, gamma, contrast, denoise, dstOut, histOut) {
      if (disposed || dstOut.length !== byteLen || histOut.length < 64) return false;
      frameCounter = (frameCounter + 0x9e3779b9) >>> 0;
      wasm.darkroom_process_frame(
        rawPtr,
        dstPtr,
        histPtr,
        pixelCount,
        exposure,
        gamma,
        contrast,
        denoise,
        frameCounter,
      );
      dstOut.set(new Uint8Array(wasm.memory.buffer, dstPtr, byteLen));
      histOut.set(new Uint32Array(wasm.memory.buffer, histPtr, 64));
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      wasm.free_bytes(rawPtr, byteLen);
      wasm.free_bytes(dstPtr, byteLen);
      wasm.free_bytes(histPtr, histBytes);
    },
  };
}

export async function synthVoiceMemoWithWasm(
  sampleRate: number,
  durationSec: number,
): Promise<{ left: Float32Array; right: Float32Array } | null> {
  const wasm = await getForensicsWasm();
  if (!wasm) return null;

  const totalSamples = sampleRate * durationSec;
  if (totalSamples <= 0) return null;

  const leftPtr = wasm.alloc_f32(totalSamples);
  const rightPtr = wasm.alloc_f32(totalSamples);
  if (!leftPtr || !rightPtr) {
    if (leftPtr) wasm.free_f32(leftPtr, totalSamples);
    if (rightPtr) wasm.free_f32(rightPtr, totalSamples);
    return null;
  }

  try {
    wasm.audio_synth_voice_memo(leftPtr, rightPtr, sampleRate, durationSec);
    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);
    left.set(new Float32Array(wasm.memory.buffer, leftPtr, totalSamples));
    right.set(new Float32Array(wasm.memory.buffer, rightPtr, totalSamples));
    return { left, right };
  } finally {
    wasm.free_f32(leftPtr, totalSamples);
    wasm.free_f32(rightPtr, totalSamples);
  }
}

export async function scoreFingerprintWithWasm(
  patternMatch: boolean,
  rotationDeg: number,
  targetDeg: number,
  dustCoverage: number,
): Promise<number | null> {
  const wasm = await getForensicsWasm();
  if (!wasm) return null;
  return wasm.fingerprint_correlation_score(
    patternMatch ? 1 : 0,
    rotationDeg,
    targetDeg,
    dustCoverage,
  );
}
