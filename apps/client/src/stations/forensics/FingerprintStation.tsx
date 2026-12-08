import { useEffect, useMemo, useRef, useState } from 'react';
import { Brush, CheckCircle2, Fingerprint, ShieldCheck, Sparkles } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { useOfficeStore } from '../../store/officeStore';

interface FingerprintStationProps {
  isFound: boolean;
  onDiscover: () => void;
}

type LiftId = 'liftA' | 'liftB';
type SuspectId = 'rohan' | 'devendra' | 'suresh' | 'kavita';

const suspects: {
  id: SuspectId;
  name: string;
  seat: string;
  pattern: 'arch' | 'whorl' | 'loop' | 'tented';
}[] = [
  { id: 'rohan', name: 'Rohan Sawant', seat: 'Cabin A · Berth 1', pattern: 'arch' },
  { id: 'devendra', name: 'Devendra Kulkarni', seat: 'Cabin B · Berth 5', pattern: 'whorl' },
  { id: 'suresh', name: 'Suresh Pawar', seat: 'Coach Attendant', pattern: 'loop' },
  { id: 'kavita', name: 'Dr. Kavita Gokhale', seat: 'Coupé E · Berth 17', pattern: 'tented' },
];

const LIFTS: Record<
  LiftId,
  { label: string; source: string; matchSuspect: SuspectId; pattern: 'whorl' | 'loop'; score: string }
> = {
  liftA: {
    label: 'Lift A · Exterior T-Key Cam',
    source: 'Latent Grease Print on Coupé F Corridor Lock Cam',
    matchSuspect: 'devendra',
    pattern: 'whorl',
    score: '98.4%',
  },
  liftB: {
    label: 'Lift B · Briefcase A4 Reams',
    source: 'Latent Print on Blank Paper Reams Inside Victim’s Bag (NOT on Carafe)',
    matchSuspect: 'suresh',
    pattern: 'loop',
    score: '97.9%',
  },
};

const PRINT_SIZE = 280;

