import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioWaveform, CheckCircle2, Pause, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  AudioForensicsDSP,
  type AudioSynthEngine,
  MEMO_DURATION_SEC,
} from '../../engine/audio/audioForensicsDSP';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

interface AudioLabStationProps {
  isFound: boolean;
  onDiscover: () => void;
}

const SPEC_W = 820;
const SPEC_H = 260;

export function AudioLabStation({ isFound, onDiscover }: AudioLabStationProps) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [highpassHz, setHighpassHz] = useState(isFound ? 380 : 40);
  const [lowpassHz, setLowpassHz] = useState(isFound ? 2600 : 9500);
  const [notchEnabled, setNotchEnabled] = useState(isFound);
  const [engineLabel, setEngineLabel] = useState<AudioSynthEngine>('JS·DSP');

  const dspRef = useRef<AudioForensicsDSP | null>(null);
  const specCanvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastUiProgressMsRef = useRef<number>(0);
  const freqBinsRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(new ArrayBuffer(512)));

  const snr = useMemo(
    () => AudioForensicsDSP.computeSNR({ highpassHz, lowpassHz, notchEnabled }),
    [highpassHz, lowpassHz, notchEnabled]
  );

  // Initialize & dispose Web Audio DSP instance + prewarm off-thread Rust/WASM synth cleanly
  useEffect(() => {
    let active = true;
    const dsp = new AudioForensicsDSP();
    dspRef.current = dsp;
    dsp.setFilters({ highpassHz, lowpassHz, notchEnabled });
    void dsp.prewarm().then((label) => {
      if (active) setEngineLabel(label);
    });
    return () => {
      active = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      dsp.dispose();
      dspRef.current = null;
    };
  }, []);

  // Push filter EQ changes live to Web Audio BiquadFilterNodes
  useEffect(() => {
    dspRef.current?.setFilters({ highpassHz, lowpassHz, notchEnabled });
  }, [highpassHz, lowpassHz, notchEnabled]);

  // 60 FPS FFT Spectrogram + throttled (~10 Hz) timeline state sync to eliminate 60Hz React re-renders
  useEffect(() => {
    const renderLoop = (nowMs: number) => {
      const canvas = specCanvasRef.current;
      const dsp = dspRef.current;
      if (canvas && dsp) {
        const ctx = canvas.getContext('2d')!;
        const p = dsp.getProgress();
        if (nowMs - lastUiProgressMsRef.current >= 95) {
          lastUiProgressMsRef.current = nowMs;
          setProgress(p);
        }

        const active = dsp.getFrequencyData(freqBinsRef.current);
        drawSpectrum(ctx, freqBinsRef.current, active, highpassHz, lowpassHz, notchEnabled, p);
      }
      rafRef.current = requestAnimationFrame(renderLoop);
    };
    rafRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [highpassHz, lowpassHz, notchEnabled]);

  const togglePlay = async () => {
    const dsp = dspRef.current;
    if (!dsp) return;
    if (playing) {
      dsp.pause();
      setPlaying(false);
    } else {
      await dsp.play();
      setEngineLabel(dsp.getEngineLabel());
      setPlaying(true);
    }
  };

  const handleSealTranscript = () => {
    if (snr < 80 && !isFound) return;
    if (!isFound) monsoonAudio.playClueDiscovered();
    onDiscover();
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full overflow-y-auto px-2">
      <div className="w-full max-w-5xl space-y-2.5">
        {/* Live FFT Spectrogram Canvas */}
        <div className="bg-[#090c10] border border-cyan-800/50 p-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.8)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 font-mono-noir text-[10px] text-cyan-300 uppercase tracking-wider">
              <AudioWaveform className="w-3.5 h-3.5 text-cyan-400" />
              <span>VoiceMemo_44.wav · FFT Analyzer</span>
              <span className="px-1 py-0.5 rounded bg-cyan-950/90 border border-cyan-800/70 text-[8.5px] tracking-normal text-cyan-200/90">
                {engineLabel}
              </span>
            </div>
            <div className="font-mono-noir text-[10px] tracking-wider uppercase">
              <span className="text-stone-400 mr-1.5">Signal Clarity (SNR):</span>
              <span className={snr >= 80 ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                {snr}%
              </span>
            </div>
          </div>

          <canvas
            ref={specCanvasRef}
            width={SPEC_W}
            height={SPEC_H}
            className="w-full h-28 sm:h-32 border border-cyan-950 bg-[#05070a]"
          />

          {/* Scrubbable Playback Timeline */}
          <div className="mt-2 flex items-center gap-2.5">
            <button
              onClick={togglePlay}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/75 hover:bg-cyan-900/75 border border-cyan-400/70 text-cyan-100 font-mono-noir text-[10px] tracking-[0.12em] uppercase cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? 'Pause' : 'Play Master'}</span>
            </button>

            <input
              type="range"
              min={0}
              max={MEMO_DURATION_SEC}
              step={0.1}
              value={progress}
              onChange={(e) => {
                const v = Number(e.target.value);
                setProgress(v);
                dspRef.current?.seek(v);
              }}
              className="flex-1 accent-cyan-400 cursor-pointer"
            />

            <span className="font-mono-noir text-[10px] text-cyan-200 w-20 text-right">
              00:{progress.toFixed(1).padStart(4, '0')} / 16s
            </span>
          </div>
        </div>

        {/* EQ Filter Rack + Live Acoustic Transcript */}
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-2.5">
          {/* EQ Rack */}
          <div className="bg-[#0e1116] border border-stone-800 p-3 space-y-2 font-mono-noir text-[10px]">
            <div className="flex items-center justify-between border-b border-stone-800 pb-2">
              <span className="text-cyan-300 uppercase tracking-widest">DSP Bandpass EQ Rack</span>
              <button
                onClick={() => {
                  setHighpassHz(40);
                  setLowpassHz(9500);
                  setNotchEnabled(false);
                }}
                title="Reset EQ"
                className="text-stone-400 hover:text-cyan-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <div className="flex justify-between text-stone-200">
                <span>High-Pass (Cut Rumble)</span>
                <span className="text-cyan-300">{highpassHz} Hz</span>
              </div>
              <input
                type="range"
                min={20}
                max={1200}
                step={20}
                value={highpassHz}
                onChange={(e) => setHighpassHz(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-stone-200">
                <span>Low-Pass (Cut Rain Hiss)</span>
                <span className="text-cyan-300">{lowpassHz} Hz</span>
              </div>
              <input
                type="range"
                min={1200}
                max={10000}
                step={100}
                value={lowpassHz}
                onChange={(e) => setLowpassHz(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-stone-300">180 Hz AC Hum Notch</span>
              <button
                onClick={() => setNotchEnabled((n) => !n)}
                className={`px-3 py-1 border text-[10px] uppercase tracking-wider cursor-pointer ${
                  notchEnabled
                    ? 'bg-cyan-900/60 border-cyan-400 text-cyan-100'
                    : 'bg-[#14171d] border-stone-700 text-stone-400'
                }`}
              >
                {notchEnabled ? 'Engaged' : 'Bypassed'}
              </button>
            </div>
          </div>

          {/* Progressive Decoded Acoustic Transcript */}
          <div className="bg-[#0d0f13] border border-stone-800 p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-stone-800 pb-1.5 mb-2">
                <span className="font-mono-noir text-[10px] uppercase tracking-widest text-amber-300">
                  Isolated Acoustic Transcript (21:41 – 21:44 IST)
                </span>
                <span className="font-mono-noir text-[10px] text-stone-400">
                  {snr >= 80 ? 'CRYSTAL LOCK' : snr >= 52 ? 'PARTIAL SIGNAL' : 'HEAVY NOISE MASK'}
                </span>
              </div>

              <div className="font-mono-noir text-[11px] leading-snug space-y-1.5">
                {snr < 52 ? (
                  <p className="text-stone-500">
                    [04.0s] ~~~~ &lt;HEAVY RAIN & BOGIE RUMBLE MASKING SIGNAL&gt; ~~~~
                    <br />
                    [08.2s] "...w█t██... ████..." &lt;180 Hz AC HUM INTERFERENCE&gt;
                    <br />
                    [14.1s] &lt;UNRESOLVED METALLIC TRANSIENT&gt;
                  </p>
                ) : snr < 80 ? (
                  <p className="text-amber-200/80">
                    [04.0s] ...[LOW TRAIN HORN ECHOING IN TUNNEL]...
                    <br />
                    [08.2s] "...carafe... water... K██..." (whisper obscured by rain hiss)
                    <br />
                    [14.1s] ...[SHARP CORRIDOR LATCH CLICK]...
                  </p>
                ) : (
                  <div className="text-emerald-200 space-y-1.5">
                    <p>
                      <span className="text-cyan-300 font-bold">[04.0s]</span>{' '}
                      <strong>WAG-9 TWIN-TONE BANKER HORN (415Hz/523Hz)</strong> — Tunnel #14 echo
                      profile places train halted at <strong>MONKEY HILL (21:42 HRS)</strong>!
                    </p>
                    <p>
                      <span className="text-cyan-300 font-bold">[08.2s]</span>{' '}
                      <em>“...water carafe... Kav—”</em> (Victim’s dying whisper)
                    </p>
                    <p>
                      <span className="text-cyan-300 font-bold">[14.1s]</span>{' '}
                      <strong>EXTERIOR T-KEY CORRIDOR BOLT CLICK</strong> — Proves door was locked
                      25 minutes BEFORE the staged 22:11 wristwatch!
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-2 pt-2 border-t border-stone-800 flex items-center justify-between gap-2">
              <span className="font-mono-noir text-[9px] text-stone-400">
                Band: HP 300–550 Hz · LP 2–3.2k Hz · Notch ON
              </span>
              <button
                onClick={handleSealTranscript}
                disabled={snr < 80 && !isFound}
                className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 border font-mono-noir text-[10px] tracking-[0.14em] uppercase transition ${
                  isFound
                    ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-300 cursor-default'
                    : snr >= 80
                    ? 'bg-emerald-700/40 hover:bg-emerald-700/60 border-emerald-400 text-emerald-50 cursor-pointer'
                    : 'bg-[#15171c] border-stone-800 text-stone-500 cursor-not-allowed'
                }`}
              >
                {isFound ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>{isFound ? 'Transcript Sealed' : 'Seal Audio Clue'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function drawSpectrum(
  ctx: CanvasRenderingContext2D,
  bins: Uint8Array,
  active: boolean,
  highpassHz: number,
  lowpassHz: number,
  notchEnabled: boolean,
  progress: number
): void {
  ctx.fillStyle = '#05080c';
  ctx.fillRect(0, 0, SPEC_W, SPEC_H);

  // Grid lines & timeline event markers
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.lineWidth = 1;
  for (let y = 40; y < SPEC_H; y += 45) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SPEC_W, y);
    ctx.stroke();
  }

  // Shaded filter cut zones (visualizing High-Pass & Low-Pass across 0..6000 Hz display span)
  const maxDisplayHz = 6000;
  const hpX = Math.min(SPEC_W, (highpassHz / maxDisplayHz) * SPEC_W);
  const lpX = Math.min(SPEC_W, (lowpassHz / maxDisplayHz) * SPEC_W);

  ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
  ctx.fillRect(0, 0, hpX, SPEC_H);
  if (lpX < SPEC_W) {
    ctx.fillRect(lpX, 0, SPEC_W - lpX, SPEC_H);
  }

  // Notch band around 180 Hz
  if (notchEnabled) {
    const nx = (180 / maxDisplayHz) * SPEC_W;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
    ctx.fillRect(nx - 6, 0, 12, SPEC_H);
  }

  // Draw live FFT bars (or expressive idle preview bars before Play is pressed)
  const barCount = 96;
  const barW = SPEC_W / barCount;
  for (let i = 0; i < barCount; i++) {
    const hz = (i / barCount) * maxDisplayHz;
    let mag = 0;
    if (active) {
      const binIdx = Math.min(bins.length - 1, Math.floor((hz / 22050) * bins.length));
      mag = bins[binIdx] / 255;
    } else {
      // Informative resting spectral signature showing rumble + horn + hiss peaks
      const rumble = Math.exp(-hz / 240) * 0.55;
      const hornPeak = Math.exp(-Math.pow((hz - 470) / 140, 2)) * 0.65;
      const voicePeak = Math.exp(-Math.pow((hz - 1250) / 360, 2)) * 0.42;
      const rain = hz > 3200 ? 0.28 : 0.08;
      mag = Math.min(0.92, rumble + hornPeak + voicePeak + rain);
    }

    const inPassband = hz >= highpassHz && hz <= lowpassHz;
    const barH = Math.max(4, mag * (SPEC_H - 36));
    ctx.fillStyle = inPassband ? '#22d3ee' : 'rgba(100, 116, 139, 0.38)';
    ctx.fillRect(i * barW + 1, SPEC_H - 22 - barH, barW - 2, barH);
  }

  // Cut boundary vertical markers
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hpX, 0);
  ctx.lineTo(hpX, SPEC_H);
  if (lpX < SPEC_W) {
    ctx.moveTo(lpX, 0);
    ctx.lineTo(lpX, SPEC_H);
  }
  ctx.stroke();

  // Frequency axis labels
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 10px monospace';
  for (const f of [0, 500, 1000, 2000, 3000, 4000, 5000]) {
    const fx = (f / maxDisplayHz) * SPEC_W;
    ctx.fillText(`${f}Hz`, fx + 4, SPEC_H - 6);
  }

  // Active playhead indicator
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(`PLAYHEAD: ${progress.toFixed(1)}s`, SPEC_W - 115, 16);
}
