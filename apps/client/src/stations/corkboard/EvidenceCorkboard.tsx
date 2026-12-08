import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eraser,
  GitCommitHorizontal,
  Hand,
  Highlighter,
  Plus,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type BoardStringColor,
  useOfficeStore,
} from '../../store/officeStore';
import { BoardCardVisuals, getCardDimensions, getPinAnchor } from './BoardCardVisuals';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

type BoardTool = 'move' | 'string' | 'wax';

const DEDUCTION_PAIRS: { id: string; a: string; b: string; message: string }[] = [
  {
    id: 'ded-karjat-fire',
    a: 'card-karjat',
    b: 'card-fire',
    message: 'BREAKTHROUGH LINK: Karjat window silhouette ties directly to the 2004 Bhiwandi Annex victims.',
  },
  {
    id: 'ded-victim-culvert',
    a: 'card-victim',
    b: 'card-culvert',
    message: 'BREAKTHROUGH LINK: Two separate crimes — Coupé F murder (21:42) vs. Monkey Hill briefcase drop (21:58).',
  },
  {
    id: 'ded-coach-victim',
    a: 'card-coach',
    b: 'card-victim',
    message: 'BREAKTHROUGH LINK: Exterior 1AC square T-key mechanism explains the bolted Coupé F door.',
  },
  {
    id: 'ded-fire-coach',
    a: 'card-fire',
    b: 'card-coach',
    message: 'BREAKTHROUGH LINK: Adjacent Coupé E proximity aligns with the 2004 Bhiwandi vendetta motive.',
  },
];

const WORLD_W = 1600;
const WORLD_H = 980;

const STRING_COLORS: { id: BoardStringColor; hex: string; shadow: string; label: string }[] = [
  { id: 'red', hex: '#c8231f', shadow: 'rgba(20,4,4,0.45)', label: 'Red Yarn' },
  { id: 'blue', hex: '#2563eb', shadow: 'rgba(6,12,28,0.45)', label: 'Blue Yarn' },
  { id: 'amber', hex: '#d97706', shadow: 'rgba(24,14,4,0.45)', label: 'Amber Yarn' },
  { id: 'green', hex: '#16a34a', shadow: 'rgba(4,24,10,0.45)', label: 'Green Yarn' },
];

