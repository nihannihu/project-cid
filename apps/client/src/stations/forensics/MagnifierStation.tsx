import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { useOfficeStore } from '../../store/officeStore';
import { loadEvidenceImage } from '../../utils/evidenceAssets';

interface MagnifierStationProps {
  e07Found: boolean;
  e08Found: boolean;
  onDiscoverE07: () => void;
  onDiscoverE08: () => void;
}

const DISP_W = 900;
const DISP_H = 506;
const HI_W = 1920;
const HI_H = 1080;

const EXHIBIT_ASSETS = {
  'E-07': {
    src: '/evidence/e07_karjat_polaroid.webp',
    caption: 'EXHIBIT E-07 · KARJAT PF-2 (20:57 IST) · ARCHIVAL 35MM PRINT',
    target: { x: 705, y: 278, radius: 145 },
    finding:
      'Reflected in Coupé F’s wet corridor window: Dr. Kavita Gokhale (slate-grey saree) carrying a brushed stainless water carafe right beside Deshmukh at 20:57.',
  },
  'E-08': {
    src: '/evidence/e08_door_lock_macro.webp',
    caption: 'EXHIBIT E-08 · COUPÉ F CORRIDOR ESCUTCHEON · MACRO RAW',
    target: { x: 450, y: 270, radius: 115 },
    finding:
      'Fresh diagonal bright brass gouges bite sharply into the tarnished square railway T-key override cam—proving forced exterior locking after death.',
  },
} as const;

