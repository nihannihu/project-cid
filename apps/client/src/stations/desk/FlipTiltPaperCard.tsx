import { useEffect, useRef, useState } from 'react';
import { FlipHorizontal, LampDesk, ZoomIn, ZoomOut, RotateCcw, CheckCircle2 } from 'lucide-react';
import type { ExhibitId } from '../../store/officeStore';
import { EXHIBIT_MAP } from './exhibitsData';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

interface FlipTiltPaperCardProps {
  exhibitId: Extract<ExhibitId, 'E-01' | 'E-05' | 'E-12'>;
  isDiscovered: boolean;
  onDiscoverClue: () => void;
}

export function FlipTiltPaperCard({
  exhibitId,
  isDiscovered,
  onDiscoverClue,
}: FlipTiltPaperCardProps) {
  const [flipped, setFlipped] = useState(false);
  const [backlightOn, setBacklightOn] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, lx: 50, ly: 35 });
  const stageRef = useRef<HTMLDivElement>(null);
  const backlightHoldMs = useRef(0);

  const meta = EXHIBIT_MAP[exhibitId];

  // Reset local inspection transforms whenever exhibit changes
  useEffect(() => {
    setFlipped(false);
    setBacklightOn(false);
    setZoom(1);
    setTilt({ rx: 0, ry: 0, lx: 50, ly: 35 });
    backlightHoldMs.current = 0;
  }, [exhibitId]);

  const handleFlip = () => {
    monsoonAudio.playPaperFlip();
    const next = !flipped;
    setFlipped(next);
    if (next && (exhibitId === 'E-01' || exhibitId === 'E-05')) {
      onDiscoverClue();
    }
  };

  const handleToggleBacklight = () => {
    monsoonAudio.playLampSwitch(!backlightOn);
    const next = !backlightOn;
    setBacklightOn(next);
    if (next && exhibitId === 'E-12') {
      // Holding up to the tungsten lamp immediately exposes the glowing watermark
      window.setTimeout(() => {
        onDiscoverClue();
      }, 450);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({
      rx: -ny * 9,
      ry: nx * 11,
      lx: ((nx + 1) * 0.5) * 100,
      ly: ((ny + 1) * 0.5) * 100,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, lx: 50, ly: 35 });
  };

  const isReceipt = exhibitId === 'E-05';

  return (
    <div className="flex flex-col items-center w-full h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
        <button
          onClick={handleFlip}
          className="flex items-center gap-2 px-3.5 py-2 bg-[#1c1610] hover:bg-[#2a2016] border border-amber-500/50 text-amber-100 font-mono-noir text-[11px] tracking-[0.14em] uppercase transition cursor-pointer shadow"
        >
          <FlipHorizontal className="w-3.5 h-3.5 text-amber-400" />
          <span>{flipped ? 'Show Front' : 'Flip Paper Over'}</span>
        </button>

        {exhibitId === 'E-12' && (
          <button
            onClick={handleToggleBacklight}
            className={`flex items-center gap-2 px-3.5 py-2 border font-mono-noir text-[11px] tracking-[0.14em] uppercase transition cursor-pointer shadow ${
              backlightOn
                ? 'bg-amber-500/25 border-amber-300 text-amber-100 shadow-[0_0_20px_rgba(255,175,64,0.35)]'
                : 'bg-[#1c1610] hover:bg-[#2a2016] border-amber-500/50 text-amber-200'
            }`}
          >
            <LampDesk className="w-3.5 h-3.5 text-amber-400" />
            <span>{backlightOn ? 'Lower From Lamp' : 'Hold Up To Tungsten Lamp'}</span>
          </button>
        )}

        <div className="flex items-center gap-1 bg-[#14100c] border border-stone-700/70 px-2 py-1">
          <button
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))}
            title="Zoom Out"
            className="p-1 text-stone-300 hover:text-amber-200 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-noir text-[10px] text-amber-200 w-11 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(2))))}
            title="Zoom In"
            className="p-1 text-stone-300 hover:text-amber-200 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {(zoom !== 1 || flipped || backlightOn) && (
            <button
              onClick={() => {
                setZoom(1);
                setFlipped(false);
                setBacklightOn(false);
              }}
              title="Reset Sheet"
              className="p-1 text-stone-400 hover:text-amber-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isDiscovered && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 font-mono-noir text-[10px] tracking-wider uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Clue Logged</span>
          </div>
        )}
      </div>

      {/* Interactive 3D Paper Stage */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative flex-1 w-full flex items-center justify-center overflow-auto py-2 px-4"
        style={{ perspective: '1400px' }}
      >
        <div
          className="relative transition-transform duration-300 ease-out shrink-0 will-change-transform"
          style={{
            width: isReceipt ? '330px' : '540px',
            maxWidth: '92vw',
            height: isReceipt ? '485px' : '560px',
            transformStyle: 'preserve-3d',
            transform: `scale(${zoom}) rotateX(${tilt.rx}deg) rotateY(${
              (flipped ? 180 : 0) + tilt.ry
            }deg)`,
          }}
        >
          {/* ================= FRONT FACE ================= */}
          <div
            className="absolute inset-0 shadow-[0_26px_65px_rgba(0,0,0,0.85)]"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(0deg) translateZ(1px)',
              background: isReceipt
                ? 'linear-gradient(165deg, #dce1e5 0%, #cfd6db 55%, #bcc5cc 100%)'
                : 'linear-gradient(160deg, #e7decb 0%, #ddd0b6 55%, #cfc0a0 100%)',
              clipPath: isReceipt
                ? 'polygon(0% 1.5%, 6% 0%, 12% 1.8%, 18% 0.2%, 25% 1.6%, 32% 0%, 39% 1.7%, 46% 0.2%, 53% 1.6%, 60% 0%, 67% 1.8%, 74% 0.2%, 81% 1.7%, 88% 0.1%, 94% 1.5%, 100% 0%, 100% 98.5%, 94% 100%, 88% 98.3%, 81% 99.8%, 74% 98.4%, 67% 100%, 60% 98.3%, 53% 99.8%, 46% 98.2%, 39% 100%, 32% 98.4%, 25% 99.8%, 18% 98.2%, 12% 100%, 6% 98.5%, 0% 100%)'
                : undefined,
            }}
          >
            {/* Dynamic Grazing Lamp Specular Sheen */}
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background: `radial-gradient(circle at ${tilt.lx}% ${tilt.ly}%, rgba(255,236,195,0.28) 0%, rgba(255,220,160,0.06) 35%, rgba(0,0,0,0.08) 100%)`,
              }}
            />

            {/* Backlight Translucent Warm Pool & Embedded Fiber Watermark for E-12 */}
            {exhibitId === 'E-12' && backlightOn && (
              <div
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-300"
                style={{
                  background: `radial-gradient(circle 250px at ${tilt.lx}% ${tilt.ly}%, rgba(255, 204, 102, 0.90) 0%, rgba(255, 162, 52, 0.50) 46%, rgba(16, 10, 5, 0.78) 100%)`,
                }}
              >
                <div className="px-6 py-5 rotate-[-14deg] text-center max-w-[88%] border-y-2 border-amber-950/65">
                  <p className="font-mono-noir text-[10px] font-bold tracking-[0.26em] text-amber-950/90 uppercase">
                    Transmitted Light Watermark · Fiber Layer
                  </p>
                  <p className="font-mono-noir text-base sm:text-lg font-extrabold text-[#3d1404] mt-2 tracking-wider">
                    RESTRICTED PRECURSOR · BATCH VG-04-BWD
                  </p>
                  <p className="font-mono-noir text-sm font-bold text-[#6e1a06] mt-1">
                    TRACER: FLUORESCEIN-TAG 4B
                  </p>
                  <p className="font-mono-noir text-xs font-bold text-red-950 mt-2 pt-1.5 border-t border-amber-950/35">
                    AUTH SIGNATORY: DR. K. GOKHALE [REVOKED 2019]
                  </p>
                </div>
              </div>
            )}

            {/* Document Content */}
            <div className="relative z-0 p-5 sm:p-6 text-[#15120e] h-full flex flex-col justify-between">
              {exhibitId === 'E-01' && <FIRFrontContent />}
              {exhibitId === 'E-05' && <PantryReceiptFrontContent />}
              {exhibitId === 'E-12' && <GSTInvoiceFrontContent />}
            </div>
          </div>

          {/* ================= BACK FACE ================= */}
          <div
            className="absolute inset-0 shadow-[0_26px_65px_rgba(0,0,0,0.85)]"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(1px)',
              background: isReceipt
                ? 'linear-gradient(165deg, #cfd6db 0%, #c1c9d0 60%, #b3bcc4 100%)'
                : 'linear-gradient(160deg, #dcd1ba 0%, #cfc1a5 60%, #c0b090 100%)',
              clipPath: isReceipt
                ? 'polygon(0% 1.5%, 6% 0%, 12% 1.8%, 18% 0.2%, 25% 1.6%, 32% 0%, 39% 1.7%, 46% 0.2%, 53% 1.6%, 60% 0%, 67% 1.8%, 74% 0.2%, 81% 1.7%, 88% 0.1%, 94% 1.5%, 100% 0%, 100% 98.5%, 94% 100%, 88% 98.3%, 81% 99.8%, 74% 98.4%, 67% 100%, 60% 98.3%, 53% 99.8%, 46% 98.2%, 39% 100%, 32% 98.4%, 25% 99.8%, 18% 98.2%, 12% 100%, 6% 98.5%, 0% 100%)'
                : undefined,
            }}
          >
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background: `radial-gradient(circle at ${100 - tilt.lx}% ${tilt.ly}%, rgba(255,236,195,0.26) 0%, rgba(0,0,0,0.08) 100%)`,
              }}
            />
            <div className="relative z-0 p-5 sm:p-6 text-[#15120e] h-full flex flex-col justify-between">
              {exhibitId === 'E-01' && <FIRBackContent />}
              {exhibitId === 'E-05' && <PantryReceiptBackContent />}
              {exhibitId === 'E-12' && <GSTInvoiceBackContent />}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 font-mono-noir text-[10px] tracking-[0.16em] uppercase text-stone-400 text-center">
        {meta.hint}
      </p>
    </div>
  );
}

