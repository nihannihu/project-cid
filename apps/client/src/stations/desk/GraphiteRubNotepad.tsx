import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, LampDesk, RotateCcw, CheckCircle2 } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

interface GraphiteRubNotepadProps {
  isSolved: boolean;
  onDiscoverClue: () => void;
}

const CANVAS_W = 560;
const CANVAS_H = 640;

const INDENTED_LINES = [
  { text: 'MONKEY HILL (MHLC)', y: 248, size: 28, weight: 'bold' },
  { text: 'BRAKE HALT: 21:34 — 22:02', y: 292, size: 23, weight: 'bold' },
  { text: 'USE CENTRAL RLY T-KEY #04', y: 350, size: 23, weight: 'bold' },
  { text: 'SMASH WATCH TO  22:11', y: 396, size: 24, weight: 'bold' },
  { text: 'LOCK CORRIDOR LATCH FROM OUTSIDE', y: 442, size: 20, weight: 'bold' },
  { text: 'FOR ASHA — 18 NOV 2004', y: 506, size: 25, weight: 'bold' },
];

export function GraphiteRubNotepad({ isSolved, onDiscoverClue }: GraphiteRubNotepadProps) {
  const [mode, setMode] = useState<'pencil' | 'tilt'>('pencil');
  const [coveragePct, setCoveragePct] = useState(isSolved ? 100 : 0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const visibleCanvasRef = useRef<HTMLCanvasElement>(null);
  const graphiteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const indentMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const rubbedCellsRef = useRef<Set<string>>(new Set());
  const solvedTriggeredRef = useRef(isSolved);

  // Build offscreen graphite accumulator + embossed indent mask once
  useEffect(() => {
    const gCanvas = document.createElement('canvas');
    gCanvas.width = CANVAS_W;
    gCanvas.height = CANVAS_H;
    graphiteCanvasRef.current = gCanvas;

    const mCanvas = document.createElement('canvas');
    mCanvas.width = CANVAS_W;
    mCanvas.height = CANVAS_H;
    const mCtx = mCanvas.getContext('2d')!;
    mCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw indented handwriting grooves (dark subtle recessed edge + bright paper relief)
    mCtx.textAlign = 'left';
    for (const line of INDENTED_LINES) {
      mCtx.font = `${line.weight} ${line.size}px "Special Elite", "IBM Plex Mono", monospace`;
      // Recessed upper-left groove shadow
      mCtx.fillStyle = 'rgba(20, 18, 15, 0.72)';
      mCtx.fillText(line.text, 54 - 1.5, line.y - 1.5);
      // Uncoated white paper valley untouched by pencil lead
      mCtx.fillStyle = '#f2ebdc';
      mCtx.fillText(line.text, 54, line.y);
    }
    indentMaskCanvasRef.current = mCanvas;

    // If returning to an already-solved notepad, pre-shade the indented zone cleanly
    if (isSolved) {
      const gCtx = gCanvas.getContext('2d')!;
      gCtx.fillStyle = 'rgba(34, 32, 29, 0.62)';
      for (let sy = 212; sy <= 525; sy += 14) {
        gCtx.beginPath();
        gCtx.ellipse(280, sy, 232, 16, -0.05, 0, Math.PI * 2);
        gCtx.fill();
      }
      compositeVisible();
    }
  }, []);

  // Mobile gyroscope tilt support when in Lamp Tilt mode
  useEffect(() => {
    if (mode !== 'tilt') return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        const ry = Math.max(-26, Math.min(26, e.gamma * 0.8));
        const rx = Math.max(-22, Math.min(22, (e.beta - 45) * 0.7));
        setTilt({ rx, ry });
      }
    };
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [mode]);

  const compositeVisible = () => {
    const vis = visibleCanvasRef.current;
    const gCanvas = graphiteCanvasRef.current;
    const mCanvas = indentMaskCanvasRef.current;
    if (!vis || !gCanvas || !mCanvas) return;

    const ctx = vis.getContext('2d')!;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1. Lay down accumulated 2B charcoal strokes
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(gCanvas, 0, 0);

    // 2. Reveal indented paper grooves strictly underneath rubbed charcoal
    ctx.globalCompositeOperation = 'source-atop';
    ctx.drawImage(mCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  };

  const paintGraphiteSegment = (x0: number, y0: number, x1: number, y1: number) => {
    const gCanvas = graphiteCanvasRef.current;
    if (!gCanvas) return;
    const gCtx = gCanvas.getContext('2d')!;

    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 6));
    monsoonAudio.playPencilStroke(Math.min(6, dist / 6));

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;

      // Textured broad-side 2B graphite pencil smudge
      for (let g = 0; g < 7; g++) {
        const ox = (Math.random() - 0.5) * 34;
        const oy = (Math.random() - 0.5) * 18;
        const rx = 10 + Math.random() * 14;
        const ry = 5 + Math.random() * 7;
        gCtx.save();
        gCtx.translate(cx + ox, cy + oy);
        gCtx.rotate(-0.35 + (Math.random() - 0.5) * 0.25);
        gCtx.fillStyle = `rgba(36, 34, 31, ${0.11 + Math.random() * 0.14})`;
        gCtx.beginPath();
        gCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        gCtx.fill();
        gCtx.restore();
      }

      // Track coverage across indented region (x: 45..510, y: 210..530)
      if (cx >= 45 && cx <= 510 && cy >= 210 && cy <= 530) {
        const cellX = Math.floor((cx - 45) / 38); // 12 cols
        const cellY = Math.floor((cy - 210) / 40); // 8 rows -> 96 cells total
        rubbedCellsRef.current.add(`${cellX},${cellY}`);
      }
    }

    compositeVisible();

    const pct = Math.min(100, Math.round((rubbedCellsRef.current.size / 42) * 100));
    setCoveragePct(pct);

    if (pct >= 100 && !solvedTriggeredRef.current) {
      solvedTriggeredRef.current = true;
      onDiscoverClue();
    }
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'tilt') return;
    updateTiltFromStage(e);
  };

  const updateTiltFromStage = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
    const rx = Math.round(-ny * 24);
    const ry = Math.round(nx * 28);
    setTilt({ rx, ry });
    if ((Math.abs(rx) >= 12 || Math.abs(ry) >= 14) && !solvedTriggeredRef.current) {
      solvedTriggeredRef.current = true;
      onDiscoverClue();
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'tilt') return;
    updateTiltFromStage(e);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'pencil') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCanvasCoords(e);
    lastPosRef.current = pt;
    paintGraphiteSegment(pt.x, pt.y, pt.x + 1, pt.y + 1);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'pencil' || !drawingRef.current || !lastPosRef.current) return;
    const pt = getCanvasCoords(e);
    paintGraphiteSegment(lastPosRef.current.x, lastPosRef.current.y, pt.x, pt.y);
    lastPosRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const handleReset = () => {
    const gCanvas = graphiteCanvasRef.current;
    if (gCanvas) {
      gCanvas.getContext('2d')!.clearRect(0, 0, CANVAS_W, CANVAS_H);
    }
    rubbedCellsRef.current.clear();
    setCoveragePct(0);
    setTilt(mode === 'tilt' ? { rx: 14, ry: -20 } : { rx: 0, ry: 0 });
    compositeVisible();
  };

  // Grazing relief intensity when tilted under tungsten lamp
  const tiltStrength = useMemo(() => {
    if (mode !== 'tilt') return 0;
    const mag = Math.max(Math.abs(tilt.rx) / 14, Math.abs(tilt.ry) / 18);
    return Math.min(1, Math.max(0.78, mag));
  }, [mode, tilt]);

  const sheenPercent = Math.round(50 + (tilt.ry / 28) * 38);
  const grooveOffsetX = (tilt.ry / 28) * 2.2;
  const grooveOffsetY = (tilt.rx / 24) * 2.2;

  return (
    <div className="flex flex-col items-center w-full h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
        <button
          onClick={() => {
            monsoonAudio.playPaperPickup();
            setMode('pencil');
            setTilt({ rx: 0, ry: 0 });
          }}
          className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.14em] uppercase transition cursor-pointer ${
            mode === 'pencil'
              ? 'bg-amber-500/22 border-amber-400 text-amber-100 shadow'
              : 'bg-[#17130e] border-stone-700 text-stone-300 hover:text-amber-100'
          }`}
        >
          <Pencil className="w-3.5 h-3.5 text-amber-400" />
          <span>2B Graphite Pencil</span>
        </button>

        <button
          onClick={() => {
            monsoonAudio.playPaperPickup();
            setMode('tilt');
            setTilt({ rx: 14, ry: -20 });
            if (!solvedTriggeredRef.current) {
              solvedTriggeredRef.current = true;
              onDiscoverClue();
            }
          }}
          className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.14em] uppercase transition cursor-pointer ${
            mode === 'tilt'
              ? 'bg-amber-500/22 border-amber-400 text-amber-100 shadow'
              : 'bg-[#17130e] border-stone-700 text-stone-300 hover:text-amber-100'
          }`}
        >
          <LampDesk className="w-3.5 h-3.5 text-amber-400" />
          <span>Grazing Lamp Tilt</span>
        </button>

        {mode === 'tilt' && (
          <label className="flex items-center gap-2 px-3 py-1.5 bg-[#120f0c] border border-amber-500/45 font-mono-noir text-[10px] tracking-wider uppercase text-amber-200">
            <span>Lamp Angle</span>
            <input
              type="range"
              min={-28}
              max={28}
              value={tilt.ry}
              onChange={(e) => {
                const ry = Number(e.target.value);
                setTilt({ rx: 14, ry });
                if (Math.abs(ry) >= 14 && !solvedTriggeredRef.current) {
                  solvedTriggeredRef.current = true;
                  onDiscoverClue();
                }
              }}
              className="w-24 accent-amber-400 cursor-pointer"
            />
            <span className="w-9 text-right text-amber-300">{tilt.ry}°</span>
          </label>
        )}

        <button
          onClick={handleReset}
          title="Clear Graphite Sheet"
          className="flex items-center gap-1.5 px-3 py-2 bg-[#14100c] border border-stone-700/70 text-stone-300 hover:text-amber-200 font-mono-noir text-[10px] uppercase tracking-wider cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <div className="px-3 py-1.5 bg-[#120f0c] border border-stone-700/60 font-mono-noir text-[10px] tracking-wider uppercase text-amber-300">
          Rubbed: {coveragePct}%
        </div>

        {(isSolved || coveragePct >= 100) && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 font-mono-noir text-[10px] tracking-wider uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Indentation Recovered</span>
          </div>
        )}
      </div>

      {/* Physical Hotel Notepad Stage */}
      <div
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        className={`relative flex-1 w-full flex items-center justify-center py-4 px-4 overflow-visible ${
          mode === 'tilt' ? 'cursor-grab' : ''
        }`}
        style={{ perspective: '1200px' }}
      >
        <div
          className="relative shadow-[0_28px_70px_rgba(0,0,0,0.88)] transition-transform duration-150 ease-out shrink-0"
          style={{
            width: 'min(355px, 78vw, 43vh)',
            aspectRatio: '560 / 640',
            background: 'linear-gradient(170deg, #ede5d4 0%, #e1d6be 55%, #d5c6a8 100%)',
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {/* Sweeping Warm Tungsten Grazing Sheen */}
          {mode === 'tilt' && (
            <div
              className="pointer-events-none absolute inset-0 z-10 transition-all duration-150"
              style={{
                background: `linear-gradient(${105 + tilt.ry * 0.7}deg, rgba(20,12,4,0.22) ${Math.max(
                  0,
                  sheenPercent - 34
                )}%, rgba(255,206,128,0.42) ${sheenPercent}%, rgba(28,18,8,0.18) ${Math.min(
                  100,
                  sheenPercent + 34
                )}%)`,
              }}
            />
          )}
          {/* Spiral top glue strip */}
          <div className="h-5 w-full bg-[#3a2417] border-b-2 border-[#1f120b] flex items-center justify-between px-4">
            <span className="font-mono-noir text-[9px] tracking-[0.25em] text-amber-200/75 uppercase">
              EXHIBIT E-05B · PAD #02
            </span>
            <span className="font-mono-noir text-[9px] tracking-[0.2em] text-amber-200/75">
              PAGE 14
            </span>
          </div>

          {/* Faint notebook horizontal ruling */}
          <div
            className="pointer-events-none absolute inset-x-0 top-14 bottom-4 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, #7b93ab 32px)',
            }}
          />

          {/* Hotel Letterhead */}
          <div className="relative z-10 px-8 pt-6 pb-3 border-b border-[#8b7355]/45 text-center">
            <div className="font-serif-noir font-bold text-xl tracking-[0.14em] text-[#2a1f16]">
              HOTEL SAHYADRI PALACE
            </div>
            <div className="font-mono-noir text-[10px] tracking-[0.28em] text-[#5e4b38] uppercase mt-0.5">
              Old Mumbai–Pune Road · Lonavala 410401
            </div>
          </div>

          {/* Embossed Grazing Light Layer (visible cleanly when tilted under tungsten lamp!) */}
          <div
            className="pointer-events-none absolute inset-0 z-15 transition-opacity duration-150"
            style={{
              opacity: tiltStrength,
            }}
          >
            {INDENTED_LINES.map((line) => (
              <div
                key={line.text}
                className="absolute left-[9.6%] font-typewriter font-bold tracking-wide"
                style={{
                  top: `${(line.y / CANVAS_H) * 100 - 3.6}%`,
                  fontSize: `${Math.max(12, line.size * 0.72)}px`,
                  color: 'rgba(122, 92, 54, 0.56)',
                  textShadow: `${grooveOffsetX}px ${grooveOffsetY}px 1.5px rgba(32, 20, 8, 0.88), ${-grooveOffsetX}px ${-grooveOffsetY}px 1px rgba(255, 240, 200, 0.92)`,
                }}
              >
                {line.text}
              </div>
            ))}
          </div>

          {/* Interactive 2B Graphite Canvas */}
          <canvas
            ref={visibleCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`absolute inset-0 z-20 w-full h-full touch-none ${
              mode === 'pencil' ? 'cursor-crosshair' : 'pointer-events-none'
            }`}
          />
        </div>
      </div>

      <p className="mt-2 font-mono-noir text-[10px] tracking-[0.15em] uppercase text-stone-400 text-center">
        {mode === 'pencil'
          ? 'Drag across the seemingly blank pad below the letterhead with the 2B Pencil to expose indented handwriting.'
          : 'Move pointer across the sheet (or tilt your phone) to catch grazing amber tungsten light across the embossed grooves.'}
      </p>
    </div>
  );
}
