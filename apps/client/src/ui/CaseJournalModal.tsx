import { useState } from 'react';
import { ArrowLeft, BookMarked, CheckCircle2, Clock, HelpCircle, Lock } from 'lucide-react';
import { useOfficeStore } from '../store/officeStore';
import { monsoonAudio } from '../engine/audio/monsoonAudio';
import { CASE_MYSTERIES, TIMELINE_SLOTS } from './journalData';

export function CaseJournalModal() {
  const journalOpen = useOfficeStore((s) => s.journalOpen);
  const setJournalOpen = useOfficeStore((s) => s.setJournalOpen);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);

  const [tab, setTab] = useState<'mysteries' | 'timeline'>('mysteries');

  if (!journalOpen) return null;

  const solvedCount = CASE_MYSTERIES.filter((m) =>
    m.solvedByAnyClues.some((id) => Boolean(discoveredClues[id]))
  ).length;
  const reconstructedCount = TIMELINE_SLOTS.filter((t) =>
    t.unlockedByAnyClues.some((id) => Boolean(discoveredClues[id]))
  ).length;

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex items-center justify-center bg-[#060504]/90 backdrop-blur-md p-2 sm:p-4 safe-inset">
      {/* Aged Leather-Bound Case Journal (Inline Header Back Button — Zero Overlap) */}
      <div className="w-full max-w-[1040px] h-[96dvh] sm:h-[min(88dvh,760px)] rounded-xl bg-[#18130e] border-2 border-[#4d3924] shadow-[0_32px_100px_rgba(0,0,0,0.96)] flex flex-col overflow-hidden">
        <div className="shrink-0 px-3 sm:px-6 py-2.5 sm:py-4 bg-[#120e0a] border-b border-amber-800/35 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                monsoonAudio.playPaperPickup();
                setJournalOpen(false);
              }}
              aria-label="Step back to desk"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Step Back</span>
            </button>
            <BookMarked className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <div className="font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.2em] uppercase text-amber-400 truncate">
                DETECTIVE FIELD NOTEBOOK · FIR 0418/2026
              </div>
              <h2 className="font-serif-noir text-base sm:text-2xl text-[#f5ecdc] truncate">
                Case Mysteries &amp; Crime-Night Reconstruction
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 font-mono-noir text-[10px] sm:text-[11px] shrink-0">
            <button
              onClick={() => {
                monsoonAudio.playPaperFlip();
                setTab('mysteries');
              }}
              className={`px-3.5 py-1.5 rounded border uppercase tracking-wider cursor-pointer transition ${
                tab === 'mysteries'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-100 font-bold'
                  : 'bg-black/40 border-stone-800 text-stone-400 hover:text-stone-200'
              }`}
            >
              6 Case Mysteries ({solvedCount}/6)
            </button>
            <button
              onClick={() => {
                monsoonAudio.playPaperFlip();
                setTab('timeline');
              }}
              className={`px-3.5 py-1.5 rounded border uppercase tracking-wider cursor-pointer transition ${
                tab === 'timeline'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-100 font-bold'
                  : 'bg-black/40 border-stone-800 text-stone-400 hover:text-stone-200'
              }`}
            >
              Timeline ({reconstructedCount}/7)
            </button>
          </div>
        </div>

        {/* Cream Archival Pages */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#ebe3d0] text-[#1c1610]">
          {tab === 'mysteries' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#3a2d1e] pb-2">
                <span className="font-mono-noir text-xs font-bold uppercase tracking-wider text-[#7c231c]">
                  Active Investigation Questions — Solved Dynamically as Evidence Logs
                </span>
                <span className="font-mono-noir text-[11px] font-bold text-[#4e3e2d]">
                  {solvedCount} / {CASE_MYSTERIES.length} Mysteries Cracked
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CASE_MYSTERIES.map((m) => {
                  const isSolved = m.solvedByAnyClues.some((id) => Boolean(discoveredClues[id]));
                  return (
                    <div
                      key={m.id}
                      className={`p-4 border transition space-y-2 ${
                        isSolved
                          ? 'bg-[#e1d7c0] border-[#7c231c]/45 shadow-sm'
                          : 'bg-[#e6dec9] border-[#bfb090]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-noir text-[10px] font-bold uppercase">
                        <span className="text-[#7c231c]">Mystery #{m.number}</span>
                        {isSolved ? (
                          <span className="flex items-center gap-1 text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Cracked</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[#685742]">
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>Open Lead</span>
                          </span>
                        )}
                      </div>

                      <h3
                        className={`font-serif text-[16px] font-bold leading-snug ${
                          isSolved ? 'line-through decoration-[#8f1d18] decoration-2 text-[#47382b]' : 'text-[#140f0b]'
                        }`}
                      >
                        {m.question}
                      </h3>

                      {isSolved ? (
                        <p className="text-xs leading-relaxed font-medium text-[#211912] bg-[#d8cbb0] p-2.5 border-l-4 border-emerald-800">
                          {m.resolutionSummary}
                        </p>
                      ) : difficultyMode === 'inspector' ? (
                        <p className="font-mono-noir text-[11px] text-[#5e4832] bg-[#ddd2b7] p-2 border-l-2 border-amber-700">
                          Inspector Lead: {m.inspectorHint}
                        </p>
                      ) : (
                        <p className="font-mono-noir text-[10.5px] text-[#6d5c49] italic">
                          [Hardcore Protocol — Cross-examine exhibits &amp; suspects to verify answer]
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#3a2d1e] pb-2">
                <span className="font-mono-noir text-xs font-bold uppercase tracking-wider text-[#7c231c]">
                  14 July 2026 · 11301-S Monsoon Express Chronology (7-Minute Gap Thesis)
                </span>
                <span className="font-mono-noir text-[11px] font-bold text-[#4e3e2d]">
                  {reconstructedCount} / {TIMELINE_SLOTS.length} Beats Verified
                </span>
              </div>

              <div className="space-y-3 relative before:absolute before:left-4 before:top-3 before:bottom-3 before:w-[2px] before:bg-[#b5a382]">
                {TIMELINE_SLOTS.map((slot) => {
                  const unlocked = slot.unlockedByAnyClues.some((id) => Boolean(discoveredClues[id]));
                  const isCrimeGap = slot.phase === 'CRIME #1 (MURDER)' || slot.phase === 'THE 7-MIN GAP';
                  return (
                    <div key={slot.id} className="pl-10 relative">
                      <span
                        className={`absolute left-2 top-4 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          unlocked
                            ? isCrimeGap
                              ? 'bg-[#7c231c] border-[#3d0e0a]'
                              : 'bg-emerald-800 border-[#0b2e1f]'
                            : 'bg-[#d4c7ac] border-[#8c7a5b]'
                        }`}
                      />
                      <div
                        className={`p-3.5 border ${
                          unlocked
                            ? 'bg-[#e1d7c0] border-[#8c7857]'
                            : 'bg-[#e7dfc9]/75 border-dashed border-[#bfa983]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono-noir text-[11px]">
                          <div className="flex items-center gap-2 font-bold">
                            <Clock className="w-3.5 h-3.5 text-[#7c231c]" />
                            <span>{slot.time}</span>
                            <span className="text-[#5e4d38]">· {slot.location}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[9.5px] font-bold uppercase ${
                              unlocked
                                ? isCrimeGap
                                  ? 'bg-[#7c231c] text-amber-100'
                                  : 'bg-[#2a2219] text-amber-200'
                                : 'bg-[#d4c8ae] text-[#5e4f3c]'
                            }`}
                          >
                            {slot.phase}
                          </span>
                        </div>

                        {unlocked ? (
                          <div className="mt-2 space-y-1">
                            <div className="font-mono-noir text-[11px] font-bold text-[#2b2016]">
                              {slot.actor}{' '}
                              <span className="text-[#7c231c] font-semibold">[{slot.citation}]</span>
                            </div>
                            <p className="font-serif text-[14px] leading-snug text-[#1c150f]">
                              {slot.summary}
                            </p>
                          </div>
                        ) : (
                          <div className="mt-2 flex items-center gap-1.5 font-mono-noir text-[11px] text-[#6d5c48]">
                            <Lock className="w-3.5 h-3.5" />
                            <span>[UNVERIFIED — INVESTIGATE CLUES AROUND {slot.time}]</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
