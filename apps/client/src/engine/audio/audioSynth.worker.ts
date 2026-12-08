import { synthVoiceMemoWithWasm } from '../wasm/forensicsWasm';

interface SynthRequest {
  id: number;
  sampleRate: number;
  durationSec: number;
}

function synthVoiceMemoJs(sampleRate: number, durationSec: number): {
  left: Float32Array;
  right: Float32Array;
} {
  const len = sampleRate * durationSec;
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const twoPi = Math.PI * 2;

  for (let ch = 0; ch < 2; ch++) {
    const out = ch === 0 ? left : right;
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lpRain = 0;
    let hpPrev = 0;
    let hpInPrev = 0;
    const stereoSpread = ch === 0 ? 1 : 0.96;

    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const white = Math.random() * 2 - 1;

      b0 = 0.996 * b0 + white * 0.04;
      b1 = 0.985 * b1 + white * 0.05;
      const rumble = (b0 + b1) * 0.55 + Math.sin(twoPi * 62 * t) * 0.14;
      const hum180 = Math.sin(twoPi * 180 * t) * 0.16 + Math.sin(twoPi * 360 * t) * 0.03;

      lpRain = lpRain * 0.45 + white * 0.55;
      const rainHp = lpRain - hpInPrev + 0.85 * hpPrev;
      hpInPrev = lpRain;
      hpPrev = rainHp;
      const rainHiss = rainHp * 0.24;

      let horn = 0;
      const inHorn1 = t >= 4.0 && t <= 7.4;
      const inHorn2 = t >= 11.0 && t <= 13.5;
      if (inHorn1 || inHorn2) {
        const local = inHorn1 ? t - 4.0 : t - 11.0;
        const dur = inHorn1 ? 3.4 : 2.5;
        const env =
          Math.min(1, local / 0.16) * Math.max(0, 1 - Math.max(0, local - (dur - 1.2)) / 1.2);
        const f1 = Math.sin(twoPi * 415 * t) * 0.55 + Math.sin(twoPi * 830 * t) * 0.22;
        const f2 = Math.sin(twoPi * 523.25 * t) * 0.48 + Math.sin(twoPi * 1046.5 * t) * 0.18;
        const echo =
          Math.sin(twoPi * 415 * (t - 0.18)) * 0.18 +
          Math.sin(twoPi * 523.25 * (t - 0.18)) * 0.16;
        horn = (f1 + f2 + echo) * env * 0.16;
      }

      let voice = 0;
      if (t >= 8.2 && t <= 10.5) {
        const lt = t - 8.2;
        const pulse =
          (lt < 0.7 ? Math.sin((lt / 0.7) * Math.PI) : 0) +
          (lt > 1.0 && lt < 2.1 ? Math.sin(((lt - 1.0) / 1.1) * Math.PI) * 1.15 : 0);
        b2 = 0.72 * b2 + white * 0.28;
        const formant =
          Math.sin(twoPi * 780 * t) * 0.35 + Math.sin(twoPi * 1240 * t) * 0.28 + b2 * 0.32;
        voice = formant * pulse * 0.14;
      }

      let boltClick = 0;
      if (t >= 14.1 && t <= 14.24) {
        const dt = t - 14.1;
        boltClick =
          (Math.sin(twoPi * 1850 * dt) * 0.5 + white * 0.4) * Math.exp(-dt * 42) * 0.28;
      }

      out[i] = Math.max(
        -0.95,
        Math.min(0.95, (rumble + hum180 + rainHiss + horn + voice + boltClick) * stereoSpread),
      );
    }
  }
  return { left, right };
}

self.onmessage = async (ev: MessageEvent<SynthRequest>) => {
  const { id, sampleRate, durationSec } = ev.data;
  const wasmResult = await synthVoiceMemoWithWasm(sampleRate, durationSec);
  const { left, right } = wasmResult ?? synthVoiceMemoJs(sampleRate, durationSec);
  const engine = wasmResult ? 'RUST·WASM' : 'JS·DSP';

  const ctx = self as unknown as {
    postMessage: (message: unknown, transfer: Transferable[]) => void;
  };
  ctx.postMessage(
    {
      ok: true,
      id,
      engine,
      leftBuffer: left.buffer,
      rightBuffer: right.buffer,
    },
    [left.buffer, right.buffer],
  );
};
