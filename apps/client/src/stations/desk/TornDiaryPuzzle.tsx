import { useEffect, useRef, useState } from 'react';
import { RotateCw, CheckCircle2, Sparkles } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

interface TornDiaryPuzzleProps {
  isSolved: boolean;
  onSolve: () => void;
}

interface DiaryFragmentDef {
  id: number;
  // Target grid coordinates (2 columns x 3 rows inside assembled sheet)
  col: number;
  row: number;
  lines: string[];
  clipPath: string;
  startX: number;
  startY: number;
  startRot: number;
}

const PIECE_W = 205;
const PIECE_H = 140;
const BOARD_W = 840;
const BOARD_H = 500;
const ORIGIN_X = (BOARD_W - PIECE_W * 2) / 2;
const ORIGIN_Y = (BOARD_H - PIECE_H * 3) / 2;

const FRAGMENTS: DiaryFragmentDef[] = [
  {
    id: 0,
    col: 0,
    row: 0,
    lines: ['14 JULY · 18:10 HRS', 'Taking 11301-S Coupe F.', 'Must reach Pune by 23:45'],
    clipPath: 'polygon(0% 0%, 97% 0%, 100% 24%, 93% 48%, 99% 74%, 95% 100%, 66% 94%, 34% 100%, 0% 96%)',
    startX: 20,
    startY: 22,
    startRot: 90,
  },
  {
    id: 1,
    col: 1,
    row: 0,
    lines: ['(MONSOON EXP)', 'to hand Justice Patwardhan', 'the 2004 Bhiwandi ledger.'],
    clipPath: 'polygon(4% 0%, 100% 0%, 98% 96%, 68% 100%, 34% 94%, 0% 100%, 3% 74%, 0% 48%, 6% 24%)',
    startX: 615,
    startY: 20,
    startRot: 270,
  },
  {
    id: 2,
    col: 0,
    row: 1,
    lines: ['Raichand takes the fall', 'for CardioVex IPO fraud.', 'My personal immunity is'],
    clipPath: 'polygon(0% 4%, 34% 0%, 66% 6%, 96% 0%, 100% 35%, 94% 68%, 99% 98%, 55% 94%, 0% 98%)',
    startX: 18,
    startY: 182,
    startRot: 180,
  },
  {
    id: 3,
    col: 1,
    row: 1,
    lines: ['GUARANTEED if the old', 'annex fire blame remains', 'pinned on that dead'],
    clipPath: 'polygon(2% 0%, 36% 5%, 68% 0%, 100% 4%, 98% 96%, 62% 100%, 28% 95%, 0% 99%, 5% 68%, 0% 35%)',
    startX: 618,
    startY: 180,
    startRot: 90,
  },
  {
    id: 4,
    col: 0,
    row: 2,
    lines: ['junior pharmacist:', 'SIDDHARTH GOKHALE.', 'Lock USB inside coat'],
    clipPath: 'polygon(0% 3%, 55% 0%, 98% 5%, 94% 38%, 100% 70%, 96% 100%, 0% 100%)',
    startX: 24,
    startY: 342,
    startRot: 270,
  },
  {
    id: 5,
    col: 1,
    row: 2,
    lines: ['pocket. Burn these', 'notes at Lonavala.', '— V. Deshmukh'],
    clipPath: 'polygon(2% 4%, 32% 0%, 62% 5%, 99% 2%, 100% 100%, 0% 100%, 4% 70%, 0% 38%)',
    startX: 612,
    startY: 340,
    startRot: 180,
  },
];

interface PieceState {
  id: number;
  x: number;
  y: number;
  rot: number;
  snapped: boolean;
  z: number;
}