export function MagnifierStation({
  e07Found,
  e08Found,
  onDiscoverE07,
  onDiscoverE08,
}: MagnifierStationProps) {
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const [activeExhibit, setActiveExhibit] = useState<'E-07' | 'E-08'>('E-07');
  const [lensPos, setLensPos] = useState<{ x: number; y: number }>({ x: 240, y: 250 });
  const [lockedTarget, setLockedTarget] = useState(false);
  const [imageReady, setImageReady] = useState(false);

  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiResCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const meta = EXHIBIT_ASSETS[activeExhibit];
  const isFound = activeExhibit === 'E-07' ? e07Found : e08Found;

  // Load real high-resolution photographic print into offscreen buffer
  useEffect(() => {
    let cancelled = false;
    setImageReady(false);
    setLensPos({ x: 240, y: 250 });
    setLockedTarget(false);

    void loadEvidenceImage(meta.src).then((img) => {
      if (cancelled) return;
      const hi = document.createElement('canvas');
      hi.width = HI_W;
      hi.height = HI_H;
      const ctx = hi.getContext('2d')!;
      ctx.drawImage(img, 0, 0, HI_W, HI_H);
      hiResCanvasRef.current = hi;
      setImageReady(true);
    }).catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [activeExhibit, meta.src]);

  // Composite real photograph + physical 3.8x convex optical glass lens
  useEffect(() => {
    const disp = displayCanvasRef.current;
    const hi = hiResCanvasRef.current;
    if (!disp || !hi || !imageReady) return;
    const ctx = disp.getContext('2d')!;

    ctx.clearRect(0, 0, DISP_W, DISP_H);
    ctx.drawImage(hi, 0, 0, DISP_W, DISP_H);

    // Subtle gallery vignette focusing eye near lens
    const vig = ctx.createRadialGradient(lensPos.x, lensPos.y, 110, lensPos.x, lensPos.y, 520);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,4,6,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, DISP_W, DISP_H);

    // Subtle photographic print border shadow
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, DISP_W - 2, DISP_H - 2);

    // Draw 3.8x Optical Convex Magnifying Lens
    const radius = 96;
    const zoom = 3.8;
    const hiCx = (lensPos.x / DISP_W) * HI_W;
    const hiCy = (lensPos.y / DISP_H) * HI_H;
    const srcHalfW = (radius / zoom) * (HI_W / DISP_W);
    const srcHalfH = (radius / zoom) * (HI_H / DISP_H);

    ctx.save();
    ctx.beginPath();
    ctx.arc(lensPos.x, lensPos.y, radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#07080a';
    ctx.fillRect(lensPos.x - radius, lensPos.y - radius, radius * 2, radius * 2);

    ctx.drawImage(
      hi,
      hiCx - srcHalfW,
      hiCy - srcHalfH,
      srcHalfW * 2,
      srcHalfH * 2,
      lensPos.x - radius,
      lensPos.y - radius,
      radius * 2,
      radius * 2
    );

    // Real optical lens spherical glass reflection & chromatic edge tint
    const glassGrad = ctx.createRadialGradient(
      lensPos.x - radius * 0.34,
      lensPos.y - radius * 0.34,
      6,
      lensPos.x,
      lensPos.y,
      radius
    );
    glassGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    glassGrad.addColorStop(0.68, 'rgba(255,255,255,0)');
    glassGrad.addColorStop(0.94, 'rgba(95, 170, 255, 0.14)');
    glassGrad.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(lensPos.x - radius, lensPos.y - radius, radius * 2, radius * 2);

    // Ultra-fine optical crosshair reticle
    ctx.strokeStyle = lockedTarget ? 'rgba(74, 222, 128, 0.82)' : 'rgba(245, 194, 102, 0.48)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(lensPos.x - 16, lensPos.y);
    ctx.lineTo(lensPos.x - 5, lensPos.y);
    ctx.moveTo(lensPos.x + 5, lensPos.y);
    ctx.lineTo(lensPos.x + 16, lensPos.y);
    ctx.moveTo(lensPos.x, lensPos.y - 16);
    ctx.lineTo(lensPos.x, lensPos.y - 5);
    ctx.moveTo(lensPos.x, lensPos.y + 5);
    ctx.lineTo(lensPos.x, lensPos.y + 16);
    ctx.stroke();

    ctx.restore();

    // Heavy turned brass bezel + subtle lock halo
    ctx.save();
    ctx.beginPath();
    ctx.arc(lensPos.x, lensPos.y, radius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = lockedTarget ? '#4ade80' : '#b89146';
    ctx.lineWidth = 6.5;
    ctx.shadowColor = lockedTarget ? 'rgba(74,222,128,0.5)' : 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 16;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lensPos.x, lensPos.y, radius - 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 234, 190, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }, [lensPos, lockedTarget, activeExhibit, imageReady]);

  const updatePointer = (clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(DISP_W, ((clientX - rect.left) / rect.width) * DISP_W));
    const y = Math.max(0, Math.min(DISP_H, ((clientY - rect.top) / rect.height) * DISP_H));
    setLensPos({ x, y });

    const { target } = EXHIBIT_ASSETS[activeExhibit];
    const dist = Math.hypot(x - target.x, y - target.y);
    setLockedTarget(dist < target.radius);
  };

  const handleLogDetail = () => {
    if (activeExhibit === 'E-07') {
      if (!e07Found) monsoonAudio.playClueDiscovered();
      onDiscoverE07();
    } else {
      if (!e08Found) monsoonAudio.playClueDiscovered();
      onDiscoverE08();
    }
  };

  return (
    <div className="flex flex-col items-center w-full h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
        <button
          onClick={() => {
            monsoonAudio.playPaperPickup();
            setActiveExhibit('E-07');
          }}
          className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.12em] uppercase transition cursor-pointer ${
            activeExhibit === 'E-07'
              ? 'bg-amber-500/20 border-amber-400 text-amber-100'
              : 'bg-[#15110d] border-stone-700 text-stone-300 hover:text-amber-100'
          }`}
        >
          <span>E-07 · Karjat PF-2 Photograph</span>
          {e07Found && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
        </button>

        <button
          onClick={() => {
            monsoonAudio.playPaperPickup();
            setActiveExhibit('E-08');
          }}
          className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.12em] uppercase transition cursor-pointer ${
            activeExhibit === 'E-08'
              ? 'bg-amber-500/20 border-amber-400 text-amber-100'
              : 'bg-[#15110d] border-stone-700 text-stone-300 hover:text-amber-100'
          }`}
        >
          <span>E-08 · Coupé F Door Lock Macro</span>
          {e08Found && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
        </button>

        <button
          onClick={handleLogDetail}
          disabled={!lockedTarget && !isFound}
          className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.12em] uppercase transition cursor-pointer ${
            isFound
              ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-300'
              : lockedTarget
              ? 'bg-emerald-600/30 hover:bg-emerald-600/45 border-emerald-400 text-emerald-100 shadow-[0_0_20px_rgba(74,222,128,0.3)]'
              : 'bg-[#14110e] border-stone-800 text-stone-500 cursor-not-allowed'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>
            {isFound
              ? 'Detail Logged'
              : lockedTarget
              ? 'Log Magnified Detail'
              : 'Sweep 3.8× Brass Lens Over Photo'}
          </span>
        </button>
      </div>

      {/* Interactive Optical Print Stage */}
      <div className="flex-1 w-full flex flex-col items-center justify-center overflow-hidden px-2">
        <div className="bg-[#e8dfcc] p-2.5 sm:p-3 pb-5 shadow-[0_26px_65px_rgba(0,0,0,0.92)] border border-[#bfb297]">
          <canvas
            ref={displayCanvasRef}
            width={DISP_W}
            height={DISP_H}
            onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
            onPointerDown={(e) => {
              updatePointer(e.clientX, e.clientY);
              const { target } = EXHIBIT_ASSETS[activeExhibit];
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * DISP_W;
              const y = ((e.clientY - rect.top) / rect.height) * DISP_H;
              if (Math.hypot(x - target.x, y - target.y) < target.radius) {
                handleLogDetail();
              }
            }}
            className="max-w-full max-h-[54vh] bg-[#0b0d11] cursor-none touch-none block"
            style={{ aspectRatio: `${DISP_W} / ${DISP_H}` }}
          />
          <div className="pt-2 px-1 flex items-center justify-between font-mono-noir text-[10px] tracking-[0.14em] uppercase text-[#2e2418]">
            <span>{meta.caption}</span>
            <span>{lockedTarget ? 'ANOMALY IN FOCUS (3.8×)' : 'OPTIC 3.8×'}</span>
          </div>
        </div>
      </div>

      <p className="mt-2 font-mono-noir text-[10px] tracking-[0.13em] uppercase text-amber-200/85 text-center max-w-3xl">
        {lockedTarget || isFound
          ? meta.finding
          : difficultyMode === 'hardcore'
          ? 'Sweep the 3.8× brass optical glass carefully across the photograph to locate hidden physical evidence.'
          : activeExhibit === 'E-07'
          ? 'Sweep the 3.8× lens across the illuminated Coupé F corridor window glass on the right side of the Karjat photo.'
          : 'Sweep the 3.8× lens across the central square railway T-key override cam to inspect the fresh diagonal brass gouges.'}
      </p>
    </div>
  );
}