function FIRFrontContent() {
  return (
    <div className="border-2 border-[#1b1713] p-4 h-full flex flex-col justify-between">
      <div>
        <div className="text-center border-b-2 border-[#1b1713] pb-2">
          <div className="font-serif-noir font-bold text-xs tracking-widest uppercase">
            Maharashtra State Police · Special Crime Branch (CID)
          </div>
          <div className="font-serif-noir font-bold text-base sm:text-lg tracking-wide mt-0.5">
            FIRST INFORMATION REPORT — FORM IIF-I
          </div>
          <div className="font-mono-noir text-[10px] text-[#3a3025]">
            (Under Section 173, Bharatiya Nagarik Suraksha Sanhita, 2023)
          </div>
        </div>

        <div className="mt-2.5 space-y-1 font-mono-noir text-[10.5px]">
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">1. DISTRICT / UNIT:</span>
            <span className="font-semibold">RAIGAD GRP → CID PUNE SCB</span>
          </div>
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">2. POLICE STATION:</span>
            <span className="font-semibold">KARJAT RAILWAY P.S. (CENTRAL RLY)</span>
          </div>
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">3. FIR NO. / DATE:</span>
            <span className="font-semibold">0418 / 2026 · 15-JUL-2026</span>
          </div>
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">4. ACTS & SECTIONS:</span>
            <span className="font-semibold">BNS 2023 §§ 103(1), 238, 61(2)</span>
          </div>
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">5. OCCURRENCE:</span>
            <span className="font-semibold">14-JUL-2026 · 20:54 – 22:26 HRS</span>
          </div>
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">6. LOCATION:</span>
            <span className="font-semibold">11301-S MONSOON EXP · COACH H1, COUPÉ F</span>
          </div>
          <div className="grid grid-cols-[145px_1fr] gap-2">
            <span className="font-bold text-[#3f3427]">7. DECEASED:</span>
            <span className="font-semibold">DR. VIKRAMADITYA DESHMUKH (M/54)</span>
          </div>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-[#1b1713]/60 font-mono-noir text-[10.5px] leading-relaxed">
          <div className="font-bold mb-1">10. BRIEF FACTS (PRELIMINARY INQUEST):</div>
          <p>
            During a 28-minute monsoon boulder halt at Monkey Hill (MHLC, 21:34–22:02), no
            deboarding was logged. Upon reaching Lonavala (22:26), Coach Attendant Suresh
            Pawar reported Coupé F bolted from INSIDE. TTE Tushar Kadam opened the corridor
            latch using an emergency T-key. Victim’s wristwatch was shattered at 22:11;
            whistleblower briefcase contents replaced with blank A4 reams.
          </p>
        </div>
      </div>

      <div className="flex items-end justify-between pt-2 mt-2 border-t border-[#1b1713]/40">
        <div className="font-mono-noir text-[10px]">
          <div>ROAC — Read Over & Acknowledged</div>
          <div className="font-bold">DISPATCHED: HON. JMFC PUNE</div>
        </div>
        <div className="border-2 border-red-800/85 px-3 py-1 rotate-[-8deg] text-center text-red-800/90 font-mono-noir">
          <div className="text-xs font-extrabold tracking-widest">CONFIDENTIAL</div>
          <div className="text-[8px] font-bold">CID SPECIAL CRIME BRANCH</div>
        </div>
      </div>
    </div>
  );
}

function FIRBackContent() {
  return (
    <div className="border-2 border-[#1b1713]/70 p-5 h-full flex flex-col justify-between relative">
      <div>
        <div className="font-mono-noir text-xs font-bold tracking-widest uppercase border-b border-[#1b1713]/40 pb-2">
          REVERSE ENDORSEMENT · MAGISTRATE & CID TRANSFER MEMO
        </div>
        <div className="mt-4 font-mono-noir text-xs space-y-2.5 leading-relaxed">
          <div>
            <span className="font-bold">CASE TRANSFER ORDER:</span> GRP/KJT-TR-881/2026
          </div>
          <div>
            <span className="font-bold">ISSUING AUTHORITY:</span> DCP A. R. Deshpande (Special
            Crime Branch, Pune)
          </div>
          <div>
            <span className="font-bold">TIME RECEIVED:</span> 15-JUL-2026 · 01:40 HRS IST
          </div>
          <p className="pt-2 text-[11px] text-[#2d261d]">
            All physical exhibits recovered from Coach H1 (Berths 1–24) sealed under Chain-of-Custody
            Manifest #44. Forensic Lab Rush Quotas strictly capped at 02 orders pending preliminary
            warrant review.
          </p>
        </div>

        {/* Handwritten Pencil Margin Note */}
        <div className="mt-8 p-4 border border-dashed border-[#4e463c]/60 bg-[#cbbca0]/45 rotate-[-1.5deg]">
          <div className="font-mono-noir text-[10px] uppercase tracking-wider text-[#55493a] mb-1">
            Faint Graphite Margin Note (Bottom-Right Corner):
          </div>
          <p className="font-typewriter text-sm sm:text-base text-[#23201c] leading-snug">
            “Priority transfer pushed straight from Mantralaya at 01:15 AM — check the Panaji
            shell firm link before filing anything. — A.R.D.”
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#1b1713]/30 font-mono-noir text-[10px]">
        <div className="w-24 h-24 rounded-full border-2 border-indigo-900/70 flex flex-col items-center justify-center text-center text-indigo-950/80 rotate-[-12deg]">
          <span className="text-[8px] font-bold">JMFC COURT</span>
          <span className="text-[10px] font-extrabold">SEALED</span>
          <span className="text-[8px]">15 JUL 2026</span>
        </div>
        <div className="text-right">
          <div className="font-typewriter text-base">A. R. Deshpande</div>
          <div className="font-bold">Deputy Commissioner of Police (CID)</div>
        </div>
      </div>
    </div>
  );
}

function PantryReceiptFrontContent() {
  return (
    <div className="font-mono-noir text-[11px] text-[#1a1f24] h-full flex flex-col justify-between py-2">
      <div>
        <div className="text-center border-b border-dashed border-[#46505a] pb-3">
          <div className="font-bold text-sm tracking-wider">IRCTC ONBOARD CATERING</div>
          <div className="text-[10px]">SUNSHINE HOSPITALITY SERVICES</div>
          <div className="text-[10px]">TRAIN: 11301-S MONSOON EXPRESS</div>
          <div className="text-[10px]">GSTIN: 27AAACI9248D1Z2</div>
        </div>

        <div className="py-3 border-b border-dashed border-[#46505a] space-y-1 text-[10px]">
          <div className="flex justify-between">
            <span>BILL NO: #CR-88412</span>
            <span>COACH: H1</span>
          </div>
          <div className="flex justify-between">
            <span>DATE: 14-JUL-2026</span>
            <span className="font-bold">TIME: 21:12:08</span>
          </div>
          <div>STEWARD: SURESH PAWAR (ID #419)</div>
        </div>

        <div className="py-3 border-b border-dashed border-[#46505a] space-y-1.5">
          <div className="flex justify-between font-bold">
            <span>ITEM</span>
            <span>QTY · AMT</span>
          </div>
          <div className="flex justify-between">
            <span>MASALA CHAI FLASK</span>
            <span>2 × ₹160.00</span>
          </div>
          <div className="flex justify-between">
            <span>RAIL NEER 1L CHILLED</span>
            <span>1 × ₹20.00</span>
          </div>
        </div>

        <div className="pt-3 flex justify-between text-sm font-extrabold">
          <span>TOTAL PAID (CASH)</span>
          <span>₹180.00</span>
        </div>
      </div>

      <div className="text-center text-[9px] text-[#4a545e] border-t border-dashed border-[#46505a] pt-2">
        <div>THANK YOU · SAFE MONSOON JOURNEY</div>
        <div className="mt-1 tracking-widest">|||| || ||| |||| ||| ||</div>
      </div>
    </div>
  );
}

function PantryReceiptBackContent() {
  return (
    <div className="h-full flex flex-col justify-between py-4 px-1">
      <div className="font-mono-noir text-[10px] uppercase tracking-widest text-[#4b5560] border-b border-[#5b6570]/40 pb-2">
        Reverse Side · Crumpled Thermal Paper
      </div>

      {/* Hasty Blue Ballpoint Handwriting */}
      <div className="my-auto p-4 bg-[#b9c4cf]/35 border border-[#4a648a]/30 rotate-[-2deg]">
        <p className="font-typewriter text-lg sm:text-xl text-[#13326b] leading-relaxed">
          “Coupé G — 2 glasses, Rs. 1,000 cash.
          <br />
          Keep TTE Kadam quiet. Don’t log my berth swap.”
        </p>
        <div className="mt-3 text-right font-typewriter text-lg text-[#13326b] font-bold">
          — R. S. (21:12)
        </div>
      </div>

      <div className="font-mono-noir text-[10px] text-[#3a4450]">
        <div>FORENSIC NOTE: Blue ballpoint indentation matches Cabin A passenger Rohan Sawant.</div>
      </div>
    </div>
  );
}

function GSTInvoiceFrontContent() {
  return (
    <div className="border-2 border-[#1f2937] p-4 sm:p-5 h-full flex flex-col justify-between font-mono-noir text-[11px]">
      <div>
        <div className="flex items-start justify-between border-b-2 border-[#1f2937] pb-2.5">
          <div>
            <div className="font-serif-noir font-bold text-lg text-[#111827]">
              VAYUGEN PHARMACEUTICALS LTD.
            </div>
            <div className="text-[10px] text-[#374151]">
              R&D Cold-Chain Annex · Wakad MIDC, Pune 411057
            </div>
            <div className="text-[10px] font-bold">GSTIN: 27AABCV4821K1Z5</div>
          </div>
          <div className="text-right">
            <div className="font-bold text-xs bg-[#1f2937] text-[#e7decb] px-2 py-0.5">
              TAX INVOICE
            </div>
            <div className="text-[10px] mt-1">INV: VG/26-27/0914</div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] bg-[#d4c6ab]/55 p-2.5 border border-[#1f2937]/30">
          <div>
            <span className="font-bold">DISPATCH DATE:</span> 11-JUL-2026
          </div>
          <div>
            <span className="font-bold">COURIER MODE:</span> COLD POUCH
          </div>
          <div className="col-span-2">
            <span className="font-bold">CONSIGNEE:</span> INDEPENDENT TOXICOLOGY CONSULTANCY ·
            DADAR EAST, MUMBAI
          </div>
        </div>

        <table className="w-full mt-3.5 border-collapse text-[10px]">
          <thead>
            <tr className="border-b-2 border-[#1f2937] text-left">
              <th className="py-1">HSN</th>
              <th className="py-1">DESCRIPTION</th>
              <th className="py-1 text-right">QTY</th>
              <th className="py-1 text-right">AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#1f2937]/30">
              <td className="py-2">3822</td>
              <td className="py-2 font-semibold">
                Reference Cardiac Assay Kit (Vial Set C-9)
              </td>
              <td className="py-2 text-right">25 mL</td>
              <td className="py-2 text-right">₹14,200</td>
            </tr>
            <tr className="border-b border-[#1f2937]/30">
              <td className="py-2">3923</td>
              <td className="py-2">Insulated SS Cryo-Flask Liner (500 mL)</td>
              <td className="py-2 text-right">01 Pc</td>
              <td className="py-2 text-right">₹2,400</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="border-t-2 border-[#1f2937] pt-3 flex items-end justify-between">
        <div className="text-[10px] text-[#374151] max-w-[65%]">
          <span className="font-bold text-[#111827]">INSPECTION TIP:</span> Heavy cotton-fiber
          security bond paper. Hold up to the tungsten lamp to inspect embedded batch watermark.
        </div>
        <div className="text-right">
          <div className="text-[10px]">TOTAL INCL. 18% GST</div>
          <div className="text-base font-extrabold">₹19,588.00</div>
        </div>
      </div>
    </div>
  );
}

function GSTInvoiceBackContent() {
  return (
    <div className="border border-[#1f2937]/50 p-5 h-full flex flex-col justify-between font-mono-noir text-[11px]">
      <div className="text-[10px] uppercase tracking-widest text-[#4b5563]">
        Reverse · VayuGen R&D Dispatch Carbon Backing
      </div>
      <div className="my-auto text-center space-y-2 text-[#374151]">
        <p className="font-bold">STANDARD TERMS OF COLD-CHAIN CARRIAGE</p>
        <p className="text-[10px] leading-relaxed">
          All Schedule-H1 assay reagents must remain sealed at 2°C–8°C during Mumbai–Pune
          transit. Watermark verification required on Front Face under angled/transmitted light.
        </p>
      </div>
      <div className="text-[10px] text-right text-[#4b5563]">FORM VAT/GST-R1 ARCHIVE COPY</div>
    </div>
  );
}
