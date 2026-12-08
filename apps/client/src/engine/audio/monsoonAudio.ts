import type { AudioMix } from '../../store/officeStore';

/**
 * Procedural Noir Monsoon & Bureau Foley Audio Engine.
 * Synthesizes steady window rain, distant rolling thunder, analog wall clock ticks,
 * soft ceiling fan/lamp hum, metallic brass lamp click, and authentic twin-bell rotary phone ring.
 */
class MonsoonAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private thunderGain: GainNode | null = null;
  private clockGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private clockTimer: number | null = null;
  private ringInterval: number | null = null;
  private isInitialized = false;
  private isMuted = false;
  private tickPhase = false;
  private lastPencilTick = 0;
  private mix: AudioMix = {
    master: 0.72,
    rain: 0.78,
    thunder: 0.75,
    clock: 0.42,
    hum: 0.35,
  };

  public init(initialMix: AudioMix, muted: boolean): void {
    this.mix = { ...initialMix };
    this.isMuted = muted;

    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.applyMix();
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    // 1. Monsoon Rain Layer (Stereo sculpted brown + pink noise + glass patter)
    const rainGain = ctx.createGain();
    rainGain.connect(masterGain);
    this.rainGain = rainGain;
    this.startRainBed(ctx, rainGain);

    // 2. Thunder bus
    const thunderGain = ctx.createGain();
    thunderGain.connect(masterGain);
    this.thunderGain = thunderGain;

    // 3. Analog Clock bus
    const clockGain = ctx.createGain();
    clockGain.connect(masterGain);
    this.clockGain = clockGain;
    this.startClockTicks();

    // 4. Ceiling fan & warm tungsten transformer ambience
    const humGain = ctx.createGain();
    humGain.connect(masterGain);
    this.humGain = humGain;
    this.startRoomHum(ctx, humGain);

    this.isInitialized = true;
    this.applyMix();

    // Gentle fade-in into the room
    const targetMaster = this.isMuted ? 0 : this.mix.master;
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, targetMaster), ctx.currentTime + 1.8);
  }

  private startRainBed(ctx: AudioContext, dest: GainNode): void {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }

    // Exterior heavy downpour (low-muffled through thick bureau glass)
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = buffer;
    bodySrc.loop = true;

    const bodyLowpass = ctx.createBiquadFilter();
    bodyLowpass.type = 'lowpass';
    bodyLowpass.frequency.value = 620;
    bodyLowpass.Q.value = 0.7;

    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.85;

    bodySrc.connect(bodyLowpass);
    bodyLowpass.connect(bodyGain);
    bodyGain.connect(dest);
    bodySrc.start();

    // Glass droplet shimmer (high-passed delicate texture)
    const glassSrc = ctx.createBufferSource();
    glassSrc.buffer = buffer;
    glassSrc.loop = true;

    const glassBand = ctx.createBiquadFilter();
    glassBand.type = 'bandpass';
    glassBand.frequency.value = 2600;
    glassBand.Q.value = 0.8;

    const glassGain = ctx.createGain();
    glassGain.gain.value = 0.24;

    glassSrc.connect(glassBand);
    glassBand.connect(glassGain);
    glassGain.connect(dest);
    glassSrc.start(0, 1.3);
  }

  private startRoomHum(ctx: AudioContext, dest: GainNode): void {
    // Warm subtle 50Hz Indian mains / ceiling fan resonance
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 50;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 100;

    // Gentle fan blade amplitude modulation (~2.2 Hz)
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 2.1;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.012;

    const g1 = ctx.createGain();
    g1.gain.value = 0.045;
    const g2 = ctx.createGain();
    g2.gain.value = 0.012;

    lfo.connect(lfoDepth);
    lfoDepth.connect(g1.gain);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(dest);
    g2.connect(dest);

    osc1.start();
    osc2.start();
    lfo.start();
  }

  private startClockTicks(): void {
    if (this.clockTimer !== null) {
      window.clearInterval(this.clockTimer);
    }
    this.clockTimer = window.setInterval(() => {
      if (!this.ctx || !this.clockGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      this.tickPhase = !this.tickPhase;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.tickPhase ? 1650 : 1320, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.018);

      filter.type = 'bandpass';
      filter.frequency.value = this.tickPhase ? 2100 : 1750;
      filter.Q.value = 3.2;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.clockGain);

      osc.start(now);
      osc.stop(now + 0.04);
    }, 1000);
  }

  public playThunder(delaySeconds = 1.6): void {
    if (!this.ctx || !this.thunderGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const startTime = ctx.currentTime + delaySeconds;
    const duration = 4.6;

    const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 5.2;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, startTime);
    filter.frequency.exponentialRampToValueAtTime(52, startTime + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.55, startTime + 0.18);
    env.gain.linearRampToValueAtTime(0.32, startTime + 0.85);
    env.gain.linearRampToValueAtTime(0.42, startTime + 1.45);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.thunderGain);

    src.start(startTime);
    src.stop(startTime + duration + 0.05);
  }

  public playLampSwitch(on: boolean): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Crisp brass pull-chain / toggle click
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 920 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.025);

    env.gain.setValueAtTime(0.16, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playStationShift(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Soft tactile cloth/paper movement brush
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 1.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.065, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
  }

  public setPhoneRing(active: boolean): void {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    if (!active) return;

    const triggerRingBurst = () => {
      if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const start = ctx.currentTime;
      // Classic Indian Bakelite twin-bell double-burst cadence (0.4s ring, 0.2s pause, 0.4s ring)
      this.playSingleBellBurst(ctx, this.masterGain, start, 0.42);
      this.playSingleBellBurst(ctx, this.masterGain, start + 0.62, 0.42);
    };

    triggerRingBurst();
    this.ringInterval = window.setInterval(triggerRingBurst, 2800);
  }

  private playSingleBellBurst(ctx: AudioContext, dest: GainNode, start: number, duration: number): void {
    const carrier1 = ctx.createOscillator();
    const carrier2 = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();

    carrier1.type = 'sine';
    carrier1.frequency.value = 1180;
    carrier2.type = 'triangle';
    carrier2.frequency.value = 1520;

    // 22 Hz clapper strike modulation
    mod.type = 'square';
    mod.frequency.value = 22;
    modGain.gain.value = 0.08;

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.11, start + 0.02);
    env.gain.setValueAtTime(0.11, start + duration - 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    mod.connect(modGain);
    modGain.connect(env.gain);
    carrier1.connect(env);
    carrier2.connect(env);
    env.connect(dest);

    carrier1.start(start);
    carrier2.start(start);
    mod.start(start);
    carrier1.stop(start + duration + 0.02);
    carrier2.stop(start + duration + 0.02);
    mod.stop(start + duration + 0.02);
  }

  public playPaperPickup(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.09;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + dur);
    bp.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playPaperFlip(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Part 1: Crisp swoosh turn
    const dur1 = 0.11;
    const len1 = Math.floor(ctx.sampleRate * dur1);
    const buf1 = ctx.createBuffer(1, len1, ctx.sampleRate);
    const d1 = buf1.getChannelData(0);
    for (let i = 0; i < len1; i++) {
      d1[i] = (Math.random() * 2 - 1) * Math.sin((i / len1) * Math.PI);
    }
    const src1 = ctx.createBufferSource();
    src1.buffer = buf1;
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(1250, now);
    bp1.frequency.exponentialRampToValueAtTime(2800, now + dur1);
    bp1.Q.value = 0.9;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.12, now);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + dur1);
    src1.connect(bp1);
    bp1.connect(g1);
    g1.connect(this.masterGain);
    src1.start(now);

    // Part 2: Settle snap at +0.095s
    const snapStart = now + 0.095;
    const dur2 = 0.055;
    const len2 = Math.floor(ctx.sampleRate * dur2);
    const buf2 = ctx.createBuffer(1, len2, ctx.sampleRate);
    const d2 = buf2.getChannelData(0);
    for (let i = 0; i < len2; i++) {
      d2[i] = (Math.random() * 2 - 1) * Math.exp((-i / len2) * 4.5);
    }
    const src2 = ctx.createBufferSource();
    src2.buffer = buf2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.14, snapStart);
    g2.gain.exponentialRampToValueAtTime(0.0001, snapStart + dur2);
    src2.connect(lp);
    lp.connect(g2);
    g2.connect(this.masterGain);
    src2.start(snapStart);
  }

  public playPaperSnap(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.065;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 5.0);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2600;
    hp.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);

    // Subtle crisp scotch-tape click
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    og.gain.setValueAtTime(0.08, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playPencilStroke(speed = 1): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastPencilTick < 45) return;
    this.lastPencilTick = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.045;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const grit = Math.random() > 0.72 ? 1.35 : 0.7;
      data[i] = (Math.random() * 2 - 1) * grit * Math.sin((i / len) * Math.PI);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2800 + Math.min(1800, speed * 260);
    bp.Q.value = 2.4;

    const gain = ctx.createGain();
    const vol = Math.min(0.11, 0.035 + speed * 0.015);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playClueDiscovered(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Low noir cello fifth + warm brass chime
    const freqs = [146.83, 220.0, 329.63, 440.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.09 : 0.055, now + idx * 0.06 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 1.4);
    });
  }

  public playPinClick(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.032);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  public playDramaticImpact(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Deep sub-bass drop (95Hz -> 34Hz)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.75);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.2);

    // Muted dark cello minor-second stab (146.83Hz + 155.56Hz)
    [146.83, 155.56].forEach((freq) => {
      const osc = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.exponentialRampToValueAtTime(190, now + 0.95);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      osc.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.1);
    });
  }

  public playGavelSlam(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [0, 0.22].forEach((offset, idx) => {
      const t = now + offset;
      // Short bandpass-filtered crack
      const dur = 0.075;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 6.5);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = idx === 0 ? 1150 : 980;
      bp.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain!);
      noise.start(t);

      // Woody mahogany body resonance (260Hz -> 90Hz)
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(260, t);
      body.frequency.exponentialRampToValueAtTime(90, t + 0.11);
      bg.gain.setValueAtTime(0.22, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      body.connect(bg);
      bg.connect(this.masterGain!);
      body.start(t);
      body.stop(t + 0.15);
    });
  }

  public playDialToneHangup(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Sharp Bakelite handset click
    const clickDur = 0.04;
    const clickLen = Math.floor(ctx.sampleRate * clickDur);
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      clickData[i] = (Math.random() * 2 - 1) * Math.exp((-i / clickLen) * 7.5);
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.value = 1450;
    clickFilter.Q.value = 2.0;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.22, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + clickDur);
    clickSrc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickSrc.start(now);

    // Steady Indian/ITU 400Hz flat dial tone fading smoothly after 1.6s
    const toneStart = now + 0.12;
    const toneOsc = ctx.createOscillator();
    const toneFilter = ctx.createBiquadFilter();
    const toneGain = ctx.createGain();
    toneOsc.type = 'sine';
    toneOsc.frequency.setValueAtTime(400, toneStart);
    toneFilter.type = 'bandpass';
    toneFilter.frequency.value = 420;
    toneFilter.Q.value = 1.4;

    toneGain.gain.setValueAtTime(0.0001, toneStart);
    toneGain.gain.linearRampToValueAtTime(0.075, toneStart + 0.04);
    toneGain.gain.setValueAtTime(0.075, toneStart + 1.25);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, toneStart + 1.65);

    toneOsc.connect(toneFilter);
    toneFilter.connect(toneGain);
    toneGain.connect(this.masterGain);
    toneOsc.start(toneStart);
    toneOsc.stop(toneStart + 1.7);
  }

  public playStringTie(): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.06);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public updateMix(mix: AudioMix, muted: boolean): void {
    this.mix = { ...mix };
    this.isMuted = muted;
    this.applyMix();
  }

  private applyMix(): void {
    if (!this.ctx || !this.masterGain || !this.rainGain || !this.thunderGain || !this.clockGain || !this.humGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const masterTarget = this.isMuted ? 0.0001 : Math.max(0.0001, this.mix.master);
    this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.08);
    this.rainGain.gain.setTargetAtTime(this.mix.rain * 0.9, now, 0.08);
    this.thunderGain.gain.setTargetAtTime(this.mix.thunder * 0.95, now, 0.08);
    this.clockGain.gain.setTargetAtTime(this.mix.clock * 0.85, now, 0.08);
    this.humGain.gain.setTargetAtTime(this.mix.hum * 0.85, now, 0.08);
  }
}

export const monsoonAudio = new MonsoonAudioEngine();
