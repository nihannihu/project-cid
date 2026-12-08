import { synthVoiceMemoWithWasm } from '../wasm/forensicsWasm';

export interface AudioFilterParams {
  highpassHz: number;
  lowpassHz: number;
  notchEnabled: boolean;
}

export type AudioSynthEngine = 'RUST·WASM' | 'JS·DSP';

export const MEMO_DURATION_SEC = 16;

interface SynthOutput {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
  engine: AudioSynthEngine;
}

/**
 * Real-Time Web Audio DSP Lab for Exhibit E-11 (VoiceMemo_44.wav).
 * Offloads 16s stereo PCM buffer synthesis to a dedicated Web Worker + Rust/WASM kernel,
 * then streams through live BiquadFilterNodes (High-Pass, Low-Pass, 180Hz Notch) + 1024-pt AnalyserNode.
 */
export class AudioForensicsDSP {
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private highpass: BiquadFilterNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private notch: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private isPlaying = false;
  private playStartCtxTime = 0;
  private offsetSeconds = 0;
  private engineLabel: AudioSynthEngine = 'JS·DSP';
  private synthPromise: Promise<SynthOutput> | null = null;
  private filters: AudioFilterParams = {
    highpassHz: 40,
    lowpassHz: 9500,
    notchEnabled: false,
  };

  public getEngineLabel(): AudioSynthEngine {
    return this.engineLabel;
  }

  public prewarm(sampleRate = 48000): Promise<AudioSynthEngine> {
    return this.getOrSynthArrays(sampleRate).then((res) => res.engine);
  }

  private getOrSynthArrays(sampleRate: number): Promise<SynthOutput> {
    if (this.synthPromise) return this.synthPromise;

    this.synthPromise = this.synthViaWorkerOrFallback(sampleRate).then((out) => {
      this.engineLabel = out.engine;
      return out;
    });
    return this.synthPromise;
  }

  private async synthViaWorkerOrFallback(sampleRate: number): Promise<SynthOutput> {
    if (typeof Worker !== 'undefined') {
      try {
        return await new Promise<SynthOutput>((resolve, reject) => {
          const worker = new Worker(new URL('./audioSynth.worker.ts', import.meta.url), {
            type: 'module',
          });
          const timeoutId = window.setTimeout(() => {
            worker.terminate();
            reject(new Error('AUDIO_WORKER_TIMEOUT'));
          }, 8000);

          worker.onmessage = (
            ev: MessageEvent<{
              ok: boolean;
              engine: AudioSynthEngine;
              leftBuffer: ArrayBuffer;
              rightBuffer: ArrayBuffer;
            }>,
          ) => {
            window.clearTimeout(timeoutId);
            worker.terminate();
            if (!ev.data?.ok) {
              reject(new Error('AUDIO_WORKER_ERROR'));
              return;
            }
            resolve({
              left: new Float32Array(ev.data.leftBuffer),
              right: new Float32Array(ev.data.rightBuffer),
              sampleRate,
              engine: ev.data.engine,
            });
          };

          worker.onerror = (err) => {
            window.clearTimeout(timeoutId);
            worker.terminate();
            reject(err);
          };

          worker.postMessage({
            id: 1,
            sampleRate,
            durationSec: MEMO_DURATION_SEC,
          });
        });
      } catch {
        // Fall through cleanly if Worker fails
      }
    }

    const wasmOut = await synthVoiceMemoWithWasm(sampleRate, MEMO_DURATION_SEC);
    if (wasmOut) {
      return {
        left: wasmOut.left,
        right: wasmOut.right,
        sampleRate,
        engine: 'RUST·WASM',
      };
    }

    return {
      ...this.buildVoiceMemoArraysJs(sampleRate),
      sampleRate,
      engine: 'JS·DSP',
    };
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = this.filters.highpassHz;
    highpass.Q.value = 0.85;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = this.filters.lowpassHz;
    lowpass.Q.value = 0.85;

    const notch = ctx.createBiquadFilter();
    notch.type = 'notch';
    notch.frequency.value = 180;
    notch.Q.value = this.filters.notchEnabled ? 6.0 : 0.01;

    const gain = ctx.createGain();
    gain.gain.value = 0.72;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.76;

    highpass.connect(lowpass);
    lowpass.connect(notch);
    notch.connect(gain);
    gain.connect(analyser);
    analyser.connect(ctx.destination);

    this.highpass = highpass;
    this.lowpass = lowpass;
    this.notch = notch;
    this.gain = gain;
    this.analyser = analyser;

    return ctx;
  }

