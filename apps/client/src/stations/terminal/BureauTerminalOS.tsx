import { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  FileWarning,
  Landmark,
  Newspaper,
  Printer,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useOfficeStore } from '../../store/officeStore';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { EvidenceImage } from '../../ui/EvidenceImage';
import {
  CCTV_FEEDS,
  LAND_EXTRACTS,
  MCA_DATABASE,
  NEWSPAPER_ARCHIVE,
  TERMINAL_CLUES,
  VAHAN_DATABASE,
} from './terminalData';

type TerminalTab = 'press' | 'vahan' | 'mca' | 'cctv' | 'social' | 'subpoena';

export function BureauTerminalOS() {
  const terminalOpen = useOfficeStore((s) => s.terminalOpen);
  const setTerminalOpen = useOfficeStore((s) => s.setTerminalOpen);
  const subpoenasRemaining = useOfficeStore((s) => s.subpoenasRemaining);
  const fslOrdersRemaining = useOfficeStore((s) => s.fslOrdersRemaining);
  const unlockedSubpoenas = useOfficeStore((s) => s.unlockedSubpoenas);
  const fslAddendumUnlocked = useOfficeStore((s) => s.fslAddendumUnlocked);
  const arjunPostSealed = useOfficeStore((s) => s.arjunPostSealed);
  const arjunPostDeleted = useOfficeStore((s) => s.arjunPostDeleted);
  const executeSubpoena = useOfficeStore((s) => s.executeSubpoena);
  const sealArjunPost = useOfficeStore((s) => s.sealArjunPost);
  const requestFslAddendum = useOfficeStore((s) => s.requestFslAddendum);
  const recordClue = useOfficeStore((s) => s.recordClue);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);

  const [tab, setTab] = useState<TerminalTab>('press');
  const [pressQuery, setPressQuery] = useState('');
  const [plateQuery, setPlateQuery] = useState(
    difficultyMode === 'inspector' ? 'MH-12-TR-4489' : ''
  );
  const [lookedUpPlate, setLookedUpPlate] = useState<string | null>(null);
  const [activeCctvId, setActiveCctvId] = useState<string>('cctv-pantry');
  const [subpoenaError, setSubpoenaError] = useState<string | null>(null);

  if (!terminalOpen) return null;

  const logClue = (key: keyof typeof TERMINAL_CLUES) => {
    const clue = TERMINAL_CLUES[key];
    if (!useOfficeStore.getState().discoveredClues[clue.id]) {
      monsoonAudio.playClueDiscovered();
    }
    recordClue(clue);
  };

  const filteredArticles = NEWSPAPER_ARCHIVE.filter((a) => {
    const q = pressQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      a.headline.toLowerCase().includes(q) ||
      a.date.toLowerCase().includes(q) ||
      a.body.toLowerCase().includes(q) ||
      a.tags.some((t) => t.includes(q))
    );
  });

  const handleVahanLookup = (plateToCheck?: string) => {
    const normalized = (plateToCheck ?? plateQuery).trim().toUpperCase();
    monsoonAudio.playPinClick();
    setPlateQuery(normalized);
    setLookedUpPlate(normalized);
    if (normalized === 'MH-12-TR-4489') {
      logClue('vahan');
    }
  };

  const matchedVehicle = lookedUpPlate
    ? VAHAN_DATABASE.find((v) => v.plate === lookedUpPlate)
    : null;

  const handleServeSubpoena = (target: 'suresh-upi' | 'khalapur-fastag' | 'nikhil-cash') => {
    setSubpoenaError(null);
    const ok = executeSubpoena(target);
    if (!ok) {
      setSubpoenaError('No Magistrate Subpoenas remaining in Case Budget.');
      return;
    }
    monsoonAudio.playClueDiscovered();
    if (target === 'khalapur-fastag') logClue('fastag');
    if (target === 'suresh-upi') logClue('sureshUpi');
  };

  const handleRequestFsl = () => {
    const ok = requestFslAddendum();
    if (!ok) return;
    monsoonAudio.setPhoneRing(true);
    monsoonAudio.playClueDiscovered();
    logClue('toxicology');
  };

  const handleSealSocial = () => {
    if (arjunPostDeleted && !arjunPostSealed) return;
    sealArjunPost();
    logClue('socialPrint');
  };

  const activeCctv = CCTV_FEEDS.find((c) => c.id === activeCctvId) || CCTV_FEEDS[2];

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex items-center justify-center bg-black/86 backdrop-blur-md p-2 sm:p-4 safe-inset">
      {/* Authentic Government Bureau Desktop Monitor Frame */}
      <div className="relative w-full max-w-[1140px] h-[96dvh] sm:h-[min(88dvh,760px)] rounded-xl bg-[#1a1d22] p-1.5 sm:p-3 border-2 border-[#343942] shadow-[0_32px_95px_rgba(0,0,0,0.96)] flex flex-col">
        <div className="relative flex-1 flex flex-col rounded-lg bg-[#10141b] border border-slate-700/60 overflow-hidden">
          {/* Official Maharashtra Police CID Intranet Header (Inline Back Button — Zero Overlap!) */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-[#161c26] border-b border-amber-500/35">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => {
                  monsoonAudio.playLampSwitch(false);
                  setTerminalOpen(false);
                }}
                aria-label="Step back to desk"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">Step Back</span>
              </button>
              <div className="w-7 h-7 rounded bg-amber-600/20 border border-amber-400/50 hidden sm:flex items-center justify-center font-serif-noir font-bold text-xs text-amber-300 shrink-0">
                CID
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold tracking-wide text-stone-100 truncate">
                  Maharashtra State CID · CCTNS v4.2
                </div>
                <div className="text-[9.5px] sm:text-[10px] font-mono-noir text-slate-400 truncate">
                  PUNE SCB · DOCKET FIR 0418/2026
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 font-mono-noir text-[10px] sm:text-[11px] uppercase shrink-0">
              <span className="text-amber-300">Subpoenas: {subpoenasRemaining}/3</span>
              <span className="text-sky-300">FSL: {fslOrdersRemaining}/2</span>
            </div>
          </div>

          {/* Grounded Single-Row Portal Tabs (Scrollable Zero-Scrollbar on Narrow/Landscape) */}
          <div className="shrink-0 flex flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar px-3 sm:px-5 py-1.5 sm:py-2 bg-[#131820] border-b border-slate-800 text-[11px] font-medium">
            {[
              { id: 'press' as const, label: 'Press Microfilm', icon: Newspaper },
              { id: 'vahan' as const, label: 'Vahan & FASTag', icon: Truck },
              { id: 'mca' as const, label: 'MCA & 7/12', icon: Building2 },
              { id: 'cctv' as const, label: 'Rail DVR & CCTV', icon: Camera },
              { id: 'social' as const, label: 'Social Mirror', icon: Printer },
              { id: 'subpoena' as const, label: 'Warrants & FSL', icon: Landmark },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    monsoonAudio.playPinClick();
                    setTab(item.id);
                    if (item.id === 'mca') {
                      logClue('mca');
                      logClue('land');
                    }
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#232c3b] text-amber-200 border border-amber-400/45 shadow-sm'
                      : 'text-slate-400 hover:text-stone-100 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Intranet Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#0e1218] text-stone-100">
            {/* ==================== 1. STATE PRESS MICROFILM ARCHIVE ==================== */}
            {tab === 'press' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-100">
                      Bombay &amp; Deccan Press Microfilm Repository (1995 – 2026)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Query digitized broadsheets (e.g., <span className="text-amber-300">2004</span>,{' '}
                      <span className="text-amber-300">Bhiwandi</span>,{' '}
                      <span className="text-amber-300">Gokhale</span>).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pressQuery}
                        onChange={(e) => setPressQuery(e.target.value)}
                        placeholder="Search archive..."
                        className="pl-8 pr-3 py-1.5 rounded bg-[#161c26] border border-slate-700 text-xs text-stone-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    {difficultyMode === 'inspector' && (
                      <button
                        onClick={() => setPressQuery('2004')}
                        className="px-3 py-1.5 rounded bg-amber-600/20 border border-amber-500/45 text-xs text-amber-200 hover:bg-amber-600/30 cursor-pointer"
                      >
                        Load 2004 Fire
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredArticles.map((art) => (
                    <div
                      key={art.id}
                      className={`rounded-lg overflow-hidden border ${
                        art.isKey2004
                          ? 'bg-[#eae3d2] text-[#1a1612] border-[#b5a88d] shadow-xl'
                          : 'bg-[#151a23] text-stone-200 border-slate-800'
                      } p-5`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-noir uppercase border-b border-current/20 pb-1.5 mb-2">
                        <span className="font-bold">{art.paper}</span>
                        <span>{art.date}</span>
                      </div>

                      <h4
                        className={`font-serif-noir text-lg sm:text-xl font-bold leading-snug ${
                          art.isKey2004 ? 'text-[#120e0a]' : 'text-white'
                        }`}
                      >
                        {art.headline}
                      </h4>

                      {art.isKey2004 ? (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-3 items-start">
                          <div className="md:col-span-5">
                            <EvidenceImage
                              wrapperClassName="w-full rounded-sm border border-[#7c7058]"
                              src="/evidence/polaroid_2004_fire.webp"
                              alt="Bhiwandi 2004 Blaze Archive Photograph"
                              className="w-full h-auto grayscale contrast-125"
                            />
                            <div className="text-[10px] font-mono-noir text-[#4a3e2d] mt-1">
                              ARCHIVE PHOTO: VAYUGEN BHIWANDI ANNEX II (18 NOV 2004)
                            </div>
                          </div>
                          <div className="md:col-span-7 space-y-3">
                            <p className="text-[13px] leading-relaxed font-serif text-[#241d15]">
                              {art.body}
                            </p>
                            <button
                              onClick={() => logClue('bhiwandiFire')}
                              className="px-3.5 py-2 rounded bg-[#1c232d] hover:bg-[#2a3342] text-amber-200 font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer"
                            >
                              Log Archival Clipping (Exhibit E-27)
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[13px] leading-relaxed text-slate-300 mt-2">{art.body}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== 2. VAHAN PLATE & NHAI FASTAG ==================== */}
            {tab === 'vahan' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-100">
                      Parivahan Vahan 4.0 RC &amp; NHAI FASTag Clearing Gateway
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Run registration plate from Monkey Hill Night Darkroom (<span className="text-amber-300">MH-12-TR-4489</span>).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={plateQuery}
                      placeholder="Enter Plate (e.g. MH-...)"
                      onChange={(e) => setPlateQuery(e.target.value)}
                      className="px-3 py-1.5 rounded bg-[#161c26] border border-slate-700 font-mono-noir text-xs text-amber-200 uppercase w-48 focus:outline-none focus:border-amber-400 placeholder:text-slate-500"
                    />
                    <button
                      onClick={() => handleVahanLookup()}
                      className="px-3.5 py-1.5 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 text-xs font-medium text-amber-100 cursor-pointer"
                    >
                      Search Vahan
                    </button>
                  </div>
                </div>

                {matchedVehicle ? (
                  <div className="rounded-lg bg-[#151a23] border border-slate-700 p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-mono-noir text-base font-bold text-amber-300">
                        {matchedVehicle.plate}
                      </span>
                      <span className="px-2.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono-noir">
                        {matchedVehicle.vehicle}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                      <div>
                        <div className="text-[10px] font-mono-noir uppercase text-slate-400">
                          Registered Owner
                        </div>
                        <div className="font-semibold text-white">{matchedVehicle.owner}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono-noir uppercase text-slate-400">
                          Chassis / Color
                        </div>
                        <div className="text-slate-200">
                          {matchedVehicle.chassis} · {matchedVehicle.color}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-[10px] font-mono-noir uppercase text-slate-400">
                          Registered Address
                        </div>
                        <div className="text-slate-200">{matchedVehicle.address}</div>
                      </div>
                    </div>

                    {matchedVehicle.isSuspectVehicle && (
                      <div className="pt-3 border-t border-slate-800">
                        {unlockedSubpoenas['khalapur-fastag'] ? (
                          <div className="rounded-md bg-amber-950/35 border border-amber-500/45 p-3.5 space-y-1">
                            <div className="font-mono-noir text-xs font-bold text-amber-300 uppercase">
                              NHAI KHALAPUR TOLL PLAZA · SUBPOENAED FASTAG EXTRACT (EXHIBIT E-19)
                            </div>
                            <div className="text-stone-100">
                              Lane 04 Westbound (Towards Mumbai): <strong>22:19:41 IST</strong> — Tag Verified
                            </div>
                            <div className="text-stone-300">
                              Places black SUV 21 minutes down the Mumbai–Pune Expressway immediately after the 21:58 Monkey Hill culvert drop.
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleServeSubpoena('khalapur-fastag')}
                            className="px-4 py-2 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 font-mono-noir text-xs text-amber-100 uppercase tracking-wider cursor-pointer"
                          >
                            Serve 1 Subpoena for Khalapur FASTag Log ({subpoenasRemaining} left)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 py-6">
                    {difficultyMode === 'inspector' ? (
                      <>
                        Enter <span className="text-amber-300 font-mono-noir">MH-12-TR-4489</span> or{' '}
                        <button
                          onClick={() => handleVahanLookup('MH-12-TR-4489')}
                          className="text-amber-300 underline cursor-pointer"
                        >
                          run MH-12-TR-4489
                        </button>
                        .
                      </>
                    ) : (
                      'Enter the exact vehicle registration plate recovered from the Monkey Hill Night Photo Darkroom.'
                    )}
                  </div>
                )}

                {subpoenaError && <div className="text-xs text-red-400">{subpoenaError}</div>}
              </div>
            )}

            {/* ==================== 3. MCA CORPORATE & 7/12 LAND ==================== */}
            {tab === 'mca' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h3 className="text-xs font-mono-noir font-bold uppercase tracking-wider text-amber-300">
                    MCA Corporate Registry (Form DIR-12 · Exhibit E-24)
                  </h3>
                  {MCA_DATABASE.map((c) => (
                    <div
                      key={c.cin}
                      className="rounded-lg bg-[#151a23] border border-slate-800 p-4 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white text-sm">{c.name}</span>
                        <span className="font-mono-noir text-[10px] text-amber-300">{c.roc}</span>
                      </div>
                      <div className="font-mono-noir text-[11px] text-slate-400">
                        CIN: {c.cin} · {c.status}
                      </div>
                      <div className="pt-1 space-y-1 text-slate-200 font-mono-noir text-[11px]">
                        {c.directors.map((d) => (
                          <div key={d} className={d.includes('DCP-ARD') ? 'text-rose-300 font-bold' : ''}>
                            {d}
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-slate-300 pt-1">{c.flag}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-mono-noir font-bold uppercase tracking-wider text-amber-300">
                    Maharashtra Bhulekh 7/12 Land Extract (Exhibit E-26)
                  </h3>
                  {LAND_EXTRACTS.map((l) => (
                    <div
                      key={l.surveyNo}
                      className="rounded-lg bg-[#eae4d6] text-[#1a1612] border border-[#b5a88d] p-4 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between border-b border-stone-400 pb-1.5">
                        <span className="font-mono-noir font-bold text-sm">{l.surveyNo}</span>
                        <span className="font-mono-noir text-[11px] text-stone-700">{l.taluka}</span>
                      </div>
                      <div>
                        <span className="font-bold">KHATEDAR / HOLDER: </span>
                        <span>{l.registeredHolder}</span>
                      </div>
                      <div className="text-stone-800">{l.encumbrance}</div>
                      <p className="text-[11px] font-medium text-red-900 pt-1">{l.linkNote}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== 4. REAL RAILWAY DVR & SURVEILLANCE CCTV ==================== */}
            {tab === 'cctv' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {CCTV_FEEDS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        monsoonAudio.playPinClick();
                        setActiveCctvId(c.id);
                        if (c.id === 'cctv-pantry') logClue('pantryAlibi');
                        if (c.id === 'cctv-ghat') logClue('ghatLog');
                        if (c.id === 'cctv-csmt') logClue('csmtCctv');
                      }}
                      className={`px-3.5 py-1.5 rounded-md border text-xs transition cursor-pointer ${
                        activeCctv.id === c.id
                          ? 'bg-[#232c3b] border-amber-400/60 text-amber-100 font-semibold'
                          : 'bg-[#151a23] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {c.title}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  {/* Authentic Grainy Surveillance DVR Frame */}
                  <div className="md:col-span-7 relative rounded-lg bg-black border border-slate-700 overflow-hidden shadow-2xl">
                    {activeCctv.sceneType === 'pantry' && (
                      <EvidenceImage
                        priority
                        wrapperClassName="w-full h-64 sm:h-72"
                        src="/evidence/cctv_e23_pantry.webp"
                        alt="11301-S Pantry Car CCTV 21:42"
                        className="w-full h-full object-cover contrast-115 brightness-95"
                      />
                    )}
                    {activeCctv.sceneType === 'csmt' && (
                      <EvidenceImage
                        priority
                        wrapperClassName="w-full h-64 sm:h-72"
                        src="/evidence/cctv_e21_csmt.webp"
                        alt="Mumbai CSMT Platform 14 CCTV 18:55"
                        className="w-full h-full object-cover contrast-115 brightness-95"
                      />
                    )}
                    {activeCctv.sceneType === 'ghat' && (
                      <div className="h-64 sm:h-72 bg-[#11151d] p-5 font-mono-noir text-xs flex flex-col justify-between">
                        <div className="flex justify-between border-b border-slate-700 pb-2 text-amber-300">
                          <span>CENTRAL RLY · LONAVALA-KARJAT BLOCK SECTION LOG</span>
                          <span>14 JUL 2026</span>
                        </div>
                        <div className="space-y-2 text-[11px] text-slate-200">
                          <div className="flex justify-between">
                            <span>20:54 – 21:04 · KARJAT (KJT)</span>
                            <span className="text-sky-300">WAG-9 BANKERS COUPLED</span>
                          </div>
                          <div className="flex justify-between">
                            <span>21:19:04 · TUNNEL #9 PORTAL</span>
                            <span className="text-slate-400">CELLULAR COVERAGE ZERO</span>
                          </div>
                          <div className="flex justify-between bg-amber-950/45 px-2 py-1 rounded border border-amber-500/40">
                            <span>21:34:12 – 22:02:18 · MONKEY HILL (MHLC)</span>
                            <span className="text-amber-300 font-bold">28m UNSCHEDULED HALT</span>
                          </div>
                          <div className="flex justify-between">
                            <span>22:18:00 · KHANDALA SUMMIT</span>
                            <span className="text-emerald-300">UP-LINE CLEAR</span>
                          </div>
                          <div className="flex justify-between">
                            <span>22:26:00 · LONAVALA PF-1</span>
                            <span className="text-red-300">GRP SEAL COACH H1</span>
                          </div>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          SECTION CONTROLLER SIGNATURE: M. R. SAWANT · TRACTION DIV
                        </div>
                      </div>
                    )}

                    {/* Subtle Real Security DVR Overlay for Video Feeds */}
                    {activeCctv.sceneType !== 'ghat' && (
                      <>
                        <div className="pointer-events-none absolute top-2.5 left-3 px-2 py-0.5 bg-black/70 font-mono-noir text-[11px] text-stone-100 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <span>{activeCctv.camCode}</span>
                        </div>
                        <div className="pointer-events-none absolute top-2.5 right-3 px-2 py-0.5 bg-black/70 font-mono-noir text-[11px] text-amber-200">
                          14-07-2026 {activeCctv.timestamp}
                        </div>
                      </>
                    )}
                  </div>

                  {/* DVR Metadata & Evidence Logging */}
                  <div className="md:col-span-5 rounded-lg bg-[#151a23] border border-slate-800 p-4 space-y-3 text-xs">
                    <div className="font-semibold text-amber-300 text-sm">{activeCctv.title}</div>
                    <div>
                      <span className="text-slate-400">Location: </span>
                      <span className="text-stone-100">{activeCctv.location}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Timestamp: </span>
                      <span className="font-mono-noir text-amber-200">{activeCctv.timestamp}</span>
                    </div>
                    <p className="text-[13px] text-slate-200 leading-relaxed">{activeCctv.summary}</p>
                    {activeCctv.id === 'cctv-pantry' && (
                      <button
                        onClick={() => logClue('pantryAlibi')}
                        className="w-full py-2 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 font-mono-noir text-xs text-amber-100 uppercase tracking-wider cursor-pointer"
                      >
                        Log Suresh 21:42 Pantry Alibi (E-23)
                      </button>
                    )}
                    {activeCctv.id === 'cctv-csmt' && (
                      <button
                        onClick={() => logClue('csmtCctv')}
                        className="w-full py-2 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 font-mono-noir text-xs text-amber-100 uppercase tracking-wider cursor-pointer"
                      >
                        Log CSMT Platform 14 Feed (E-21)
                      </button>
                    )}
                    {activeCctv.id === 'cctv-ghat' && (
                      <button
                        onClick={() => logClue('ghatLog')}
                        className="w-full py-2 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 font-mono-noir text-xs text-amber-100 uppercase tracking-wider cursor-pointer"
                      >
                        Log Monkey Hill Halt Log (E-22)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== 5. SOCIAL MIRROR & THERMAL SEAL PRINTER ==================== */}
            {tab === 'social' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-7 rounded-lg bg-[#151a23] border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <div className="text-sm font-semibold text-white">
                        @arjun_dispatch · Arjun Malhotra
                      </div>
                      <div className="text-xs text-slate-400">
                        Deccan Dispatch Crime Desk · Cached Mirror
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono-noir px-2 py-0.5 rounded uppercase ${
                        arjunPostDeleted
                          ? 'bg-red-950 text-red-300 border border-red-500/40'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {arjunPostDeleted ? 'REMOVED' : 'LIVE POST'}
                    </span>
                  </div>

                  {arjunPostDeleted && !arjunPostSealed ? (
                    <div className="py-8 text-center space-y-2">
                      <FileWarning className="w-8 h-8 text-red-400 mx-auto" />
                      <div className="text-sm font-bold text-red-300">[POST DELETED BY AUTHOR]</div>
                      <p className="text-xs text-slate-300 max-w-md mx-auto">
                        Following the VayuGen subpoena leak on Bureau TV, Arjun Malhotra scrubbed his live thread before a thermal evidence copy was sealed.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-sm text-stone-100 leading-relaxed">
                      <p>
                        <strong>[14 Jul · 22:48]</strong> Just stepped off Coach H1 at Lonavala. GRP claims VayuGen’s compliance boss died in a locked coupé after 22:00—yet an anonymous tipster{' '}
                        <span className="font-mono-noir text-amber-300">@Monsoon_04</span> texted me at 21:05 saying <em>"Bhiwandi 2004 catches the 11301-S tonight."</em>
                      </p>
                      <p className="text-xs font-mono-noir text-slate-400">
                        Attached: Karjat_PF2_Candid.jpg · Reflection visible inside Coupé F glass.
                      </p>
                    </div>
                  )}

                  {!arjunPostDeleted && (
                    <button
                      onClick={handleSealSocial}
                      className="flex items-center gap-2 px-4 py-2 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 font-mono-noir text-xs text-amber-100 uppercase tracking-wider cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>
                        {arjunPostSealed ? 'Snapshot Sealed (E-20)' : 'Print & Seal Thermal Snapshot'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="md:col-span-5">
                  {arjunPostSealed ? (
                    <div className="rounded bg-[#f4efe3] text-[#1c1814] p-4 shadow-xl border-t-4 border-red-700 font-mono-noir text-[11px] space-y-2">
                      <div className="flex items-center justify-between font-bold text-red-800 border-b border-stone-400 pb-1.5">
                        <span>CID THERMAL SEAL · E-20</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      </div>
                      <div>SOURCE: @arjun_dispatch (PRESERVED)</div>
                      <div>HASH: 88F1-BHOR-2004-SEALED</div>
                      <p className="text-xs leading-snug pt-1 font-bold">
                        Tipster "@Monsoon_04" sent 21:05 warning referencing "Bhiwandi 2004" prior to murder.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-400">
                      Evidence Thermal Printer Ready. Seal time-sensitive online threads before issuing subpoenas that alert press or corporate counsel.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== 6. JUDICIAL WARRANTS & FSL REQUISITION DESK ==================== */}
            {tab === 'subpoena' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg bg-[#151a23] border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono-noir font-bold uppercase tracking-wider text-amber-300">
                      Magistrate Subpoenas ({subpoenasRemaining} Remaining)
                    </h3>
                    <ShieldCheck className="w-4 h-4 text-amber-300" />
                  </div>
                  <p className="text-xs text-slate-300">
                    High-profile bank &amp; toll warrants leak rapidly to corporate legal desks.
                  </p>

                  <div className="rounded bg-[#11151d] border border-slate-700 p-3 space-y-2 text-xs">
                    <div className="font-semibold text-white">Target: Suresh Pawar UPI Ledger (E-18)</div>
                    {unlockedSubpoenas['suresh-upi'] ? (
                      <div className="text-amber-200">
                        REVEALED: 3 transfers × ₹75,000 (₹2.25L total) from Kokan Marine Consultancy LLP!
                      </div>
                    ) : (
                      <button
                        onClick={() => handleServeSubpoena('suresh-upi')}
                        className="px-3 py-1.5 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 text-amber-100 font-mono-noir uppercase cursor-pointer"
                      >
                        Issue Bank Subpoena (1 Warrant)
                      </button>
                    )}
                  </div>

                  <div className="rounded bg-[#11151d] border border-slate-700 p-3 space-y-2 text-xs">
                    <div className="font-semibold text-white">Target: NHAI Khalapur FASTag (E-19)</div>
                    {unlockedSubpoenas['khalapur-fastag'] ? (
                      <div className="text-amber-200">
                        REVEALED: MH-12-TR-4489 cleared Lane 04 westbound at 22:19:41 IST!
                      </div>
                    ) : (
                      <button
                        onClick={() => handleServeSubpoena('khalapur-fastag')}
                        className="px-3 py-1.5 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 text-amber-100 font-mono-noir uppercase cursor-pointer"
                      >
                        Issue NHAI Subpoena (1 Warrant)
                      </button>
                    )}
                  </div>

                  <div className="rounded bg-[#11151d] border border-slate-700 p-3 space-y-2 text-xs">
                    <div className="font-semibold text-white">Target: Nikhil Deshpande Cash Audit (Cabin B)</div>
                    {unlockedSubpoenas['nikhil-cash'] ? (
                      <div className="text-slate-300">
                        CLEARED: ₹4L cash matches verified HDFC Pune property sale deed for flat down payment.
                      </div>
                    ) : (
                      <button
                        onClick={() => handleServeSubpoena('nikhil-cash')}
                        className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-mono-noir uppercase cursor-pointer"
                      >
                        Audit Passenger Cash (1 Warrant)
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-[#151a23] border border-slate-800 p-4 space-y-3">
                  <h3 className="text-xs font-mono-noir font-bold uppercase tracking-wider text-amber-300">
                    Sassoon FSL Rush Requisitions ({fslOrdersRemaining} Remaining)
                  </h3>
                  <div className="rounded bg-[#11151d] border border-slate-700 p-3.5 space-y-2.5 text-xs">
                    <div className="font-semibold text-white">
                      Rush Order #1: Blood, Chai &amp; Carafe GC-MS Toxicology (E-28)
                    </div>
                    {fslAddendumUnlocked ? (
                      <div className="rounded bg-emerald-950/50 border border-emerald-500/45 p-3 space-y-1.5 text-stone-100">
                        <div className="font-mono-noir font-bold text-amber-300">
                          FSL ADDENDUM COMPLETE · SIGNED DR. NAIR
                        </div>
                        <p className="leading-relaxed">
                          1. Stomach &amp; blood assay positive for synthetic cardiotoxin <strong>Vex-Metabolite 9</strong> with <strong>Fluorescein-Tag 4B</strong>.<br />
                          2. Both <strong>masala chai cups tested 100% NEGATIVE</strong>—vehicle of delivery was the Coupé F stainless water carafe at ~21:18.
                        </p>
                      </div>
                    ) : (
                      <>
                        <p className="text-slate-300 leading-relaxed">
                          Authorize urgent GC-MS verification to test whether poison was administered via the masala chai thermos or the Coupé F chilled water carafe.
                        </p>
                        <button
                          onClick={handleRequestFsl}
                          className="px-4 py-2 rounded bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/50 text-amber-100 font-mono-noir uppercase tracking-wider cursor-pointer"
                        >
                          Dispatch FSL Rush Order (1 Credit)
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