export function TornDiaryPuzzle({ isSolved, onSolve }: TornDiaryPuzzleProps) {
  const [pieces, setPieces] = useState<PieceState[]>(() =>
    FRAGMENTS.map((f, idx) => ({
      id: f.id,
      x: isSolved ? ORIGIN_X + f.col * PIECE_W : f.startX,
      y: isSolved ? ORIGIN_Y + f.row * PIECE_H : f.startY,
      rot: isSolved ? 0 : f.startRot,
      snapped: isSolved,
      z: idx + 1,
    }))
  );
  const [selectedId, setSelectedId] = useState<number>(0);

  const boardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);
  const maxZRef = useRef(20);
  const solvedFiredRef = useRef(isSolved);

  const snappedCount = pieces.filter((p) => p.snapped).length;
  const allSolved = snappedCount === FRAGMENTS.length;

  useEffect(() => {
    if (allSolved && !solvedFiredRef.current) {
      solvedFiredRef.current = true;
      onSolve();
    }
  }, [allSolved, onSolve]);

  const rotatePiece = (id: number) => {
    setPieces((prev) =>
      prev.map((p) => {
        if (p.id !== id || p.snapped) return p;
        const nextRot = (p.rot + 90) % 360;
        const def = FRAGMENTS[p.id];
        const tx = ORIGIN_X + def.col * PIECE_W;
        const ty = ORIGIN_Y + def.row * PIECE_H;
        const dist = Math.hypot(p.x - tx, p.y - ty);
        if (nextRot === 0 && dist < 44) {
          monsoonAudio.playPaperSnap();
          return { ...p, x: tx, y: ty, rot: 0, snapped: true };
        }
        monsoonAudio.playPaperPickup();
        return { ...p, rot: nextRot };
      })
    );
  };

  // Press R to rotate selected torn fragment
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') {
        rotatePiece(selectedId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  const getBoardCoords = (clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { bx: 0, by: 0 };
    return {
      bx: ((clientX - rect.left) / rect.width) * BOARD_W,
      by: ((clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const handlePieceDown = (e: React.PointerEvent<HTMLDivElement>, id: number) => {
    e.stopPropagation();
    setSelectedId(id);
    const piece = pieces.find((p) => p.id === id);
    if (!piece || piece.snapped) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const { bx, by } = getBoardCoords(e.clientX, e.clientY);
    dragRef.current = {
      id,
      offsetX: bx - piece.x,
      offsetY: by - piece.y,
      moved: false,
    };
    maxZRef.current += 1;
    monsoonAudio.playPaperPickup();
    setPieces((prev) => prev.map((p) => (p.id === id ? { ...p, z: maxZRef.current } : p)));
  };

  const handlePieceMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const { bx, by } = getBoardCoords(e.clientX, e.clientY);
    const nx = Math.max(0, Math.min(BOARD_W - PIECE_W, bx - d.offsetX));
    const ny = Math.max(0, Math.min(BOARD_H - PIECE_H, by - d.offsetY));
    d.moved = true;
    setPieces((prev) => prev.map((p) => (p.id === d.id ? { ...p, x: nx, y: ny } : p)));
  };

  const handlePieceUp = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;

    setPieces((prev) =>
      prev.map((p) => {
        if (p.id !== d.id || p.snapped) return p;
        const def = FRAGMENTS[p.id];
        const tx = ORIGIN_X + def.col * PIECE_W;
        const ty = ORIGIN_Y + def.row * PIECE_H;
        const dist = Math.hypot(p.x - tx, p.y - ty);
        if (p.rot === 0 && dist < 44) {
          monsoonAudio.playPaperSnap();
          return { ...p, x: tx, y: ty, snapped: true, z: 2 };
        }
        return p;
      })
    );
  };

  const handleAutoAlignDemo = () => {
    monsoonAudio.playPaperSnap();
    setPieces(
      FRAGMENTS.map((f) => ({
        id: f.id,
        x: ORIGIN_X + f.col * PIECE_W,
        y: ORIGIN_Y + f.row * PIECE_H,
        rot: 0,
        snapped: true,
        z: 2,
      }))
    );
  };

  return (
    <div className="flex flex-col items-center w-full h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
        <button
          onClick={() => rotatePiece(selectedId)}
          disabled={allSolved}
          className="flex items-center gap-2 px-3.5 py-2 bg-[#1c1610] hover:bg-[#2a2016] disabled:opacity-40 border border-amber-500/50 text-amber-100 font-mono-noir text-[11px] tracking-[0.14em] uppercase transition cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5 text-amber-400" />
          <span>Rotate Selected (R)</span>
        </button>

        <div className="px-3 py-1.5 bg-[#120f0c] border border-stone-700/60 font-mono-noir text-[10px] tracking-wider uppercase text-amber-300">
          Fragments Snapped: {snappedCount} / {FRAGMENTS.length}
        </div>

        {!allSolved && (
          <button
            onClick={handleAutoAlignDemo}
            title="Assist Tape Assembly"
            className="flex items-center gap-1.5 px-3 py-2 bg-[#14100c] hover:bg-[#221b14] border border-stone-700/70 text-stone-300 hover:text-amber-200 font-mono-noir text-[10px] tracking-wider uppercase cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Auto-Tape Remaining</span>
          </button>
        )}

        {allSolved && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 font-mono-noir text-[10px] tracking-wider uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Diary Page Reconstructed</span>
          </div>
        )}
      </div>

      {/* Leather Blotter Reconstruction Mat */}
      <div className="flex-1 w-full flex items-center justify-center overflow-auto py-1 px-2">
        <div
          ref={boardRef}
          className="relative shadow-[inset_0_0_50px_rgba(0,0,0,0.75)] border-2 border-amber-700/40 select-none overflow-hidden"
          style={{
            width: `${BOARD_W}px`,
            maxWidth: '94vw',
            aspectRatio: `${BOARD_W} / ${BOARD_H}`,
            background: 'radial-gradient(circle at center, #1a3026 0%, #102019 72%, #0a140f 100%)',
          }}
        >
          {/* Faint Dashed Assembly Target Frame */}
          <div
            className="pointer-events-none absolute border-2 border-dashed border-amber-400/28 bg-black/15"
            style={{
              left: `${(ORIGIN_X / BOARD_W) * 100}%`,
              top: `${(ORIGIN_Y / BOARD_H) * 100}%`,
              width: `${((PIECE_W * 2) / BOARD_W) * 100}%`,
              height: `${((PIECE_H * 3) / BOARD_H) * 100}%`,
            }}
          >
            <div className="font-mono-noir text-[9px] tracking-[0.22em] uppercase text-amber-300/45 text-center mt-2">
              Forensic Reconstruction Zone · Align 6 Torn Scraps
            </div>
          </div>

          {/* 6 Torn Diary Scraps */}
          {pieces.map((p) => {
            const def = FRAGMENTS[p.id];
            const isSelected = selectedId === p.id && !p.snapped;
            return (
              <div
                key={p.id}
                onPointerDown={(e) => handlePieceDown(e, p.id)}
                onPointerMove={handlePieceMove}
                onPointerUp={handlePieceUp}
                onPointerCancel={handlePieceUp}
                onDoubleClick={() => rotatePiece(p.id)}
                style={{
                  left: `${(p.x / BOARD_W) * 100}%`,
                  top: `${(p.y / BOARD_H) * 100}%`,
                  width: `${(PIECE_W / BOARD_W) * 100}%`,
                  height: `${(PIECE_H / BOARD_H) * 100}%`,
                  zIndex: p.z,
                  transform: `rotate(${p.rot}deg)`,
                  filter: p.snapped
                    ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))'
                    : isSelected
                    ? 'drop-shadow(0 12px 22px rgba(245,158,11,0.35))'
                    : 'drop-shadow(0 8px 16px rgba(0,0,0,0.65))',
                }}
                className={`absolute transition-transform duration-150 touch-none ${
                  p.snapped ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
                }`}
              >
                <div
                  className="w-full h-full px-4 py-3 flex flex-col justify-center"
                  style={{
                    clipPath: def.clipPath,
                    background:
                      'repeating-linear-gradient(to bottom, #e8dec8 0px, #e8dec8 27px, #9fb2c7 28px)',
                    outline: isSelected ? '2px solid rgba(251, 191, 36, 0.85)' : undefined,
                  }}
                >
                  {def.lines.map((ln, idx) => (
                    <div
                      key={idx}
                      className="font-typewriter text-[12px] sm:text-[13.5px] leading-[28px] text-[#1a1815] font-bold whitespace-nowrap"
                    >
                      {ln}
                    </div>
                  ))}
                </div>

                {/* Translucent Scotch Tape Strip when Snapped */}
                {p.snapped && (
                  <div className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 w-10 h-3 bg-amber-100/35 border border-white/25 rotate-[-4deg]" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-2 font-mono-noir text-[10px] tracking-[0.15em] uppercase text-stone-400 text-center">
        Drag fragments onto the target frame. Double-click or press [R] to rotate 90°.
      </p>
    </div>
  );
}