  private buildVoiceMemoArraysJs(sr: number): { left: Float32Array; right: Float32Array } {
    const len = sr * MEMO_DURATION_SEC;
    const left = new Float32Array(len);
    const right = new Float32Array(len);

    for (let ch = 0; ch < 2; ch++) {
      const out = ch === 0 ? left : right;
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lpRain = 0;
      let hpPrev = 0;
      let hpInPrev = 0;

      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const white = Math.random() * 2 - 1;

        b0 = 0.996 * b0 + white * 0.04;
        b1 = 0.985 * b1 + white * 0.05;
        const rumble = (b0 + b1) * 0.55 + Math.sin(2 * Math.PI * 62 * t) * 0.14;
        const hum180 =
          Math.sin(2 * Math.PI * 180 * t) * 0.16 + Math.sin(2 * Math.PI * 360 * t) * 0.03;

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
          const f1 = Math.sin(2 * Math.PI * 415 * t) * 0.55 + Math.sin(2 * Math.PI * 830 * t) * 0.22;
          const f2 =
            Math.sin(2 * Math.PI * 523.25 * t) * 0.48 + Math.sin(2 * Math.PI * 1046.5 * t) * 0.18;
          const echo =
            Math.sin(2 * Math.PI * 415 * (t - 0.18)) * 0.18 +
            Math.sin(2 * Math.PI * 523.25 * (t - 0.18)) * 0.16;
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
            Math.sin(2 * Math.PI * 780 * t) * 0.35 +
            Math.sin(2 * Math.PI * 1240 * t) * 0.28 +
            b2 * 0.32;
          voice = formant * pulse * 0.14;
        }

        let boltClick = 0;
        if (t >= 14.1 && t <= 14.24) {
          const dt = t - 14.1;
          boltClick =
            (Math.sin(2 * Math.PI * 1850 * dt) * 0.5 + white * 0.4) *
            Math.exp(-dt * 42) *
            0.28;
        }

        const stereoSpread = ch === 0 ? 1 : 0.96;
        out[i] = Math.max(
          -0.95,
          Math.min(0.95, (rumble + hum180 + rainHiss + horn + voice + boltClick) * stereoSpread),
        );
      }
    }
    return { left, right };
  }

  public async play(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || !this.highpass) return;

    if (!this.buffer) {
      const synth = await this.getOrSynthArrays(ctx.sampleRate);
      if (synth.sampleRate === ctx.sampleRate && synth.left.length === ctx.sampleRate * MEMO_DURATION_SEC) {
        const buf = ctx.createBuffer(2, synth.left.length, ctx.sampleRate);
        buf.getChannelData(0).set(synth.left);
        buf.getChannelData(1).set(synth.right);
        this.buffer = buf;
      } else {
        const wasmExact = await synthVoiceMemoWithWasm(ctx.sampleRate, MEMO_DURATION_SEC);
        const arrays = wasmExact ?? this.buildVoiceMemoArraysJs(ctx.sampleRate);
        this.engineLabel = wasmExact ? 'RUST·WASM' : 'JS·DSP';
        const buf = ctx.createBuffer(2, arrays.left.length, ctx.sampleRate);
        buf.getChannelData(0).set(arrays.left);
        buf.getChannelData(1).set(arrays.right);
        this.buffer = buf;
      }
    }

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.stopSourceOnly();

    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.loop = true;
    src.connect(this.highpass);
    const startOffset = ((this.offsetSeconds % MEMO_DURATION_SEC) + MEMO_DURATION_SEC) % MEMO_DURATION_SEC;
    src.start(0, startOffset);

    this.source = src;
    this.playStartCtxTime = ctx.currentTime - startOffset;
    this.isPlaying = true;
  }

  public pause(): void {
    if (!this.isPlaying || !this.ctx) return;
    this.offsetSeconds = this.getProgress();
    this.stopSourceOnly();
    this.isPlaying = false;
  }

  public seek(seconds: number): void {
    this.offsetSeconds = Math.max(0, Math.min(MEMO_DURATION_SEC, seconds));
    if (this.isPlaying) {
      void this.play();
    }
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public getProgress(): number {
    if (!this.isPlaying || !this.ctx) return this.offsetSeconds;
    const elapsed = this.ctx.currentTime - this.playStartCtxTime;
    return ((elapsed % MEMO_DURATION_SEC) + MEMO_DURATION_SEC) % MEMO_DURATION_SEC;
  }

  public setFilters(next: AudioFilterParams): void {
    this.filters = { ...next };
    if (!this.ctx || !this.highpass || !this.lowpass || !this.notch) return;
    const now = this.ctx.currentTime;
    this.highpass.frequency.setTargetAtTime(next.highpassHz, now, 0.04);
    this.lowpass.frequency.setTargetAtTime(next.lowpassHz, now, 0.04);
    this.notch.Q.setTargetAtTime(next.notchEnabled ? 6.5 : 0.01, now, 0.04);
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  /**
   * Computes real-time forensic Signal-to-Noise clarity (0 - 100%).
   * Sweet spot: High-Pass 280-560 Hz (cuts bogie rumble), Low-Pass 1900-3400 Hz (cuts rain hiss),
   * and 180 Hz AC Hum Notch enabled.
   */
  public static computeSNR(f: AudioFilterParams): number {
    let score = 20;

    if (f.highpassHz >= 280 && f.highpassHz <= 580) {
      score += 32;
    } else if (f.highpassHz >= 180 && f.highpassHz <= 720) {
      score += 18;
    } else if (f.highpassHz > 720) {
      score -= 10;
    }

    if (f.lowpassHz >= 1900 && f.lowpassHz <= 3400) {
      score += 32;
    } else if (f.lowpassHz >= 1500 && f.lowpassHz <= 4800) {
      score += 18;
    } else if (f.lowpassHz < 1500) {
      score -= 8;
    }

    if (f.notchEnabled) {
      score += 16;
    }

    return Math.max(8, Math.min(100, Math.round(score)));
  }

  private stopSourceOnly(): void {
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.source = null;
    }
  }

  public dispose(): void {
    this.pause();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.buffer = null;
    this.synthPromise = null;
  }
}
