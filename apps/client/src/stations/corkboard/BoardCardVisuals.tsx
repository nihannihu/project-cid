import { X } from 'lucide-react';
import type { BoardCard } from '../../store/officeStore';
import { EvidenceImage } from '../../ui/EvidenceImage';

export function getCardDimensions(kind: BoardCard['kind']): { w: number; h: number } {
  switch (kind) {
    case 'map':
      return { w: 470, h: 310 };
    case 'polaroid':
      return { w: 212, h: 254 };
    case 'sticky':
      return { w: 194, h: 174 };
    case 'clue':
      return { w: 238, h: 148 };
  }
}

export function getPinAnchor(card: BoardCard): { x: number; y: number } {
  const { w } = getCardDimensions(card.kind);
  return { x: card.x + w * 0.5, y: card.y + 14 };
}

interface BoardCardVisualsProps {
  card: BoardCard;
  isGrabbed: boolean;
  stringMode: boolean;
  isStringSource: boolean;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPinClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onUpdateSticky: (text: string) => void;
  onRemoveCard: () => void;
}

export function BoardCardVisuals({
  card,
  isGrabbed,
  stringMode,
  isStringSource,
  onCardPointerDown,
  onPinClick,
  onUpdateSticky,
  onRemoveCard,
}: BoardCardVisualsProps) {
  const { w, h } = getCardDimensions(card.kind);

  return (
    <div
      onPointerDown={onCardPointerDown}
      style={{
        left: `${card.x}px`,
        top: `${card.y}px`,
        width: `${w}px`,
        minHeight: `${h}px`,
        transform: `rotate(${card.rot}deg) scale(${isGrabbed ? 1.03 : 1})`,
        zIndex: isGrabbed ? 40 : card.kind === 'map' ? 8 : 14,
        filter: isGrabbed
          ? 'drop-shadow(0 18px 28px rgba(0,0,0,0.68))'
          : 'drop-shadow(0 7px 14px rgba(0,0,0,0.48))',
      }}
      className={`group absolute select-none transition-shadow duration-150 ${
        stringMode ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Glossy 3D Pushpin at Top Center */}
      <button
        type="button"
        onPointerDown={(e) => {
          if (stringMode) e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onPinClick(e);
        }}
        title={stringMode ? 'Click Pushpin to Tie/Connect Yarn' : 'Pushpin'}
        className={`absolute left-1/2 -top-1 -translate-x-1/2 z-30 w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
          isStringSource
            ? 'scale-125 ring-4 ring-amber-300/80'
            : stringMode
            ? 'hover:scale-125 ring-2 ring-white/50'
            : ''
        }`}
      >
        <span
          className="w-4 h-4 rounded-full shadow-[0_3px_5px_rgba(0,0,0,0.65)] border border-black/30 relative"
          style={{ backgroundColor: card.pinColor }}
        >
          <span className="absolute top-0.5 left-1 w-1.5 h-1.5 rounded-full bg-white/75" />
        </span>
      </button>

      {/* Optional Delete Button on User Sticky Notes */}
      {card.editable && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemoveCard();
          }}
          title="Remove Sticky Note"
          className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 z-30 p-0.5 rounded bg-black/20 hover:bg-black/45 text-[#382915] transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {/* CARD CONTENT BY PHYSICAL TYPE */}
      {card.kind === 'map' && <BhorGhatMapVisual title={card.title} subtitle={card.subtitle} />}

      {card.kind === 'polaroid' && (
        <PolaroidVisual
          title={card.title}
          subtitle={card.subtitle}
          scene={card.scene || 'victim'}
        />
      )}

      {card.kind === 'sticky' && (
        <div
          className="w-full h-[174px] pt-6 pb-3 px-3.5 flex flex-col justify-between"
          style={{
            background: 'linear-gradient(165deg, #f2d96b 0%, #e6c64e 75%, #d6b23a 100%)',
          }}
        >
          <textarea
            value={card.body ?? card.title}
            onPointerDown={(e) => {
              // Allow typing directly when clicked cleanly without blocking drag from header edge
              e.stopPropagation();
            }}
            onChange={(e) => onUpdateSticky(e.target.value)}
            rows={4}
            className="w-full h-full bg-transparent resize-none outline-none font-typewriter text-[15px] leading-snug text-[#22190c] font-bold placeholder:text-[#5c4820]"
            placeholder="Write theory..."
          />
          <div className="font-mono-noir text-[8px] tracking-widest uppercase text-[#6e5623]/75 text-right">
            Drag Pin Edge · Editable
          </div>
        </div>
      )}

      {card.kind === 'clue' && (
        <div
          className="w-full min-h-[148px] pt-5 pb-3 px-3.5 border border-[#a89a7e]"
          style={{
            background: 'linear-gradient(170deg, #ede5d4 0%, #e1d5bc 100%)',
          }}
        >
          <div className="border-b border-[#b4362c]/45 pb-1 mb-1.5">
            <div className="font-mono-noir text-[9px] font-bold tracking-widest uppercase text-[#9e261f]">
              CID Logged Exhibit
            </div>
            <div className="font-serif-noir text-[15px] font-bold text-[#181410] leading-tight">
              {card.title}
            </div>
          </div>
          <p className="font-mono-noir text-[10px] leading-snug text-[#2f271e] line-clamp-4">
            {card.body}
          </p>
        </div>
      )}
    </div>
  );
}

function BhorGhatMapVisual({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div
      className="w-full h-[310px] pt-5 pb-3 px-4 border border-[#8e7d60]"
      style={{
        background: 'linear-gradient(165deg, #e7dec8 0%, #dcd0b4 100%)',
      }}
    >
      <div className="border border-[#3b3022]/60 h-full p-2.5 flex flex-col justify-between relative overflow-hidden">
        <div>
          <div className="font-mono-noir text-[12px] font-bold tracking-wider text-[#18130e]">
            {title}
          </div>
          {subtitle && (
            <div className="font-mono-noir text-[9.5px] font-bold text-[#6e241c]">{subtitle}</div>
          )}
        </div>

        <svg viewBox="0 0 430 220" className="w-full h-[215px]">
          {/* Subtle Topographic Contours */}
          <ellipse
            cx="215"
            cy="115"
            rx="165"
            ry="68"
            transform="rotate(-14 215 115)"
            fill="none"
            stroke="rgba(120,96,65,0.22)"
            strokeWidth="1.5"
          />
          <ellipse
            cx="215"
            cy="115"
            rx="115"
            ry="44"
            transform="rotate(-14 215 115)"
            fill="none"
            stroke="rgba(120,96,65,0.22)"
            strokeWidth="1.5"
          />

          {/* Railway Line (Solid Crimson) */}
          <path
            d="M 38 175 C 120 155, 185 75, 255 82 C 315 88, 345 45, 392 34"
            fill="none"
            stroke="#a8201a"
            strokeWidth="4"
          />

          {/* Parallel Expressway (Dashed Navy) */}
          <path
            d="M 42 195 C 155 186, 235 128, 390 66"
            fill="none"
            stroke="#1c4d7a"
            strokeWidth="3"
            strokeDasharray="7 5"
          />

          {/* Station Nodes */}
          {[
            { x: 42, y: 174, label: 'KARJAT (20:54)', col: '#a8201a', dy: 16 },
            { x: 175, y: 112, label: 'TUNNEL #9 (21:19)', col: '#a8201a', dy: -12 },
            { x: 256, y: 82, label: 'MONKEY HILL (21:34)', col: '#c92a2a', dy: -13 },
            { x: 374, y: 38, label: 'LONAVALA (22:26)', col: '#a8201a', dy: 17 },
            { x: 255, y: 140, label: 'KHALAPUR TOLL (22:19)', col: '#1c4d7a', dy: 17 },
          ].map((st) => (
            <g key={st.label}>
              <circle cx={st.x} cy={st.y} r="5.5" fill={st.col} stroke="#f5eedc" strokeWidth="2" />
              <text
                x={st.x}
                y={st.y + st.dy}
                textAnchor="middle"
                fill="#18120c"
                fontSize="10"
                fontWeight="bold"
                fontFamily="IBM Plex Mono, monospace"
              >
                {st.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

function PolaroidVisual({
  title,
  subtitle,
  scene,
}: {
  title: string;
  subtitle?: string;
  scene: 'victim' | 'karjat' | 'coach' | 'fire' | 'culvert';
}) {
  return (
    <div className="w-full h-[254px] bg-[#ece3cf] pt-5 px-3 pb-3 border border-[#c7bca4] flex flex-col justify-between shadow-inner">
      <div className="w-full h-[168px] overflow-hidden bg-[#0c0f14] relative">
        {scene === 'victim' && (
          <EvidenceImage
            wrapperClassName="w-full h-full"
            src="/evidence/thumb/e07_karjat_polaroid.webp"
            alt="Coupé F Window Inspection"
            draggable={false}
            className="w-full h-full object-cover object-[70%_48%] scale-[1.8] saturate-[0.55] contrast-[1.2] brightness-[0.88]"
          />
        )}

        {scene === 'karjat' && (
          <EvidenceImage
            wrapperClassName="w-full h-full"
            src="/evidence/thumb/e07_karjat_polaroid.webp"
            alt="Karjat Platform 2 Candid"
            draggable={false}
            className="w-full h-full object-cover"
          />
        )}

        {scene === 'fire' && (
          <EvidenceImage
            wrapperClassName="w-full h-full"
            src="/evidence/thumb/polaroid_2004_fire.webp"
            alt="2004 Bhiwandi Fire Press Archive"
            draggable={false}
            className="w-full h-full object-cover"
          />
        )}

        {scene === 'culvert' && (
          <EvidenceImage
            wrapperClassName="w-full h-full"
            src="/evidence/thumb/e13_monkey_hill_night.webp"
            alt="Monkey Hill Culvert Night Drop"
            draggable={false}
            className="w-full h-full object-cover contrast-[1.15]"
          />
        )}

        {scene === 'coach' && (
          <svg viewBox="0 0 190 160" className="w-full h-full">
            <rect width="190" height="160" fill="#0d1b2a" />
            <g stroke="rgba(148,197,248,0.12)" strokeWidth="0.6">
              {[20, 40, 60, 80, 100, 120, 140].map((y) => (
                <line key={y} x1="0" y1={y} x2="190" y2={y} />
              ))}
              {[30, 60, 90, 120, 150].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="160" />
              ))}
            </g>
            <text x="14" y="24" fill="#cbd5e1" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
              DRG NO. CR-LHB-LWGFAC-H1
            </text>
            <rect x="14" y="44" width="162" height="68" fill="none" stroke="#93c5fd" strokeWidth="1.5" />
            <line x1="14" y1="90" x2="176" y2="90" stroke="#93c5fd" strokeWidth="1.2" />
            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((lbl, idx) => (
              <g key={lbl}>
                <rect
                  x={14 + idx * 20.25}
                  y="44"
                  width="20.25"
                  height="46"
                  fill={lbl === 'F' ? 'rgba(220,38,38,0.52)' : lbl === 'E' ? 'rgba(217,119,6,0.28)' : 'none'}
                  stroke="#93c5fd"
                  strokeWidth="0.9"
                />
                <text
                  x={21 + idx * 20.25}
                  y="71"
                  fill="#f8fafc"
                  fontSize="9.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {lbl}
                </text>
              </g>
            ))}
            <text x="14" y="136" fill="#fca5a5" fontSize="9" fontWeight="bold" fontFamily="monospace">
              COUPÉ F (19–20) · T-KEY CAM
            </text>
          </svg>
        )}

        {/* Authentic Polaroid subtle film vignette & surface reflection */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 28px rgba(0,0,0,0.48)',
          }}
        />
      </div>

      <div>
        <div className="font-mono-noir text-[11px] font-bold text-[#14100c] leading-tight truncate">
          {title}
        </div>
        {subtitle && (
          <div className="font-mono-noir text-[9.5px] font-semibold text-[#574534] truncate">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
