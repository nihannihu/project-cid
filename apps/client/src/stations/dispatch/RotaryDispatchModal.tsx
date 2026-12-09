import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, PhoneCall, PhoneOutgoing, ShieldAlert, Volume2 } from 'lucide-react';
import { useOfficeStore, type DiscoveredClue } from '../../store/officeStore';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { voiceDrama } from '../../engine/audio/voiceDramaEngine';

const INFORMANT_CLUES: Record<'railway-union' | 'pharma-reporter', DiscoveredClue> = {
  'railway-union': {
    id: 'clue-inf-tkey',
    exhibitId: 'INF-01',
    title: 'Lonavala Shed Confirm: Devendra Kept Brass T-Key #04',
    detail:
      'K. Sawant (CR Mechanical Union) confirms retired engineer Devendra Kulkarni never surrendered emergency square T-Key #04 in 2018.',
  },
  'pharma-reporter': {
    id: 'clue-inf-kavita',
    exhibitId: 'INF-02',
    title: 'Wakad Security Leak: Kavita Retained Cold-Storage Codes',
    detail:
      'Crime reporter S. Deshpande confirms Dr. Kavita Gokhale retained legacy cold-storage access after her 2019 suspension over Batch VG-04-BWD.',
  },
};

export function RotaryDispatchModal() {
  const dispatchOpen = useOfficeStore((s) => s.dispatchOpen);
  const setDispatchOpen = useOfficeStore((s) => s.setDispatchOpen);
  const phoneRinging = useOfficeStore((s) => s.phoneRinging);
  const setPhoneRinging = useOfficeStore((s) => s.setPhoneRinging);
  const fslAddendumUnlocked = useOfficeStore((s) => s.fslAddendumUnlocked);
  const informantCallsRemaining = useOfficeStore((s) => s.informantCallsRemaining);
  const completedInformantCalls = useOfficeStore((s) => s.completedInformantCalls);
  const callInformant = useOfficeStore((s) => s.callInformant);
  const recordClue = useOfficeStore((s) => s.recordClue);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const [speakingLine, setSpeakingLine] = useState<string | null>(null);

  useEffect(() => {
    if (!dispatchOpen) {
      voiceDrama.stop();
      setSpeakingLine(null);
    }
    return () => {
      voiceDrama.stop();
    };
  }, [dispatchOpen]);

  if (!dispatchOpen) return null;

  const toggleListen = (tag: string, text: string, profile: 'nair' | 'dispatch' | 'informant') => {
    if (speakingLine === tag) {
      voiceDrama.stop();
      setSpeakingLine(null);
      return;
    }
    setSpeakingLine(tag);
    voiceDrama.speak(text, profile, () => {
      setSpeakingLine((curr) => (curr === tag ? null : curr));
    });
  };

  const totalDiscovered = Object.keys(discoveredClues).length;
  const actLabel =
    totalDiscovered >= 15
      ? 'ACT IV · THE GHOST OF BHIWANDI (READY FOR CHARGE SHEET)'
      : totalDiscovered >= 10
      ? 'ACT III · THE IMPOSSIBLE TIMELINE'
      : totalDiscovered >= 5
      ? 'ACT II · THE CORPORATE HIT TRAP'
      : 'ACT I · THE LOCKED ROOM & OBVIOUS SUSPECT';

  const handleDial = (id: 'railway-union' | 'pharma-reporter') => {
    const ok = callInformant(id);
    if (!ok) return;
    monsoonAudio.playClueDiscovered();
    recordClue(INFORMANT_CLUES[id]);
  };

  const handleSilenceLabDispatch = () => {
    setPhoneRinging(false);
    monsoonAudio.setPhoneRing(false);
    monsoonAudio.playPinClick();
  };

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex items-center justify-center bg-black/84 backdrop-blur-md p-2 sm:p-4 safe-inset">
      {/* Bakelite Landline Dispatch Console (Inline Hang Up Header — Zero Overlap) */}
      <div className="w-full max-w-[740px] max-h-[95dvh] overflow-y-auto rounded-2xl bg-[#14110e] border border-amber-700/45 shadow-[0_30px_90px_rgba(0,0,0,0.95)] p-4 sm:p-7 space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/30 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                voiceDrama.stop();
                monsoonAudio.playPaperPickup();
                setDispatchOpen(false);
              }}
              aria-label="Step back to desk"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Step Back</span>
            </button>
            <div className="min-w-0">
              <div className="font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.2em] uppercase text-amber-400 truncate">
                PUNE SCB · PROTECTED LANDLINE EXT 404
              </div>
              <h2 className="font-serif-noir text-lg sm:text-2xl text-[#f5ecdc] truncate">
                Bureau Rotary Dispatch &amp; Informants
              </h2>
            </div>
          </div>
          <div className="font-mono-noir text-[11px] px-2.5 py-1 rounded bg-black/50 border border-amber-500/40 text-amber-300 shrink-0">
            Calls Left: {informantCallsRemaining}/2
          </div>
        </div>

        {/* Active Incoming Dispatch (Sassoon FSL Dr. Nair / DCP) */}
        {(fslAddendumUnlocked || phoneRinging) && (
          <div className="rounded-xl bg-amber-950/35 border border-amber-400/55 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-300 font-mono-noir text-xs font-bold uppercase">
                <PhoneCall className="w-4 h-4 animate-pulse" />
                <span>
                  {fslAddendumUnlocked
                    ? 'Incoming Call · Dr. Meenakshi Nair (Sassoon FSL Pune)'
                    : 'Direct HQ Line · Pune Control'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {voiceDrama.isSupported() && (
                  <button
                    onClick={() =>
                      toggleListen(
                        'fsl-line',
                        fslAddendumUnlocked
                          ? 'Inspector, look at the masala chai cups again—they are 100% clean. The Vex-Metabolite 9 and Fluorescein tracer were only inside his stainless water carafe. Whoever swapped that bottle killed him inside Coupé F.'
                          : 'Station Control standby. Authorize an FSL Rush Order inside CCTNS Terminal or spend one Field Informant call below to trace railway equipment and lab clearances.',
                        fslAddendumUnlocked ? 'nair' : 'dispatch'
                      )
                    }
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-black/50 border border-stone-700 hover:border-amber-400 text-[10px] font-mono-noir uppercase text-amber-200 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{speakingLine === 'fsl-line' ? 'Stop' : 'Listen'}</span>
                  </button>
                )}
                {phoneRinging && (
                  <button
                    onClick={handleSilenceLabDispatch}
                    className="px-2.5 py-1 rounded bg-amber-500/25 border border-amber-400 text-[10px] font-mono-noir uppercase text-amber-100 cursor-pointer"
                  >
                    Acknowledge Call
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-[#f0e7d6] leading-relaxed">
              {fslAddendumUnlocked
                ? '“Inspector, look at the masala chai cups again—they are 100% clean. The Vex-Metabolite 9 and Fluorescein tracer were ONLY inside his stainless water carafe. Whoever swapped that bottle killed him inside Coupé F.”'
                : '“Station Control standby. Authorize an FSL Rush Order inside CCTNS Terminal or spend one Field Informant call below to trace railway equipment and lab clearances.”'}
            </p>
          </div>
        )}

        {/* 2 Scarce Field Informant Lines */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Informant 1 */}
          <div className="rounded-xl bg-[#1b1611] border border-stone-700/70 p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="font-mono-noir text-[10px] tracking-widest uppercase text-amber-400">
                Line 01 · Lonavala Loco Shed
              </div>
              <div className="font-serif-noir text-lg text-[#f3ead8]">
                K. Sawant (CR Railway Union)
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                Check Central Railway emergency T-Key serial issuance and retired engineers boarding at Karjat.
              </p>
            </div>

            {completedInformantCalls['railway-union'] ? (
              <div className="rounded-lg bg-emerald-950/45 border border-emerald-500/40 p-3 text-xs text-stone-100 space-y-1.5">
                <div className="flex items-center justify-between gap-1.5 font-mono-noir text-[10px] text-emerald-300 uppercase font-bold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified · Logged to Corkboard</span>
                  </span>
                  {voiceDrama.isSupported() && (
                    <button
                      onClick={() =>
                        toggleListen(
                          'inf-01',
                          'Old Devendra Kulkarni refused to hand back his brass T-Key #04 when he retired in 2018. Any trainman with #04 can unlock a bolted 1AC sliding door silently from the corridor.',
                          'informant'
                        )
                      }
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 border border-emerald-500/40 text-amber-200 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{speakingLine === 'inf-01' ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
                <p>
                  “Old Devendra Kulkarni refused to hand back his brass T-Key #04 when he retired in ’18. Any trainman with #04 can unlock a bolted 1AC sliding door silently from the corridor.”
                </p>
              </div>
            ) : (
              <button
                onClick={() => handleDial('railway-union')}
                disabled={informantCallsRemaining <= 0}
                className="flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-600/25 hover:bg-amber-600/35 disabled:opacity-40 border border-amber-400/60 font-mono-noir text-xs uppercase text-amber-100 cursor-pointer"
              >
                <PhoneOutgoing className="w-3.5 h-3.5" />
                <span>Dial Union Contact (1 Call)</span>
              </button>
            )}
          </div>

          {/* Informant 2 */}
          <div className="rounded-xl bg-[#1b1611] border border-stone-700/70 p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="font-mono-noir text-[10px] tracking-widest uppercase text-amber-400">
                Line 02 · Deccan Pharma Beat
              </div>
              <div className="font-serif-noir text-lg text-[#f3ead8]">
                S. Deshpande (Senior Reporter)
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                Ask off-the-record about Dr. Kavita Gokhale’s 2019 Wakad cold-storage dismissal and reagent access.
              </p>
            </div>

            {completedInformantCalls['pharma-reporter'] ? (
              <div className="rounded-lg bg-emerald-950/45 border border-emerald-500/40 p-3 text-xs text-stone-100 space-y-1.5">
                <div className="flex items-center justify-between gap-1.5 font-mono-noir text-[10px] text-emerald-300 uppercase font-bold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified · Logged to Corkboard</span>
                  </span>
                  {voiceDrama.isSupported() && (
                    <button
                      onClick={() =>
                        toggleListen(
                          'inf-02',
                          'Kavita was sacked in 2019 after copying legacy Batch VG-04-BWD logs—Siddharth was her baby brother. Her old mentor in Wakad never rotated the cold-room reagent door PIN.',
                          'informant'
                        )
                      }
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 border border-emerald-500/40 text-amber-200 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{speakingLine === 'inf-02' ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
                <p>
                  “Kavita was sacked in 2019 after copying legacy Batch VG-04-BWD logs—Siddharth was her baby brother. Her old mentor in Wakad never rotated the cold-room reagent door PIN.”
                </p>
              </div>
            ) : (
              <button
                onClick={() => handleDial('pharma-reporter')}
                disabled={informantCallsRemaining <= 0}
                className="flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-600/25 hover:bg-amber-600/35 disabled:opacity-40 border border-amber-400/60 font-mono-noir text-xs uppercase text-amber-100 cursor-pointer"
              >
                <PhoneOutgoing className="w-3.5 h-3.5" />
                <span>Dial Beat Reporter (1 Call)</span>
              </button>
            )}
          </div>
        </div>

        {/* Quiet Case Progression Act Bar */}
        <div className="rounded-lg bg-black/45 border border-stone-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-noir">
          <div className="flex items-center gap-2 text-amber-300">
            <ShieldAlert className="w-4 h-4" />
            <span>{actLabel}</span>
          </div>
          <span className="text-stone-400">{totalDiscovered} Evidence Clues Logged</span>
        </div>
      </div>
    </div>
  );
}
