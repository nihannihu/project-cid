import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Flashlight } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { loadEvidenceImage } from '../../utils/evidenceAssets';

interface UVScannerStationProps {
  isFound: boolean;
  onDiscover: () => void;
}

const CANVAS_W = 940;
const CANVAS_H = 528;

// Exact pixel anchors matching /evidence/e09_uv_tray_ambient.webp (left thermos, center carafe, right napkin)
const ZONES = {
  chai: { x: 202, y: 264, r: 115 },
  carafe: { x: 492, y: 264, r: 120 },
  napkin: { x: 748, y: 264, r: 115 },
};

export function UVScannerStation({ isFound, onDiscover }: UVScannerStationProps) {
  const [uvOn, setUvOn] = useState(true);
  const [beamPos, setBeamPos] = useState<{ x: number; y: number }>({ x: 240, y: 245 });
  const [scanPct, setScanPct] = useState(isFound ? 100 : 0);
  const [scannedFlags, setScannedFlags] = useState({
    chai: isFound,
    carafe: isFound,
    napkin: isFound,
  });
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const ambientCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const uvCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scannedZonesRef = useRef<Set<string>>(new Set());
  const solvedFiredRef = useRef(isFound);

  useEffect(() => {
    let cancelled = false;
    void loadEvidenceImage('/evidence/e09_uv_tray_ambient.webp').then((img) => {
      if (cancelled) return;

      // 1. Ambient photograph layer
      const amb = document.createElement('canvas');
      amb.width = CANVAS_W;
      amb.height = CANVAS_H;
      const aCtx = amb.getContext('2d')!;
      aCtx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
      ambientCanvasRef.current = amb;

      // 2. Optical 365nm UV layer derived from the real tray photo
      const uv = document.createElement('canvas');
      uv.width = CANVAS_W;
      uv.height = CANVAS_H;
      const uCtx = uv.getContext('2d')!;
      uCtx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);

      // Deep violet 365nm dark-room illumination shift across metal tray
      uCtx.globalCompositeOperation = 'multiply';
      uCtx.fillStyle = '#24144a';
      uCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      uCtx.globalCompositeOperation = 'source-over';
      uCtx.fillStyle = 'rgba(28, 12, 64, 0.36)';
      uCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Realistic organic fluorescein-green chemical reagent glow strictly on Carafe (center) & Napkin (right)
      uCtx.save();
      uCtx.globalCompositeOperation = 'screen';

      // Center carafe lid rim ring + spout drip + gloved thumb smear
      const rimGlow = uCtx.createRadialGradient(492, 138, 6, 492, 146, 52);
      rimGlow.addColorStop(0, 'rgba(134, 239, 172, 0.92)');
      rimGlow.addColorStop(0.45, 'rgba(34, 197, 94, 0.55)');
      rimGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
      uCtx.fillStyle = rimGlow;
      uCtx.fillRect(435, 92, 115, 110);

      // Drip trail down center stainless body
      uCtx.strokeStyle = 'rgba(74, 222, 128, 0.78)';
      uCtx.lineWidth = 4.5;
      uCtx.lineCap = 'round';
      uCtx.shadowColor = '#22c55e';
      uCtx.shadowBlur = 18;
      uCtx.beginPath();
      uCtx.moveTo(476, 144);
      uCtx.bezierCurveTo(482, 185, 494, 224, 488, 286);
      uCtx.stroke();

      // Gloved handling smear on right curve of carafe
      const handleGlow = uCtx.createRadialGradient(544, 290, 4, 544, 290, 46);
      handleGlow.addColorStop(0, 'rgba(74, 222, 128, 0.65)');
      handleGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
      uCtx.fillStyle = handleGlow;
      uCtx.fillRect(496, 240, 96, 100);

      // Right folded linen napkin: diffused soaked fluorescein-green reagent blotch & micro-splatter droplets
      const napGlow = uCtx.createRadialGradient(738, 255, 8, 742, 260, 82);
      napGlow.addColorStop(0, 'rgba(167, 243, 208, 0.85)');
      napGlow.addColorStop(0.4, 'rgba(52, 211, 153, 0.45)');
      napGlow.addColorStop(0.75, 'rgba(34, 197, 94, 0.16)');
      napGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
      uCtx.fillStyle = napGlow;
      uCtx.beginPath();
      uCtx.ellipse(740, 258, 74, 54, -0.35, 0, Math.PI * 2);
      uCtx.fill();

      // Tiny scattered reagent micro-droplets around napkin fold
      for (const [dx, dy, dr] of [
        [692, 212, 4],
        [776, 204, 3],
        [784, 306, 5],
        [710, 314, 3.5],
      ]) {
        uCtx.beginPath();
        uCtx.arc(dx, dy, dr, 0, Math.PI * 2);
        uCtx.fillStyle = 'rgba(110, 231, 183, 0.72)';
        uCtx.fill();
      }
      uCtx.restore();

      uvCanvasRef.current = uv;
      setPhotoLoaded(true);
    }).catch(() => {
      if (!cancelled) setLoadError(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const disp = displayCanvasRef.current;
    const amb = ambientCanvasRef.current;
    const uv = uvCanvasRef.current;
    if (!disp || !amb || !uv || !photoLoaded) return;
    const ctx = disp.getContext('2d')!;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.drawImage(amb, 0, 0);

    if (uvOn) {
      ctx.fillStyle = 'rgba(4, 3, 10, 0.56)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      const radius = 152;
      ctx.save();
      ctx.beginPath();
      ctx.arc(beamPos.x, beamPos.y, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.drawImage(uv, 0, 0);

      const cone = ctx.createRadialGradient(
        beamPos.x,
        beamPos.y,
        radius * 0.25,
        beamPos.x,
        beamPos.y,
        radius
      );
      cone.addColorStop(0, 'rgba(139, 92, 246, 0.05)');
      cone.addColorStop(0.75, 'rgba(76, 29, 149, 0.24)');
      cone.addColorStop(1, 'rgba(5, 3, 12, 0.92)');
      ctx.fillStyle = cone;
      ctx.fillRect(beamPos.x - radius, beamPos.y - radius, radius * 2, radius * 2);
      ctx.restore();

      ctx.strokeStyle = 'rgba(167, 139, 250, 0.58)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(beamPos.x, beamPos.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [beamPos, uvOn, photoLoaded]);

  const sweepBeam = (clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(CANVAS_W, ((clientX - rect.left) / rect.width) * CANVAS_W));
    const y = Math.max(0, Math.min(CANVAS_H, ((clientY - rect.top) / rect.height) * CANVAS_H));
    setBeamPos({ x, y });

    if (!uvOn) return;

    if (Math.hypot(x - ZONES.chai.x, y - ZONES.chai.y) < ZONES.chai.r && !scannedZonesRef.current.has('chai')) {
      scannedZonesRef.current.add('chai');
      setScannedFlags((f) => ({ ...f, chai: true }));
    }
    if (Math.hypot(x - ZONES.carafe.x, y - ZONES.carafe.y) < ZONES.carafe.r) {
      scannedZonesRef.current.add('carafe');
      setScannedFlags((f) => (f.carafe ? f : { ...f, carafe: true }));
    }
    if (Math.hypot(x - ZONES.napkin.x, y - ZONES.napkin.y) < ZONES.napkin.r) {
      scannedZonesRef.current.add('napkin');
      setScannedFlags((f) => (f.napkin ? f : { ...f, napkin: true }));
    }

    const pct = Math.min(
      100,
      (scannedZonesRef.current.has('carafe') ? 50 : 0) +
        (scannedZonesRef.current.has('napkin') ? 50 : 0)
    );
    setScanPct(isFound ? 100 : pct);

    if (pct >= 100 && !solvedFiredRef.current) {
      solvedFiredRef.current = true;
      monsoonAudio.playClueDiscovered();
      onDiscover();
    }
  };

  return (
    <div className="flex flex-col items-center w-full h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
        <button
          onClick={() => {
            monsoonAudio.playLampSwitch(!uvOn);
            setUvOn((v) => !v);
          }}
          className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.14em] uppercase transition cursor-pointer ${
            uvOn
              ? 'bg-violet-950/75 border-violet-400 text-violet-100 shadow-[0_0_22px_rgba(139,92,246,0.35)]'
              : 'bg-[#17130e] border-stone-700 text-stone-300'
          }`}
        >
          <Flashlight className="w-3.5 h-3.5 text-violet-300" />
          <span>{uvOn ? '365nm UV Blacklight: ON' : 'Neutral Bench Lamp'}</span>
        </button>

        <div className="px-3 py-1.5 bg-[#120f0c] border border-stone-700/60 font-mono-noir text-[10px] tracking-wider uppercase text-violet-300">
          Reagent Scan: {scanPct}%
        </div>

        {(isFound || scanPct >= 100) && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 font-mono-noir text-[10px] tracking-wider uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Fluorescein-Tag 4B Confirmed</span>
          </div>
        )}
      </div>

      {/* Real UV Evidence Tray Canvas */}
      <div className="flex-1 w-full flex flex-col items-center justify-center overflow-hidden px-2">
        <div className="relative flex items-center justify-center max-w-full">
          <canvas
            ref={displayCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerMove={(e) => sweepBeam(e.clientX, e.clientY)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              sweepBeam(e.clientX, e.clientY);
            }}
            className="max-w-full max-h-[56vh] border border-violet-700/40 shadow-[0_24px_60px_rgba(0,0,0,0.88)] cursor-crosshair touch-none"
            style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
          />
          {!photoLoaded && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#09070e]/80 font-mono-noir text-[11px] tracking-[0.16em] uppercase text-violet-300">
              {loadError ? 'Evidence tray failed to load' : 'Loading 365nm tray...'}
            </div>
          )}
        </div>

        {/* Clean Specimen Strip Below Photo (Zero Spoilers Prior to Scanning!) */}
        <div className="grid grid-cols-3 gap-4 w-full max-w-[940px] mt-2 font-mono-noir text-[10px] uppercase tracking-wider text-center">
          <div className="text-stone-400">
            {scannedFlags.chai || isFound ? 'Item A · Chai Thermos (Negative)' : 'Item A · Chai Thermos (Unscanned)'}
          </div>
          <div className={scannedFlags.carafe || isFound ? 'text-emerald-300' : 'text-stone-400'}>
            {scannedFlags.carafe || isFound ? 'Item B · Water Carafe (Fluorescent Lip)' : 'Item B · Water Carafe (Unscanned)'}
          </div>
          <div className={scannedFlags.napkin || isFound ? 'text-emerald-300' : 'text-stone-400'}>
            {scannedFlags.napkin || isFound ? 'Item C · Linen Napkin (VG-04-BWD Trace)' : 'Item C · Linen Napkin (Unscanned)'}
          </div>
        </div>
      </div>

      <p className="mt-1.5 font-mono-noir text-[10px] tracking-[0.14em] uppercase text-stone-400 text-center">
        Sweep the 365nm UV beam across the Chai Flask, Water Carafe, and Folded Linen Napkin.
      </p>
    </div>
  );
}