export function FingerprintStation({ isFound, onDiscover }: FingerprintStationProps) {
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const [activeLift, setActiveLift] = useState<LiftId>('liftA');
  const [selectedSuspect, setSelectedSuspect] = useState<SuspectId>('rohan');
  const [dusted, setDusted] = useState<Record<LiftId, boolean>>({
    liftA: isFound,
    liftB: isFound,
  });
  const [matched, setMatched] = useState<Record<LiftId, boolean>>({
    liftA: isFound,
    liftB: isFound,
  });
  const [rotationDeg, setRotationDeg] = useState(-8);
  const [offsetX, setOffsetX] = useState(14);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const liftCanvasRef = useRef<HTMLCanvasElement>(null);
  const suspectCanvasRef = useRef<HTMLCanvasElement>(null);
  const dustOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const dustHitsRef = useRef(0);
  const completedFiredRef = useRef(isFound);

  const liftMeta = LIFTS[activeLift];
  const suspectMeta = suspects.find((s) => s.id === selectedSuspect)!;

  // Compute live alignment score from suspect match + alignment slider accuracy
  const alignmentQuality = useMemo(() => {
    const rotDiff = Math.abs(rotationDeg);
    const xDiff = Math.abs(offsetX);
    const geomFit = Math.max(0, 1 - (rotDiff / 20 + xDiff / 36) * 0.5);
    if (selectedSuspect !== liftMeta.matchSuspect) {
      return Math.round(18 + geomFit * 17);
    }
    const base = activeLift === 'liftA' ? 98.4 : 97.9;
    return Number((base * (0.72 + geomFit * 0.28)).toFixed(1));
  }, [selectedSuspect, liftMeta.matchSuspect, rotationDeg, offsetX, activeLift]);

  // Draw suspect reference print
  useEffect(() => {
    const c = suspectCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    drawRidgePattern(ctx, PRINT_SIZE, suspectMeta.pattern, '#7dd3fc', true);
  }, [suspectMeta.pattern]);

  // Initialize Lift print + dustable powder overlay whenever Lift changes
  useEffect(() => {
    const overlay = document.createElement('canvas');
    overlay.width = PRINT_SIZE;
    overlay.height = PRINT_SIZE;
    const oCtx = overlay.getContext('2d')!;
    if (!dusted[activeLift]) {
      oCtx.fillStyle = '#0e1116';
      oCtx.fillRect(0, 0, PRINT_SIZE, PRINT_SIZE);
      oCtx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      oCtx.font = 'bold 12px monospace';
      oCtx.textAlign = 'center';
      oCtx.fillText('SWEEP BRUSH TO DUST PRINT', PRINT_SIZE / 2, PRINT_SIZE / 2);
    }
    dustOverlayRef.current = overlay;
    dustHitsRef.current = 0;
    setRotationDeg(activeLift === 'liftA' ? -9 : 11);
    setOffsetX(activeLift === 'liftA' ? 14 : -12);
    setStatusMsg(null);
    renderLiftCanvas();
  }, [activeLift]);

  useEffect(() => {
    renderLiftCanvas();
  }, [dusted, rotationDeg, offsetX, activeLift]);

  useEffect(() => {
    if (matched.liftA && matched.liftB && !completedFiredRef.current) {
      completedFiredRef.current = true;
      monsoonAudio.playClueDiscovered();
      onDiscover();
    }
  }, [matched, onDiscover]);

  const renderLiftCanvas = () => {
    const c = liftCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, PRINT_SIZE, PRINT_SIZE);

    // Base dusted ridge print rotated/shifted slightly
    ctx.save();
    ctx.translate(PRINT_SIZE / 2 + offsetX, PRINT_SIZE / 2);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    ctx.translate(-PRINT_SIZE / 2, -PRINT_SIZE / 2);
    drawRidgePattern(ctx, PRINT_SIZE, liftMeta.pattern, '#e2e8f0', dusted[activeLift]);
    ctx.restore();

    // Un-dusted cover layer
    if (dustOverlayRef.current && !dusted[activeLift]) {
      ctx.drawImage(dustOverlayRef.current, 0, 0);
    }
  };

  const dustAt = (clientX: number, clientY: number) => {
    if (dusted[activeLift]) return;
    const c = liftCanvasRef.current;
    const ov = dustOverlayRef.current;
    if (!c || !ov) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * PRINT_SIZE;
    const y = ((clientY - rect.top) / rect.height) * PRINT_SIZE;

    const oCtx = ov.getContext('2d')!;
    oCtx.save();
    oCtx.globalCompositeOperation = 'destination-out';
    const grad = oCtx.createRadialGradient(x, y, 4, x, y, 36);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    oCtx.fillStyle = grad;
    oCtx.beginPath();
    oCtx.arc(x, y, 36, 0, Math.PI * 2);
    oCtx.fill();
    oCtx.restore();

    monsoonAudio.playPencilStroke(2);
    dustHitsRef.current += 1;
    if (dustHitsRef.current >= 14) {
      setDusted((d) => ({ ...d, [activeLift]: true }));
      monsoonAudio.playPaperSnap();
    } else {
      renderLiftCanvas();
    }
  };

  const handleVerifyMatch = () => {
    if (!dusted[activeLift]) {
      setStatusMsg('Dust the lifted acetate plate with aluminum powder first.');
      return;
    }
    if (selectedSuspect !== liftMeta.matchSuspect) {
      setStatusMsg(
        `NO MATCH (${alignmentQuality}%): Minutiae points diverge from ${suspectMeta.name}. Try another passenger.`
      );
      return;
    }
    if (Math.abs(rotationDeg) > 4 || Math.abs(offsetX) > 6) {
      setStatusMsg(
        `ALIGN RIDGES CLOSER: Center alignment to 0° / 0 px before locking AFIS match (currently ${alignmentQuality}%).`
      );
      return;
    }

    monsoonAudio.playPaperSnap();
    setMatched((m) => ({ ...m, [activeLift]: true }));
    setStatusMsg(
      `AFIS VERIFIED (${liftMeta.score} MATCH): ${suspectMeta.name} confirmed on ${liftMeta.label}!`
    );
  };

  return (
    <div className="flex flex-col items-center w-full h-full overflow-y-auto px-2">
      {/* Lift Switcher */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
        {(['liftA', 'liftB'] as LiftId[]).map((lid) => (
          <button
            key={lid}
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setActiveLift(lid);
            }}
            className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.12em] uppercase transition cursor-pointer ${
              activeLift === lid
                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                : 'bg-[#15110d] border-stone-700 text-stone-300'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5 text-amber-400" />
            <span>{LIFTS[lid].label}</span>
            {matched[lid] && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </button>
        ))}

        {!dusted[activeLift] && difficultyMode === 'inspector' && (
          <button
            onClick={() => {
              monsoonAudio.playPaperSnap();
              setDusted((d) => ({ ...d, [activeLift]: true }));
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#17130e] hover:bg-[#241c13] border border-stone-700 text-stone-300 hover:text-amber-200 font-mono-noir text-[10px] uppercase tracking-wider cursor-pointer"
          >
            <Brush className="w-3.5 h-3.5 text-amber-400" />
            <span>Complete Dusting</span>
          </button>
        )}
      </div>

      {/* Main Comparator Grid — compact fit with zero horizontal scroll */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_168px_1fr] gap-3 items-center w-full max-w-4xl bg-[#0d0c0a] border border-amber-700/30 p-3">
        {/* LEFT: SEIZED LIFT */}
        <div className="flex flex-col items-center min-w-0">
          <div className="font-mono-noir text-[10px] tracking-[0.15em] uppercase text-amber-300 mb-1">
            Seized Evidence Lift
          </div>
          <canvas
            ref={liftCanvasRef}
            width={PRINT_SIZE}
            height={PRINT_SIZE}
            onPointerDown={(e) => {
              isDrawingRef.current = true;
              dustAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (isDrawingRef.current) dustAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              isDrawingRef.current = false;
            }}
            onPointerLeave={() => {
              isDrawingRef.current = false;
            }}
            className="w-full max-w-[196px] aspect-square border border-stone-700 bg-[#090b0f] cursor-crosshair touch-none"
          />
          <div className="text-[10px] font-mono-noir text-stone-400 mt-1.5 text-center leading-snug">
            {liftMeta.source}
          </div>
        </div>

        {/* CENTER: ALIGNMENT & MATCH SCORE */}
        <div className="flex flex-col items-center gap-2 w-full px-1">
          <div className="text-center">
            <div className="font-mono-noir text-[9px] uppercase tracking-widest text-stone-400">
              AFIS Score
            </div>
            <div
              className={`font-mono-noir text-xl font-bold mt-0.5 ${
                alignmentQuality >= 92 ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {dusted[activeLift] ? `${alignmentQuality}%` : '-- %'}
            </div>
          </div>

          <div className="w-full space-y-1.5 bg-[#14110e] border border-stone-800 p-2">
            <div>
              <div className="flex justify-between font-mono-noir text-[9px] text-stone-300">
                <span>Angle</span>
                <span>{rotationDeg > 0 ? `+${rotationDeg}°` : `${rotationDeg}°`}</span>
              </div>
              <input
                type="range"
                min={-15}
                max={15}
                step={1}
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between font-mono-noir text-[9px] text-stone-300">
                <span>X-Shift</span>
                <span>{offsetX} px</span>
              </div>
              <input
                type="range"
                min={-24}
                max={24}
                step={1}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
            {difficultyMode === 'inspector' && (
              <button
                onClick={() => {
                  setRotationDeg(0);
                  setOffsetX(0);
                }}
                className="w-full py-1 bg-[#1b1610] hover:bg-[#261f16] border border-stone-700 text-[9px] font-mono-noir uppercase text-amber-200 cursor-pointer flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>Snap Axis (0°)</span>
              </button>
            )}
          </div>

          <button
            onClick={handleVerifyMatch}
            className="w-full py-2 px-2.5 bg-emerald-900/50 hover:bg-emerald-800/65 border border-emerald-500/70 text-emerald-100 font-mono-noir text-[10px] tracking-[0.12em] uppercase transition cursor-pointer flex items-center justify-center gap-1"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verify Match</span>
          </button>
        </div>

        {/* RIGHT: SUSPECT DATABASE RECORD */}
        <div className="flex flex-col items-center min-w-0">
          <div className="font-mono-noir text-[10px] tracking-[0.15em] uppercase text-sky-300 mb-1">
            Bureau Database Sample
          </div>
          <canvas
            ref={suspectCanvasRef}
            width={PRINT_SIZE}
            height={PRINT_SIZE}
            className="w-full max-w-[196px] aspect-square border border-sky-800/60 bg-[#070b12]"
          />
          <div className="grid grid-cols-2 gap-1 w-full mt-2">
            {suspects.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedSuspect(s.id);
                  setStatusMsg(null);
                }}
                className={`px-2 py-1.5 border text-left font-mono-noir text-[10px] transition cursor-pointer ${
                  selectedSuspect === s.id
                    ? 'bg-sky-950/80 border-sky-400 text-sky-100'
                    : 'bg-[#12100e] border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                <div className="font-bold truncate">{s.name}</div>
                <div className="text-[9px] text-stone-400 truncate">{s.seat}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="mt-2.5 px-4 py-2 bg-[#14110e] border border-amber-500/45 font-mono-noir text-xs text-amber-100 text-center max-w-2xl">
          {statusMsg}
        </div>
      )}
    </div>
  );
}

function drawRidgePattern(
  ctx: CanvasRenderingContext2D,
  size: number,
  pattern: 'arch' | 'whorl' | 'loop' | 'tented',
  strokeColor: string,
  showMinutiae: boolean
): void {
  // Authentic crime-lab dusted acetate / optical AFIS platen backdrop
  ctx.fillStyle = '#07090d';
  ctx.fillRect(0, 0, size, size);

  // Subtle translucent acetate grid + mm forensic ruler ticks on edges
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let g = 28; g < size; g += 28) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, size);
    ctx.moveTo(0, g);
    ctx.lineTo(size, g);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
  for (let t = 14; t < size; t += 14) {
    ctx.fillRect(t, 0, 1, t % 56 === 0 ? 7 : 4);
    ctx.fillRect(0, t, t % 56 === 0 ? 7 : 4, 1);
  }

  // Pixel-level organic dermal friction-ridge field with sweat pores, bifurcations & aluminum powder texture
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  const cx = size * 0.5;
  const cy = size * 0.54;

  // Parse strokeColor hex -> RGB
  const hex = strokeColor.replace('#', '');
  const cr = parseInt(hex.slice(0, 2), 16) || 220;
  const cg = parseInt(hex.slice(2, 4), 16) || 232;
  const cb = parseInt(hex.slice(4, 6), 16) || 244;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / (size * 0.34);
      const dy = (y - cy) / (size * 0.43);
      const ellip = dx * dx + dy * dy;
      if (ellip > 1.08) continue;

      const falloff = Math.max(0, 1 - Math.pow(ellip / 1.08, 2.2));
      const rx = x - cx;
      const ry = y - cy;

      // Compute continuous organic ridge phase per fingerprint classification
      let phase = 0;
      const warp = Math.sin(x * 0.045 + y * 0.03) * 2.2 + Math.cos(x * 0.025 - y * 0.05) * 1.4;
      if (pattern === 'whorl') {
        const rad = Math.hypot(rx * 1.15, ry * 0.86);
        const theta = Math.atan2(ry, rx);
        phase = rad * 0.62 + Math.sin(theta * 2.0) * 0.35 + warp * 0.38;
      } else if (pattern === 'loop') {
        const coreX = cx - 18;
        const coreY = cy - 6;
        const dr = Math.hypot((x - coreX) * 0.9, (y - coreY) * 0.72);
        const skew = (x - coreX) * 0.24 - Math.abs(y - coreY) * 0.08;
        phase = (dr + skew) * 0.58 + warp * 0.42;
      } else if (pattern === 'arch') {
        phase = (y * 0.58 - Math.exp(-(rx * rx) / 2800) * 32) * 0.95 + warp * 0.45;
      } else {
        phase = (y * 0.6 - Math.exp(-(rx * rx) / 1400) * 46) * 0.96 + warp * 0.42;
      }

      // Organic ridge profile + subtle sweat pore breaks & dust grain
      const ridgeWave = Math.sin(phase);
      const poreBreak = Math.sin(x * 0.72 + y * 0.61) * Math.cos(x * 0.48 - y * 0.83);
      const dustJitter = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const smudge = 0.78 + 0.22 * Math.sin(x * 0.03 + 1.1) * Math.cos(y * 0.035);

      const ridge = ridgeWave > 0.08 ? Math.min(1, (ridgeWave - 0.08) * 1.65) : 0;
      const poreMask = poreBreak > 0.76 ? 0.35 : 1.0;
      const intensity = ridge * poreMask * smudge * falloff * (0.76 + 0.24 * Math.abs(dustJitter));

      if (intensity > 0.04) {
        const idx = (y * size + x) * 4;
        data[idx] = Math.min(255, Math.round(data[idx] + cr * intensity * 0.9));
        data[idx + 1] = Math.min(255, Math.round(data[idx + 1] + cg * intensity * 0.9));
        data[idx + 2] = Math.min(255, Math.round(data[idx + 2] + cb * intensity * 0.9));
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle forensic minutiae markers when visible
  if (showMinutiae) {
    const pts =
      pattern === 'whorl'
        ? [
            [cx, cy],
            [cx - 32, cy - 26],
            [cx + 38, cy + 24],
          ]
        : pattern === 'loop'
        ? [
            [cx - 12, cy - 8],
            [cx + 26, cy - 38],
            [cx - 34, cy + 32],
          ]
        : [
            [cx, cy - 16],
            [cx - 42, cy + 12],
            [cx + 42, cy + 12],
          ];

    for (const [mx, my] of pts) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