export function EvidenceCorkboard() {
  const corkboardOpen = useOfficeStore((s) => s.corkboardOpen);
  const setCorkboardOpen = useOfficeStore((s) => s.setCorkboardOpen);
  const boardCards = useOfficeStore((s) => s.boardCards);
  const boardStrings = useOfficeStore((s) => s.boardStrings);
  const moveBoardCard = useOfficeStore((s) => s.moveBoardCard);
  const addStickyNote = useOfficeStore((s) => s.addStickyNote);
  const updateStickyText = useOfficeStore((s) => s.updateStickyText);
  const removeBoardCard = useOfficeStore((s) => s.removeBoardCard);
  const addBoardString = useOfficeStore((s) => s.addBoardString);
  const removeBoardString = useOfficeStore((s) => s.removeBoardString);
  const verifiedDeductions = useOfficeStore((s) => s.verifiedDeductions);
  const verifyBoardDeduction = useOfficeStore((s) => s.verifyBoardDeduction);

  const [tool, setTool] = useState<BoardTool>('move');
  const [stringColor, setStringColor] = useState<BoardStringColor>('red');
  const [stringSourceId, setStringSourceId] = useState<string | null>(null);
  const [hoverWorld, setHoverWorld] = useState<{ x: number; y: number } | null>(null);
  const [grabbedId, setGrabbedId] = useState<string | null>(null);
  const [deductionToast, setDeductionToast] = useState<string | null>(null);

  const [zoom, setZoom] = useState(0.84);
  const [pan, setPan] = useState({ x: 36, y: 24 });

  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const waxCanvasRef = useRef<HTMLCanvasElement>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  const dragModeRef = useRef<
    | { type: 'card'; id: string; startWorldX: number; startWorldY: number; origX: number; origY: number }
    | { type: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { type: 'wax'; lastX: number; lastY: number }
    | null
  >(null);

  // Fit corkboard neatly inside viewport whenever opened
  useEffect(() => {
    if (!corkboardOpen) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fitScale = Math.min((vw - 48) / WORLD_W, (vh - 88) / WORLD_H);
    const clamped = Math.max(0.55, Math.min(1.0, Number(fitScale.toFixed(2))));
    setZoom(clamped);
    setPan({
      x: Math.round((vw - WORLD_W * clamped) * 0.5),
      y: Math.round((vh - WORLD_H * clamped) * 0.45),
    });
    setStringSourceId(null);
  }, [corkboardOpen]);

  useEffect(() => {
    if (!deductionToast) return;
    const t = window.setTimeout(() => setDeductionToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [deductionToast]);

  if (!corkboardOpen) return null;

  const clientToWorld = (clientX: number, clientY: number) => {
    const rect = worldRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD_W,
      y: ((clientY - rect.top) / rect.height) * WORLD_H,
    };
  };

  const paintWaxStroke = (x0: number, y0: number, x1: number, y1: number) => {
    const c = waxCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 3));

    // Textured red wax grease pencil feel
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      ctx.fillStyle = 'rgba(212, 34, 28, 0.78)';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Subtle waxy dry-brush flecks
      ctx.fillStyle = 'rgba(235, 65, 50, 0.45)';
      ctx.fillRect(cx + (Math.random() - 0.5) * 5, cy + (Math.random() - 0.5) * 5, 2.2, 2.2);
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch 2-finger pinch-to-zoom on mobile/tablet
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist, zoom };
      dragModeRef.current = null;
      return;
    }

    const worldPt = clientToWorld(e.clientX, e.clientY);

    if (tool === 'wax') {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragModeRef.current = { type: 'wax', lastX: worldPt.x, lastY: worldPt.y };
      paintWaxStroke(worldPt.x, worldPt.y, worldPt.x + 0.5, worldPt.y + 0.5);
      return;
    }

    if (tool === 'string' && stringSourceId) {
      setStringSourceId(null);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragModeRef.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleRatio = dist / Math.max(20, pinchStartRef.current.dist);
      const nextZoom = Math.max(
        0.5,
        Math.min(1.65, Number((pinchStartRef.current.zoom * scaleRatio).toFixed(2)))
      );
      if (nextZoom !== zoom) {
        const rect = viewportRef.current?.getBoundingClientRect();
        if (rect) {
          const cx = (pts[0].x + pts[1].x) * 0.5 - rect.left;
          const cy = (pts[0].y + pts[1].y) * 0.5 - rect.top;
          const ratio = nextZoom / zoom;
          setPan({
            x: cx - (cx - pan.x) * ratio,
            y: cy - (cy - pan.y) * ratio,
          });
        }
        setZoom(nextZoom);
      }
      return;
    }

    const worldPt = clientToWorld(e.clientX, e.clientY);
    if (tool === 'string' && stringSourceId) {
      setHoverWorld(worldPt);
    }

    const d = dragModeRef.current;
    if (!d) return;

    if (d.type === 'card') {
      const dx = worldPt.x - d.startWorldX;
      const dy = worldPt.y - d.startWorldY;
      const card = boardCards.find((c) => c.id === d.id);
      if (!card) return;
      const { w, h } = getCardDimensions(card.kind);
      const nx = Math.max(16, Math.min(WORLD_W - w - 16, d.origX + dx));
      const ny = Math.max(16, Math.min(WORLD_H - h - 16, d.origY + dy));
      moveBoardCard(d.id, nx, ny);
    } else if (d.type === 'pan') {
      setPan({
        x: d.origPanX + (e.clientX - d.startX),
        y: d.origPanY + (e.clientY - d.startY),
      });
    } else if (d.type === 'wax') {
      paintWaxStroke(d.lastX, d.lastY, worldPt.x, worldPt.y);
      d.lastX = worldPt.x;
      d.lastY = worldPt.y;
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (dragModeRef.current?.type === 'card') {
      monsoonAudio.playPinClick();
    }
    dragModeRef.current = null;
    setGrabbedId(null);
  };

  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>, cardId: string) => {
    if (tool === 'wax') return;
    e.stopPropagation();

    if (tool === 'string') {
      handlePinSelect(cardId);
      return;
    }

    const card = boardCards.find((c) => c.id === cardId);
    if (!card) return;
    const worldPt = clientToWorld(e.clientX, e.clientY);
    setGrabbedId(cardId);
    monsoonAudio.playPinClick();
    dragModeRef.current = {
      type: 'card',
      id: cardId,
      startWorldX: worldPt.x,
      startWorldY: worldPt.y,
      origX: card.x,
      origY: card.y,
    };
  };

  const handlePinSelect = (cardId: string) => {
    if (tool !== 'string') return;
    if (!stringSourceId) {
      monsoonAudio.playPinClick();
      setStringSourceId(cardId);
      return;
    }
    if (stringSourceId === cardId) {
      setStringSourceId(null);
      return;
    }
    monsoonAudio.playStringTie();
    addBoardString(stringSourceId, cardId, stringColor);
    const match = DEDUCTION_PAIRS.find(
      (d) =>
        (d.a === stringSourceId && d.b === cardId) ||
        (d.b === stringSourceId && d.a === cardId)
    );
    if (match && !verifiedDeductions[match.id]) {
      verifyBoardDeduction(match.id);
      monsoonAudio.playClueDiscovered();
      setDeductionToast(match.message);
    }
    setStringSourceId(null);
    setHoverWorld(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = -Math.sign(e.deltaY) * 0.1;
    const nextZoom = Math.max(0.5, Math.min(1.65, Number((zoom + delta).toFixed(2))));
    if (nextZoom === zoom) return;

    const rect = viewportRef.current?.getBoundingClientRect();
    if (rect) {
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const ratio = nextZoom / zoom;
      setPan({
        x: mx - (mx - pan.x) * ratio,
        y: my - (my - pan.y) * ratio,
      });
    }
    setZoom(nextZoom);
  };

  const handleAddNote = () => {
    monsoonAudio.playPaperPickup();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cx = Math.max(80, Math.min(WORLD_W - 260, (vw * 0.5 - pan.x) / zoom - 95));
    const cy = Math.max(80, Math.min(WORLD_H - 220, (vh * 0.48 - pan.y) / zoom - 85));
    addStickyNote(cx, cy);
    setTool('move');
  };

  const handleClearWax = () => {
    const c = waxCanvasRef.current;
    if (!c) return;
    c.getContext('2d')!.clearRect(0, 0, WORLD_W, WORLD_H);
  };

  const resetView = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fitScale = Math.max(0.55, Math.min(1.0, Number(Math.min((vw - 48) / WORLD_W, (vh - 88) / WORLD_H).toFixed(2))));
    setZoom(fitScale);
    setPan({
      x: Math.round((vw - WORLD_W * fitScale) * 0.5),
      y: Math.round((vh - WORLD_H * fitScale) * 0.45),
    });
  };

  const sourceCard = stringSourceId ? boardCards.find((c) => c.id === stringSourceId) : null;
  const sourcePin = sourceCard ? getPinAnchor(sourceCard) : null;
  const verifiedCount = DEDUCTION_PAIRS.filter((d) => Boolean(verifiedDeductions[d.id])).length;

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#0b0806]">
      {/* Whisper-Quiet Top-Left Back Button (Zero Cockpit Header!) */}
      <button
        onClick={() => {
          monsoonAudio.playPinClick();
          setCorkboardOpen(false);
        }}
        className="fixed top-4 left-5 z-50 flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-amber-500/35 text-amber-100/90 font-mono-noir text-[11px] tracking-[0.16em] uppercase shadow-lg transition cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
        <span>Step Back</span>
      </button>

      {/* Quiet Top-Right Deduction Counter */}
      <div className="fixed top-4 right-5 z-50 flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-amber-500/35 font-mono-noir text-[11px] tracking-[0.14em] uppercase text-amber-200 shadow-lg">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        <span>Deductions: {verifiedCount}/{DEDUCTION_PAIRS.length}</span>
      </div>

      {/* Gold Floating Deduction Link Verified Toast */}
      {deductionToast && (
        <button
          onClick={() => setDeductionToast(null)}
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92vw] px-4 py-2.5 rounded-lg bg-[#16110a]/95 border border-amber-400/80 shadow-[0_14px_45px_rgba(0,0,0,0.92)] text-left cursor-pointer"
        >
          <div className="font-mono-noir text-[9.5px] uppercase tracking-[0.22em] text-amber-400 font-bold">
            Deduction Link Verified
          </div>
          <div className="text-xs text-amber-50 mt-0.5 leading-snug">{deductionToast}</div>
        </button>
      )}

      {/* Interactive Corkboard Pan/Zoom Stage */}
      <div
        ref={viewportRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        onWheel={handleWheel}
        className={`w-full h-full relative overflow-hidden touch-none ${
          tool === 'wax'
            ? 'cursor-crosshair'
            : tool === 'string'
            ? 'cursor-cell'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {/* 1600x980 Physical Mahogany-Framed Cork World */}
        <div
          ref={worldRef}
          style={{
            width: `${WORLD_W}px`,
            height: `${WORLD_H}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            boxShadow: '0 30px 100px rgba(0,0,0,0.95)',
            border: '22px solid #2a170c',
            backgroundColor: '#6d4929',
            backgroundImage: `
              radial-gradient(ellipse 68% 58% at 50% 18%, rgba(255, 200, 118, 0.24) 0%, rgba(0,0,0,0) 70%),
              radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 45%, rgba(12,6,3,0.46) 100%),
              repeating-radial-gradient(circle at 22% 33%, rgba(36,18,8,0.14) 0px, rgba(168,118,68,0.12) 2px, transparent 4px)
            `,
          }}
          className="relative"
        >
          {/* Inner brass frame lip */}
          <div className="pointer-events-none absolute inset-0 border-2 border-[#472916] shadow-[inset_0_0_48px_rgba(0,0,0,0.55)]" />

          {/* Pinned Physical Cards (Polaroids, Bhor Ghat Map, Sticky Notes, Clue Cards) */}
          {boardCards.map((card) => (
            <BoardCardVisuals
              key={card.id}
              card={card}
              isGrabbed={grabbedId === card.id}
              stringMode={tool === 'string'}
              isStringSource={stringSourceId === card.id}
              onCardPointerDown={(e) => handleCardPointerDown(e, card.id)}
              onPinClick={() => handlePinSelect(card.id)}
              onUpdateSticky={(text) => updateStickyText(card.id, text)}
              onRemoveCard={() => {
                monsoonAudio.playPaperPickup();
                removeBoardCard(card.id);
              }}
            />
          ))}

          {/* Sagging Physics Yarn Strings SVG Overlay */}
          <svg
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            className="pointer-events-none absolute inset-0 w-full h-full z-20"
          >
            {boardStrings.map((st) => {
              const c1 = boardCards.find((c) => c.id === st.fromId);
              const c2 = boardCards.find((c) => c.id === st.toId);
              if (!c1 || !c2) return null;
              const p1 = getPinAnchor(c1);
              const p2 = getPinAnchor(c2);
              const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
              const sag = Math.min(78, 18 + dist * 0.11);
              const mx = (p1.x + p2.x) * 0.5;
              const my = (p1.y + p2.y) * 0.5 + sag;
              const colorObj = STRING_COLORS.find((sc) => sc.id === st.color) ?? STRING_COLORS[0];

              return (
                <g key={st.id}>
                  {/* Soft shadow cast onto cork */}
                  <path
                    d={`M ${p1.x} ${p1.y + 6} Q ${mx} ${my + 10} ${p2.x} ${p2.y + 6}`}
                    fill="none"
                    stroke={colorObj.shadow}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  {/* Taut woven yarn */}
                  <path
                    d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke={colorObj.hex}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Interactive snip knot in String Mode */}
                  {tool === 'string' && (
                    <circle
                      cx={mx}
                      cy={(p1.y + p2.y) * 0.5 + sag * 0.5}
                      r="9"
                      fill="rgba(12,10,8,0.75)"
                      stroke={colorObj.hex}
                      strokeWidth="2"
                      className="pointer-events-auto cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        monsoonAudio.playPinClick();
                        removeBoardString(st.id);
                      }}
                    >
                      <title>Click to snip yarn</title>
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Live Rubber-Band Yarn Preview While Tying */}
            {tool === 'string' && sourcePin && hoverWorld && (
              <path
                d={`M ${sourcePin.x} ${sourcePin.y} Q ${(sourcePin.x + hoverWorld.x) * 0.5} ${
                  (sourcePin.y + hoverWorld.y) * 0.5 + 32
                } ${hoverWorld.x} ${hoverWorld.y}`}
                fill="none"
                stroke={STRING_COLORS.find((sc) => sc.id === stringColor)?.hex ?? '#c8231f'}
                strokeWidth="3"
                strokeDasharray="8 5"
              />
            )}
          </svg>

          {/* Red Wax Grease Pencil Freehand Canvas */}
          <canvas
            ref={waxCanvasRef}
            width={WORLD_W}
            height={WORLD_H}
            className="pointer-events-none absolute inset-0 w-full h-full z-25"
          />
        </div>
      </div>

      {/* PHYSICAL MAHOGANY BOTTOM PIN-LEDGE (Natural Desk Tray, Zero Scrollbar!) */}
      <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 sm:gap-1.5 px-3 py-1.5 rounded-full bg-[#1a100a]/92 backdrop-blur-md border border-[#5c3922] shadow-[0_14px_40px_rgba(0,0,0,0.85)] max-w-[96vw] overflow-x-auto no-scrollbar whitespace-nowrap">
        <button
          onClick={() => {
            setTool('move');
            setStringSourceId(null);
          }}
          className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-noir text-[10px] tracking-[0.12em] uppercase transition cursor-pointer ${
            tool === 'move'
              ? 'bg-amber-500/25 text-amber-100 border border-amber-400/60'
              : 'text-stone-300 hover:text-amber-100'
          }`}
        >
          <Hand className="w-3.5 h-3.5" />
          <span>Move</span>
        </button>

        <button
          onClick={() => setTool('string')}
          className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-noir text-[10px] tracking-[0.12em] uppercase transition cursor-pointer ${
            tool === 'string'
              ? 'bg-amber-500/25 text-amber-100 border border-amber-400/60'
              : 'text-stone-300 hover:text-amber-100'
          }`}
        >
          <GitCommitHorizontal className="w-3.5 h-3.5" />
          <span>Yarn</span>
        </button>

        {tool === 'string' && (
          <div className="flex items-center gap-1 px-1">
            {STRING_COLORS.map((sc) => (
              <button
                key={sc.id}
                title={sc.label}
                onClick={() => setStringColor(sc.id)}
                style={{ backgroundColor: sc.hex }}
                className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                  stringColor === sc.id ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        )}

        <button
          onClick={() => {
            setTool('wax');
            setStringSourceId(null);
          }}
          className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-noir text-[10px] tracking-[0.12em] uppercase transition cursor-pointer ${
            tool === 'wax'
              ? 'bg-red-900/55 text-red-100 border border-red-400/70'
              : 'text-stone-300 hover:text-amber-100'
          }`}
        >
          <Highlighter className="w-3.5 h-3.5 text-red-400" />
          <span>Wax</span>
        </button>

        {tool === 'wax' && (
          <button
            onClick={handleClearWax}
            title="Wipe Wax Marks"
            className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-full text-stone-300 hover:text-red-200 font-mono-noir text-[10px] uppercase cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Wipe</span>
          </button>
        )}

        <span className="h-3.5 w-[1px] bg-[#4a2f1d] shrink-0" />

        <button
          onClick={handleAddNote}
          className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e6c64e]/20 hover:bg-[#e6c64e]/35 border border-[#e6c64e]/50 text-[#f7e28b] font-mono-noir text-[10px] tracking-[0.1em] uppercase transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Note</span>
        </button>

        <span className="h-3.5 w-[1px] bg-[#4a2f1d] shrink-0 hidden sm:inline" />

        <div className="hidden sm:flex items-center gap-0.5 text-stone-300 shrink-0">
          <button
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.12).toFixed(2))))}
            title="Zoom Out"
            className="p-1 hover:text-amber-200 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-noir text-[10px] w-9 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(1.65, Number((z + 0.12).toFixed(2))))}
            title="Zoom In"
            className="p-1 hover:text-amber-200 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button onClick={resetView} title="Fit Board" className="p-1 hover:text-amber-200 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
