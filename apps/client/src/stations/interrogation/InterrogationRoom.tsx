import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSearch,
  MessageSquareWarning,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useOfficeStore, type ExhibitId } from '../../store/officeStore';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { voiceDrama, type VoiceProfileId } from '../../engine/audio/voiceDramaEngine';
import { ALL_CITABLE_EXHIBITS } from '../prosecution/chargeSheetData';
import { INTERROGATION_SUSPECTS } from './interrogationData';
import { EvidenceImage } from '../../ui/EvidenceImage';

interface TranscriptEntry {
  id: string;
  speaker: 'INSPECTOR' | 'SUSPECT' | 'SYSTEM';
  text: string;
  tone?: 'normal' | 'crack' | 'error';
  voiceProfile?: VoiceProfileId;
}

export function InterrogationRoom() {
  const interrogationOpen = useOfficeStore((s) => s.interrogationOpen);
  const setInterrogationOpen = useOfficeStore((s) => s.setInterrogationOpen);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const credibilityScore = useOfficeStore((s) => s.credibilityScore);
  const penalizeCredibility = useOfficeStore((s) => s.penalizeCredibility);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const recordClue = useOfficeStore((s) => s.recordClue);
  const suspectComposure = useOfficeStore((s) => s.suspectComposure);
  const crackedSuspects = useOfficeStore((s) => s.crackedSuspects);
  const damageSuspectComposure = useOfficeStore((s) => s.damageSuspectComposure);
  const voiceEnabled = useOfficeStore((s) => s.voiceEnabled);
  const toggleVoiceEnabled = useOfficeStore((s) => s.toggleVoiceEnabled);
  const audioMuted = useOfficeStore((s) => s.audioMuted);

  const [selectedId, setSelectedId] = useState<'rohan' | 'suresh' | 'devendra' | 'kavita' | 'nikhil'>('suresh');
  const [confrontMode, setConfrontMode] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<Record<string, TranscriptEntry[]>>({});

  useEffect(() => {
    if (!interrogationOpen) {
      voiceDrama.stop();
      setSpeakingId(null);
      setConfrontMode(false);
    }
    return () => {
      voiceDrama.stop();
    };
  }, [interrogationOpen]);

  const discoveredExhibitIds = useMemo(
    () => new Set(Object.values(discoveredClues).map((c) => c.exhibitId)),
    [discoveredClues]
  );

  const availableExhibits = useMemo(() => {
    if (difficultyMode === 'hardcore') {
      return ALL_CITABLE_EXHIBITS.filter((e) => discoveredExhibitIds.has(e.id));
    }
    return [...ALL_CITABLE_EXHIBITS].sort((a, b) => {
      const aDisc = discoveredExhibitIds.has(a.id) ? 0 : 1;
      const bDisc = discoveredExhibitIds.has(b.id) ? 0 : 1;
      return aDisc - bDisc;
    });
  }, [difficultyMode, discoveredExhibitIds]);

  if (!interrogationOpen) return null;

  const suspect = INTERROGATION_SUSPECTS.find((s) => s.id === selectedId) ?? INTERROGATION_SUSPECTS[0];
  const statement = suspect.statements[0];
  const composure = suspectComposure[suspect.id] ?? 100;
  const isCracked = Boolean(crackedSuspects[suspect.id]);

  const entries: TranscriptEntry[] = transcripts[suspect.id] ?? [
    {
      id: `${suspect.id}-opening`,
      speaker: 'SUSPECT',
      text: suspect.openingStatement,
      voiceProfile: suspect.voiceProfile,
    },
  ];

  const speakLine = (entryId: string, text: string, profile: TranscriptEntry['voiceProfile'] = suspect.voiceProfile) => {
    if (!voiceEnabled || audioMuted) return;
    setSpeakingId(entryId);
    voiceDrama.speak(text, profile ?? suspect.voiceProfile, () => {
      setSpeakingId((curr) => (curr === entryId ? null : curr));
    });
  };

  const handleToggleSpeech = (entry: TranscriptEntry) => {
    if (speakingId === entry.id) {
      voiceDrama.stop();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(entry.id);
    voiceDrama.speak(entry.text, entry.voiceProfile ?? suspect.voiceProfile, () => {
      setSpeakingId((curr) => (curr === entry.id ? null : curr));
    });
  };

  const appendEntries = (suspectKey: string, nextItems: TranscriptEntry[]) => {
    setTranscripts((prev) => {
      const base = prev[suspectKey] ?? [
        {
          id: `${suspectKey}-opening`,
          speaker: 'SUSPECT',
          text: suspect.openingStatement,
          voiceProfile: suspect.voiceProfile,
        },
      ];
      return {
        ...prev,
        [suspectKey]: [...base, ...nextItems],
      };
    });
  };

  const handlePressStatement = () => {
    monsoonAudio.playPinClick();
    if (!isCracked && composure > 55) {
      damageSuspectComposure(suspect.id, 30, false);
    }
    const idPress = `press-${Date.now().toString(36)}`;
    appendEntries(suspect.id, [
      {
        id: `q-${idPress}`,
        speaker: 'INSPECTOR',
        text: `Pressed on alibi (${suspect.berth}): “Walk me through every minute between Karjat and Monkey Hill.”`,
      },
      {
        id: idPress,
        speaker: 'SUSPECT',
        text: statement.pressReply,
        voiceProfile: suspect.voiceProfile,
      },
    ]);
    speakLine(idPress, statement.pressReply, suspect.voiceProfile);
  };

  const handlePresentExhibit = (exhibitId: ExhibitId) => {
    setConfrontMode(false);
    const meta = ALL_CITABLE_EXHIBITS.find((e) => e.id === exhibitId);
    const matches = statement.contradictionExhibits.includes(exhibitId);
    const stamp = Date.now().toString(36);

    if (matches) {
      monsoonAudio.playDramaticImpact();
      damageSuspectComposure(suspect.id, 100, true);
      if (suspect.unlockedClue) {
        recordClue(suspect.unlockedClue);
      }
      const replyId = `crack-${stamp}`;
      appendEntries(suspect.id, [
        {
          id: `pres-${stamp}`,
          speaker: 'INSPECTOR',
          text: `CONFRONTATION WITH [${exhibitId} · ${meta?.label ?? exhibitId}]`,
        },
        {
          id: replyId,
          speaker: 'SUSPECT',
          text: statement.crackReply,
          tone: 'crack',
          voiceProfile: suspect.voiceProfile,
        },
        {
          id: `sys-${stamp}`,
          speaker: 'SYSTEM',
          text: suspect.confessionSummary,
          tone: 'crack',
        },
      ]);
      speakLine(replyId, statement.crackReply, suspect.voiceProfile);
    } else {
      monsoonAudio.playPaperSnap();
      if (difficultyMode === 'hardcore') {
        penalizeCredibility(5);
      }
      const replyId = `miss-${stamp}`;
      appendEntries(suspect.id, [
        {
          id: `pres-${stamp}`,
          speaker: 'INSPECTOR',
          text: `Presented [${exhibitId} · ${meta?.label ?? exhibitId}]`,
        },
        {
          id: replyId,
          speaker: 'SUSPECT',
          text: statement.wrongExhibitReply,
          tone: 'error',
          voiceProfile: suspect.voiceProfile,
        },
        ...(difficultyMode === 'hardcore'
          ? [
              {
                id: `pen-${stamp}`,
                speaker: 'SYSTEM' as const,
                text: 'Misplaced Hardcore confrontation (-5% Bureau Credibility). Cross-check physical & forensic records.',
                tone: 'error' as const,
              },
            ]
          : []),
      ]);
      speakLine(replyId, statement.wrongExhibitReply, suspect.voiceProfile);
    }
  };

  const crackedCount = INTERROGATION_SUSPECTS.filter((s) => crackedSuspects[s.id]).length;

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex items-center justify-center bg-[#060607]/92 backdrop-blur-md p-2 sm:p-4 safe-inset">
      {/* Main Interrogation Suite */}
      <div className="w-full max-w-[1140px] h-[96dvh] sm:h-[min(88dvh,760px)] rounded-xl bg-[#100e0c] border border-amber-800/40 shadow-[0_32px_100px_rgba(0,0,0,0.96)] flex flex-col overflow-hidden">
        {/* Top Inline Controls Bar (Zero Overlapping Fixed Buttons on Mobile Landscape) */}
        <div className="shrink-0 px-3 sm:px-5 py-2 bg-[#0b0a09] border-b border-stone-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                voiceDrama.stop();
                monsoonAudio.playPaperPickup();
                setInterrogationOpen(false);
              }}
              aria-label="Step back to desk"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Step Back</span>
            </button>
            <div className="min-w-0">
              <div className="font-mono-noir text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-amber-400 truncate">
                PUNE SCB · INTERROGATION ROOM 02
              </div>
              <div className="font-serif-noir text-sm sm:text-lg text-[#f5ecdc] truncate">
                Detained Witnesses ({crackedCount}/{INTERROGATION_SUSPECTS.length} Cracked)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono-noir text-[10px]">
            <span className="hidden md:inline text-stone-400 uppercase">{difficultyMode}</span>
            <span className="text-amber-300 px-2 py-1 rounded bg-black/50 border border-stone-800">
              Cred: {credibilityScore}%
            </span>
            <button
              onClick={() => {
                if (voiceEnabled) voiceDrama.stop();
                toggleVoiceEnabled();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/65 hover:bg-stone-900 border border-stone-700 text-stone-200 uppercase tracking-wider cursor-pointer"
            >
              {voiceEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-stone-500" />
              )}
              <span className="hidden sm:inline">{voiceEnabled ? 'Voice ON' : 'Muted'}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* LEFT / TOP RAIL: 5 COACH H1 DETAINEES (Horizontal Scrollable on Portrait, Side Rail on Landscape/Desktop) */}
          <aside className="sm:w-64 md:w-80 border-b sm:border-b-0 sm:border-r border-stone-800 bg-[#0b0a09] flex sm:flex-col overflow-x-auto sm:overflow-y-auto no-scrollbar shrink-0">
            <div className="flex sm:flex-col divide-x sm:divide-x-0 sm:divide-y divide-stone-800/70 w-full">
              {INTERROGATION_SUSPECTS.map((s) => {
                const active = s.id === suspect.id;
                const comp = suspectComposure[s.id] ?? 100;
                const cracked = Boolean(crackedSuspects[s.id]);
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      voiceDrama.stop();
                      setSpeakingId(null);
                      setConfrontMode(false);
                      monsoonAudio.playPinClick();
                      setSelectedId(s.id);
                    }}
                    className={`min-w-[170px] sm:min-w-0 sm:w-full text-left p-2.5 sm:p-3.5 transition cursor-pointer shrink-0 ${
                      active ? 'bg-amber-950/35 border-b-2 sm:border-b-0 sm:border-l-2 border-amber-400' : 'hover:bg-stone-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-noir text-sm sm:text-base text-[#f3ead8] truncate">{s.name}</span>
                      {cracked ? (
                        <span className="px-1.5 py-0.5 rounded bg-red-950/80 border border-red-500/60 font-mono-noir text-[9px] font-bold uppercase text-red-200 shrink-0">
                          Cracked
                        </span>
                      ) : (
                        <span className="font-mono-noir text-[9.5px] text-amber-300 shrink-0">
                          {comp}%
                        </span>
                      )}
                    </div>
                    <div className="font-mono-noir text-[9.5px] text-stone-400 mt-0.5 truncate">
                      {s.berth}
                    </div>
                    <div className="mt-1.5 h-1 w-full rounded bg-stone-800 overflow-hidden">
                      <div
                        style={{ width: `${comp}%` }}
                        className={`h-full transition-all duration-500 ${
                          cracked ? 'bg-red-500' : comp < 75 ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* RIGHT STAGE: TUNGSTEN SPOTLIGHT & INTERROGATION TRANSCRIPT */}
          <section className="flex-1 min-h-0 h-full flex flex-col overflow-hidden relative bg-[radial-gradient(ellipse_at_top,rgba(217,119,6,0.12)_0%,rgba(12,10,8,0.96)_62%)]">
          {/* Suspect Header */}
          <div className="shrink-0 p-2.5 sm:p-4 border-b border-stone-800 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 sm:w-14 sm:h-14 rounded-lg overflow-hidden border border-amber-600/45 bg-black shrink-0">
                <EvidenceImage
                  wrapperClassName="w-full h-full"
                  src={suspect.coverImage}
                  alt={suspect.name}
                  className="w-full h-full object-cover grayscale contrast-125 brightness-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              </div>
              <div>
                <div className="font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.18em] uppercase text-amber-400">
                  {suspect.berth} · AGE {suspect.age}
                </div>
                <h3 className="font-serif-noir text-lg sm:text-2xl text-[#f5ecdc] leading-tight">{suspect.name}</h3>
                <div className="text-[11px] sm:text-xs text-stone-400">{suspect.role}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono-noir text-[11px] sm:text-xs">
              {isCracked ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-950/65 border border-emerald-500/50 text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Statement Logged</span>
                </div>
              ) : (
                <div className="px-2.5 py-1 rounded bg-black/50 border border-stone-700 text-amber-300">
                  Composure {composure}%
                </div>
              )}
            </div>
          </div>

          {/* Sworn Claim Box */}
          <div className="shrink-0 mx-3 sm:mx-5 mt-2 sm:mt-3 p-2.5 sm:p-3.5 rounded-lg bg-[#191510]/90 border border-amber-700/35">
            <div className="flex items-center justify-between gap-2 mb-0.5 sm:mb-1">
              <span className="font-mono-noir text-[9.5px] sm:text-[10px] uppercase tracking-widest text-amber-400">
                Official Recorded Claim Under Caution
              </span>
              {speakingId && (
                <span className="flex items-center gap-1 font-mono-noir text-[10px] text-amber-300 animate-pulse">
                  <span>PLAYING AUDIO</span>
                </span>
              )}
            </div>
            <p className="font-serif text-[13px] sm:text-[15px] text-[#f3ead8] italic leading-snug sm:leading-relaxed">
              {statement.claim}
            </p>
          </div>

          {/* Live Transcript Scroll */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-2.5 sm:py-4 space-y-2.5 sm:space-y-3">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className={`p-3.5 rounded-lg border text-sm leading-relaxed ${
                  entry.speaker === 'INSPECTOR'
                    ? 'bg-stone-900/75 border-stone-700 text-amber-100 ml-6'
                    : entry.tone === 'crack'
                    ? 'bg-red-950/35 border-red-500/55 text-[#f7eee0]'
                    : entry.tone === 'error'
                    ? 'bg-amber-950/25 border-amber-700/45 text-stone-200'
                    : 'bg-[#17130f] border-stone-800 text-stone-200 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`font-mono-noir text-[10px] font-bold uppercase tracking-wider ${
                      entry.speaker === 'INSPECTOR'
                        ? 'text-amber-300'
                        : entry.speaker === 'SYSTEM'
                        ? 'text-emerald-300'
                        : 'text-stone-400'
                    }`}
                  >
                    {entry.speaker === 'SUSPECT'
                      ? suspect.name
                      : entry.speaker === 'INSPECTOR'
                      ? 'Insp. A. Kulkarni (CID)'
                      : 'SCB Stenographer Record'}
                  </span>
                  {entry.speaker === 'SUSPECT' && voiceDrama.isSupported() && (
                    <button
                      onClick={() => handleToggleSpeech(entry)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 border border-stone-700 hover:border-amber-500/60 font-mono-noir text-[9.5px] uppercase text-amber-200 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{speakingId === entry.id ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
                <p className="font-serif text-[14.5px] leading-relaxed">{entry.text}</p>
              </div>
            ))}
          </div>

          {/* Exhibit Picker Drawer (when Confront Mode active) */}
          {confrontMode && (
            <div className="shrink-0 mx-4 sm:mx-5 mb-3 p-3.5 rounded-xl bg-[#0b0908] border border-amber-500/55 shadow-2xl space-y-2.5 max-h-56 overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-noir text-[10px] uppercase tracking-wider text-amber-300">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    {difficultyMode === 'hardcore'
                      ? 'Hardcore: Only Logged Exhibits Available (-5% Credibility on Miss)'
                      : 'Inspector Mode: Select Any Exhibit to Contradict Claim'}
                  </span>
                </div>
                <button
                  onClick={() => setConfrontMode(false)}
                  className="font-mono-noir text-[10px] uppercase text-stone-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {availableExhibits.length === 0 ? (
                <div className="p-3 rounded bg-black/45 border border-stone-800 text-xs text-stone-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    No exhibits logged yet in Hardcore protocol. Inspect Physical Case File, Forensics Lab, or CCTNS Terminal first.
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {availableExhibits.map((ex) => {
                    const isLogged = discoveredExhibitIds.has(ex.id);
                    return (
                      <button
                        key={ex.id}
                        onClick={() => handlePresentExhibit(ex.id)}
                        className={`px-2.5 py-2 rounded border text-left font-mono-noir text-[10px] transition cursor-pointer flex items-center justify-between gap-2 ${
                          isLogged
                            ? 'bg-amber-950/35 border-amber-500/50 hover:border-amber-300 text-amber-100'
                            : 'bg-stone-900/60 border-stone-800 hover:border-stone-600 text-stone-300'
                        }`}
                      >
                        <span className="truncate">
                          <strong className="text-amber-300">{ex.id}</strong> · {ex.label}
                        </span>
                        {isLogged && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Action Footer */}
          <div className="shrink-0 px-3 sm:px-4 py-2 sm:py-3 border-t border-stone-800 bg-[#0b0a09]/95 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handlePressStatement}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1b1712] hover:bg-[#261f17] border border-stone-700 text-stone-100 font-mono-noir text-xs uppercase tracking-wider cursor-pointer transition"
              >
                <MessageSquareWarning className="w-3.5 h-3.5 text-amber-400" />
                <span>Press Statement</span>
              </button>

              {!isCracked && (
                <button
                  onClick={() => {
                    monsoonAudio.playPinClick();
                    setConfrontMode((v) => !v);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-900/40 hover:bg-red-800/55 border border-red-400/70 text-red-50 font-mono-noir text-xs uppercase tracking-wider font-semibold cursor-pointer transition"
                >
                  <FileSearch className="w-3.5 h-3.5 text-red-300" />
                  <span>{confrontMode ? 'Hide Exhibits' : 'Confront With Exhibit'}</span>
                </button>
              )}
            </div>

            {suspect.unlockedClue && isCracked && (
              <div className="font-mono-noir text-[10px] uppercase tracking-wider text-emerald-300">
                Exhibit {suspect.unlockedClue.exhibitId} Ready for Charge Sheet
              </div>
            )}
          </div>
        </section>
        </div>
      </div>
    </div>
  );
}
