import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RotateCcw, Sliders } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { loadEvidenceImage } from '../../utils/evidenceAssets';
import {
  createDarkroomProcessor,
  crushNegativeWithWasm,
  type DarkroomWasmProcessor,
} from '../../engine/wasm/forensicsWasm';

interface DarkroomStationProps {
  isFound: boolean;
  onDiscover: () => void;
}

const IMG_W = 840;
const IMG_H = 472;

export function DarkroomStation({ isFound, onDiscover }: DarkroomStationProps) {
  const [exposure, setExposure] = useState(isFound ? 3.2 : 0.2);
  const [gamma, setGamma] = useState(isFound ? 1.85 : 1.0);
  const [contrast, setContrast] = useState(isFound ? 1.3 : 1.0);
  const [denoise, setDenoise] = useState(isFound ? 70 : 15);
  const [sourceLoaded, setSourceLoaded] = useState(false);
  const [engineMode, setEngineMode] = useState<'RUST·WASM' | 'JS·LUT'>('JS·LUT');

  const outputCanvasRef = useRef<HTMLCanvasElement>(null);
  const histCanvasRef = useRef<HTMLCanvasElement>(null);
  const rawBufferRef = useRef<Uint8ClampedArray | null>(null);
  const wasmProcRef = useRef<DarkroomWasmProcessor | null>(null);
  const outImgRef = useRef<ImageData | null>(null);
  const histBinsRef = useRef<Uint32Array>(new Uint32Array(64));
  const lutRef = useRef<Uint8Array>(new Uint8Array(256));

  const inSweetSpot = exposure >= 2.2 && gamma >= 1.4 && contrast >= 1.1;

  // Load Monkey Hill Night Surveillance photo, crush via Rust/WASM, and pin persistent WASM frame buffers
  useEffect(() => {
    let cancelled = false;
    void loadEvidenceImage('/evidence/e13_monkey_hill_night.webp').then(async (img) => {
      if (cancelled) return;
      const off = document.createElement('canvas');
      off.width = IMG_W;
      off.height = IMG_H;
      const ctx = off.getContext('2d')!;
      ctx.drawImage(img, 0, 0, IMG_W, IMG_H);

      const srcData = ctx.getImageData(0, 0, IMG_W, IMG_H).data;
      let raw = await crushNegativeWithWasm(srcData);
      if (cancelled) return;

      if (!raw) {
        raw = new Uint8ClampedArray(srcData.length);
        for (let i = 0; i < srcData.length; i += 4) {
          raw[i] = Math.round(srcData[i] * 0.085);
          raw[i + 1] = Math.round(srcData[i + 1] * 0.072);
          raw[i + 2] = Math.round(srcData[i + 2] * 0.075);
          raw[i + 3] = 255;
        }
      }

      const proc = await createDarkroomProcessor(IMG_W, IMG_H, raw);
      if (cancelled) {
        proc?.dispose();
        return;
      }

      wasmProcRef.current?.dispose();
      wasmProcRef.current = proc;
      rawBufferRef.current = raw;
      setEngineMode(proc ? 'RUST·WASM' : 'JS·LUT');
      setSourceLoaded(true);
    }).catch(() => undefined);

    return () => {
      cancelled = true;
      wasmProcRef.current?.dispose();
      wasmProcRef.current = null;
    };
  }, []);

  // Zero-alloc real-time pixel exposure/gamma/contrast/denoise enlarger processing + histogram
  useEffect(() => {
    const raw = rawBufferRef.current;
    const outCanvas = outputCanvasRef.current;
    if (!raw || !outCanvas || !sourceLoaded) return;

    const ctx = outCanvas.getContext('2d')!;
    if (!outImgRef.current) {
      outImgRef.current = ctx.createImageData(IMG_W, IMG_H);
    }
    const outImg = outImgRef.current;
    const dst = outImg.data;
    const hist = histBinsRef.current;

    const usedWasm = wasmProcRef.current?.process(
      exposure,
      gamma,
      contrast,
      denoise,
      dst,
      hist,
    );

    if (!usedWasm) {
      hist.fill(0);
      const expMul = Math.pow(2, exposure);
      const invGamma = 1 / Math.max(0.4, gamma);
      const lut = lutRef.current;
      for (let val = 0; val < 256; val++) {
        let v = (val / 255) * expMul;
        v = v / (1 + v * 0.42);
        v = Math.pow(Math.max(0, v), invGamma);
        v = Math.max(0, Math.min(1, (v - 0.34) * contrast + 0.34));
        lut[val] = Math.max(0, Math.min(255, Math.round(v * 255)));
      }

      const grainAmp = Math.max(0, 1 - denoise / 100) * 16;
      const useGrain = grainAmp > 0.5;
      for (let i = 0; i < raw.length; i += 4) {
        const n = useGrain ? Math.round((Math.random() - 0.5) * grainAmp) : 0;
        const r = Math.max(0, Math.min(255, lut[raw[i]] + n));
        const g = Math.max(0, Math.min(255, lut[raw[i + 1]] + n));
        const b = Math.max(0, Math.min(255, lut[raw[i + 2]] + n));
        dst[i] = r;
        dst[i + 1] = g;
        dst[i + 2] = b;
        dst[i + 3] = 255;

        const bin = Math.min(63, Math.floor(((r * 299 + g * 587 + b * 114) * 63) / 255000));
        hist[bin] += 1;
      }
    }

    ctx.putImageData(outImg, 0, 0);

    // Authentic camera metadata bar
    ctx.fillStyle = 'rgba(8, 3, 3, 0.72)';
    ctx.fillRect(14, 14, 445, 28);
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 12px "IBM Plex Mono", monospace';
    ctx.fillText('CAM-MHLC-04 · MONKEY HILL CULVERT · 21:58:14 IST', 22, 32);

    const hCan = histCanvasRef.current;
    if (hCan) {
      const hCtx = hCan.getContext('2d')!;
      hCtx.fillStyle = '#0e0707';
      hCtx.fillRect(0, 0, 240, 72);
      const maxBin = Math.max(1, ...hist);
      for (let b = 0; b < 64; b++) {
        const bh = Math.min(66, (hist[b] / maxBin) * 66 * 2.2);
        hCtx.fillStyle = b > 48 ? '#fca5a5' : '#ef4444';
        hCtx.fillRect(b * 3.75, 72 - bh, 3, bh);
      }
    }
  }, [exposure, gamma, contrast, denoise, sourceLoaded]);

  const handlePrintAndSeal = () => {
    if (!inSweetSpot && !isFound) return;
    if (!isFound) monsoonAudio.playClueDiscovered();
    onDiscover();
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full overflow-y-auto px-2">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-3 items-center w-full max-w-5xl">
        {/* Darkroom Enlarger Canvas */}
        <div className="flex flex-col items-center">
          <canvas
            ref={outputCanvasRef}
            width={IMG_W}
            height={IMG_H}
            className="w-full max-w-[740px] max-h-[54vh] border-2 border-red-900/60 shadow-[0_0_50px_rgba(153,27,27,0.22)] bg-black object-contain"
            style={{ aspectRatio: `${IMG_W} / ${IMG_H}` }}
          />
          <p className="mt-1.5 font-mono-noir text-[10px] tracking-[0.13em] uppercase text-red-200/75 text-center">
            Safelight Processing: Lift Exposure (+2.2 EV or higher) &amp; Shadow Gamma to pull the Bhor Ghat culvert drop out of darkness.
          </p>
        </div>

        {/* Red Safelight Control Console */}
        <div className="bg-[#140909]/95 border border-red-900/50 p-3 space-y-2.5 shadow-xl">
          <div className="flex items-center justify-between border-b border-red-900/40 pb-2">
            <span className="font-mono-noir text-[11px] tracking-[0.18em] uppercase text-red-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              <span>Optical Enlarger</span>
              <span className="px-1 py-0.5 rounded bg-red-950/90 border border-red-800/70 text-[8.5px] tracking-normal text-red-200/90">
                {engineMode}
              </span>
            </span>
            <button
              onClick={() => {
                setExposure(0.2);
                setGamma(1.0);
                setContrast(1.0);
                setDenoise(15);
              }}
              title="Reset Darkroom Sliders"
              className="text-red-300/70 hover:text-red-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <div className="font-mono-noir text-[9px] tracking-widest uppercase text-red-300/70 mb-1">
              Live Luminance Histogram
            </div>
            <canvas
              ref={histCanvasRef}
              width={240}
              height={72}
              className="w-full h-16 border border-red-950 bg-[#0c0505]"
            />
          </div>

          <div className="space-y-2.5 font-mono-noir text-[10px]">
            <div>
              <div className="flex justify-between text-red-200">
                <span>Exposure (EV)</span>
                <span>+{exposure.toFixed(2)} EV</span>
              </div>
              <input
                type="range"
                min={0}
                max={4.0}
                step={0.05}
                value={exposure}
                onChange={(e) => setExposure(Number(e.target.value))}
                className="w-full accent-red-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-red-200">
                <span>Shadow Gamma</span>
                <span>{gamma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={2.6}
                step={0.05}
                value={gamma}
                onChange={(e) => setGamma(Number(e.target.value))}
                className="w-full accent-red-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-red-200">
                <span>Midtone Contrast</span>
                <span>{contrast.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={2.2}
                step={0.05}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-red-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-red-200">
                <span>Grain De-Noise</span>
                <span>{denoise}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={denoise}
                onChange={(e) => setDenoise(Number(e.target.value))}
                className="w-full accent-red-500 cursor-pointer"
              />
            </div>
          </div>

          <button
            onClick={handlePrintAndSeal}
            disabled={!inSweetSpot && !isFound}
            className={`w-full py-2.5 px-3 border font-mono-noir text-[11px] tracking-[0.14em] uppercase transition flex items-center justify-center gap-2 ${
              isFound
                ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-300 cursor-default'
                : inSweetSpot
                ? 'bg-red-700/45 hover:bg-red-700/65 border-red-400 text-red-50 cursor-pointer shadow-[0_0_24px_rgba(239,68,68,0.3)]'
                : 'bg-[#170c0c] border-red-950 text-stone-500 cursor-not-allowed'
            }`}
          >
            {isFound ? <CheckCircle2 className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            <span>{isFound ? 'Frame Printed & Sealed' : 'Print & Seal Frame'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
