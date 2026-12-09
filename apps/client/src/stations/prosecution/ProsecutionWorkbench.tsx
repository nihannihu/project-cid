import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Award,
  CheckCircle2,
  Gavel,
  PhoneCall,
  Scale,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { useOfficeStore, type ExhibitId } from '../../store/officeStore';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { voiceDrama } from '../../engine/audio/voiceDramaEngine';
import {
  submitLeaderboardRun,
  verifyChargeSheetRemote,
  warRoomClient,
} from '../../network/warRoomClient';
import { computeOfficerRank } from '../../ui/lobbyData';
import { EvidenceImage } from '../../ui/EvidenceImage';
import {
  ALL_CITABLE_EXHIBITS,
  CONSPIRACY_ROLES,
  CRIME2_ACTIONS,
  MOCK_TRIAL_OBJECTIONS,
  MOTIVES,
  MURDER_METHODS,
  SUSPECT_OPTIONS,
  TIME_WINDOWS,
  validateChargeSheet,
  type ChargeSheetDraft,
} from './chargeSheetData';

type Stage = 'chargesheet' | 'trial' | 'verdict' | 'stinger';

export function ProsecutionWorkbench() {
  const prosecutionOpen = useOfficeStore((s) => s.prosecutionOpen);
  const setProsecutionOpen = useOfficeStore((s) => s.setProsecutionOpen);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const credibilityScore = useOfficeStore((s) => s.credibilityScore);
  const penalizeCredibility = useOfficeStore((s) => s.penalizeCredibility);
  const recordRejection = useOfficeStore((s) => s.recordRejection);
  const returnToLobby = useOfficeStore((s) => s.returnToLobby);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const completeCase = useOfficeStore((s) => s.completeCase);
  const subpoenasRemaining = useOfficeStore((s) => s.subpoenasRemaining);
  const fslOrdersRemaining = useOfficeStore((s) => s.fslOrdersRemaining);
  const informantCallsRemaining = useOfficeStore((s) => s.informantCallsRemaining);
  const setPhoneRinging = useOfficeStore((s) => s.setPhoneRinging);
  const voiceEnabled = useOfficeStore((s) => s.voiceEnabled);
  const audioMuted = useOfficeStore((s) => s.audioMuted);
  const playerId = useOfficeStore((s) => s.playerId);
  const officerName = useOfficeStore((s) => s.officerName);
  const playerRuns = useOfficeStore((s) => s.playerRuns);
  const caseElapsedSeconds = useOfficeStore((s) => s.caseElapsedSeconds);
  const rejectionCount = useOfficeStore((s) => s.rejectionCount);
  const squadCode = useOfficeStore((s) => s.squadCode);
  const warRoomStatus = useOfficeStore((s) => s.warRoomStatus);
  const setGlobalLeaderboard = useOfficeStore((s) => s.setGlobalLeaderboard);

  const [stage, setStage] = useState<Stage>('chargesheet');
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);
  const [serverRankInfo, setServerRankInfo] = useState<string | null>(null);
  const [draft, setDraft] = useState<ChargeSheetDraft>({
    count1Accused: '',
    count1Method: '',
    count1Time: '',
    count1Motive: '',
    count1Exhibits: [],
    count2Accused: '',
    count2Action: '',
    count2Exhibits: [],
    count3Accused: '',
    count3Action: '',
    count3Exhibits: [],
  });
  const [activeCountTab, setActiveCountTab] = useState<1 | 2 | 3>(1);
  const [rejectionMemo, setRejectionMemo] = useState<{
    title: string;
    reason: string;
    hint: string;
  } | null>(null);

  const [objectionIdx, setObjectionIdx] = useState(0);
  const [trialSelected, setTrialSelected] = useState<ExhibitId[]>([]);
  const [trialFeedback, setTrialFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!prosecutionOpen) {
      voiceDrama.stop();
      setSpeakingTag(null);
    }
    return () => {
      voiceDrama.stop();
    };
  }, [prosecutionOpen]);

  if (!prosecutionOpen) return null;

  const STINGER_QUOTE =
    'Impressive work, Officer. You caught the ghosts of Bhiwandi… and an expendable coach attendant. Tell me—did you ever check who sits behind that sealed third nominee code at Kokan Marine? Look closer at your own Deputy Commissioner A. R. Deshpande’s signature on your transfer order.';

  const toggleVoice = (tag: string, text: string, profile: 'qureshi' | 'stinger') => {
    if (speakingTag === tag) {
      voiceDrama.stop();
      setSpeakingTag(null);
      return;
    }
    setSpeakingTag(tag);
    voiceDrama.speak(text, profile, () => {
      setSpeakingTag((curr) => (curr === tag ? null : curr));
    });
  };

  const discoveredExhibits = new Set(Object.values(discoveredClues).map((c) => c.exhibitId));
  const totalClues = Object.keys(discoveredClues).length;

  const toggleCountExhibit = (countNum: 1 | 2 | 3, id: ExhibitId) => {
    monsoonAudio.playPinClick();
    setRejectionMemo(null);
    setDraft((prev) => {
      const key =
        countNum === 1 ? 'count1Exhibits' : countNum === 2 ? 'count2Exhibits' : 'count3Exhibits';
      const current = prev[key];
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : current.length >= 4
        ? [...current.slice(1), id]
        : [...current, id];
      return { ...prev, [key]: next };
    });
  };

  const handleSubmitChargeSheet = async () => {
    const remote = await verifyChargeSheetRemote(draft as unknown as Record<string, unknown>);
    const res = remote.online && remote.result ? remote.result : validateChargeSheet(draft);
    if (!res.ok) {
      monsoonAudio.playPaperSnap();
      recordRejection();
      setRejectionMemo({ title: res.title, reason: res.reason, hint: res.hint });
      return;
    }
    monsoonAudio.playClueDiscovered();
    setRejectionMemo(null);
    setObjectionIdx(0);
    setTrialSelected([]);
    setTrialFeedback(null);
    setStage('trial');
  };

  const toggleTrialExhibit = (id: ExhibitId) => {
    monsoonAudio.playPinClick();
    setTrialFeedback(null);
    setTrialSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 2 ? [prev[1], id] : [...prev, id]
    );
  };

  const currentObjection = MOCK_TRIAL_OBJECTIONS[objectionIdx];

  const handlePresentRebuttal = () => {
    if (trialSelected.length < 2) {
      setTrialFeedback({ ok: false, msg: 'Select 2 rebuttal exhibits before addressing the Bench.' });
      return;
    }
    const hasPrimary = trialSelected.some((id) => currentObjection.mustIncludeAny.includes(id));
    const hasSecondary = currentObjection.mustAlsoIncludeAny
      ? trialSelected.some((id) => currentObjection.mustAlsoIncludeAny!.includes(id))
      : true;

    if (hasPrimary && hasSecondary) {
      monsoonAudio.playGavelSlam();
      monsoonAudio.playClueDiscovered();
      setTrialFeedback({ ok: true, msg: currentObjection.overruleSpeech });
    } else {
      monsoonAudio.playPaperSnap();
      penalizeCredibility(10);
      setTrialFeedback({
        ok: false,
        msg: 'DEFENSE SUSTAINED (-10% Credibility): Those exhibits do not directly rebut this specific contradiction. Re-examine your citations.',
      });
    }
  };

  const handleAdvanceTrial = () => {
    if (objectionIdx + 1 < MOCK_TRIAL_OBJECTIONS.length) {
      monsoonAudio.playPaperPickup();
      setObjectionIdx((i) => i + 1);
      setTrialSelected([]);
      setTrialFeedback(null);
    } else {
      const grade: 'S' | 'A' | 'B' =
        credibilityScore >= 90 && totalClues >= 12 ? 'S' : credibilityScore >= 75 ? 'A' : 'B';
      completeCase(grade);
      if (warRoomStatus === 'connected') {
        warRoomClient.sendConviction(officerName || 'Insp. A. Kulkarni', grade, credibilityScore);
      }
      const nextRank = computeOfficerRank(playerRuns.length + 1, credibilityScore);
      const savedRes = subpoenasRemaining + fslOrdersRemaining + informantCallsRemaining;
      void submitLeaderboardRun({
        playerId,
        officerName: officerName || 'Insp. A. Kulkarni',
        rank: nextRank,
        mode: difficultyMode,
        grade,
        credibility: credibilityScore,
        resourcesSaved: savedRes,
        elapsedSeconds: caseElapsedSeconds,
        firstTry: rejectionCount === 0,
        ...(warRoomStatus === 'connected' ? { squadCode } : {}),
      }).then((res) => {
        if (res.ok && res.runs) {
          setGlobalLeaderboard(res.runs, true);
          setServerRankInfo(
            res.rankPosition
              ? `Verified on Global Bureau Leaderboard (Rank #${res.rankPosition})`
              : 'Verified on Global Bureau Leaderboard'
          );
        }
      });
      setPhoneRinging(true);
      monsoonAudio.setPhoneRing(true);
      setStage('verdict');
    }
  };

  const activeExhibitsForTab =
    activeCountTab === 1
      ? draft.count1Exhibits
      : activeCountTab === 2
      ? draft.count2Exhibits
      : draft.count3Exhibits;

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex items-center justify-center bg-[#070605]/92 backdrop-blur-md p-2 sm:p-4 safe-inset">
      {/* ==================== STAGE 1: BNSS § 193 CHARGE SHEET BUILDER ==================== */}
      {stage === 'chargesheet' && (
        <div className="w-full max-w-[1080px] h-[96dvh] sm:h-[min(88dvh,780px)] rounded-xl bg-[#14110e] border border-amber-700/45 shadow-[0_32px_95px_rgba(0,0,0,0.96)] flex flex-col overflow-hidden">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 sm:py-3.5 bg-[#1b1610] border-b border-amber-700/35">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setProsecutionOpen(false);
                }}
                aria-label="Step back to desk"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">Step Back</span>
              </button>
              <Scale className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <div className="font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.18em] uppercase text-amber-400 truncate">
                  BNSS § 193 FINAL REPORT · JMFC-04, PUNE
                </div>
                <h2 className="font-serif-noir text-base sm:text-xl text-[#f5ecdc] truncate">
                  Structured Charge Sheet (FIR 0418/2026)
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono-noir text-[10px] sm:text-xs shrink-0">
              <span className="px-2 py-1 rounded bg-black/50 border border-stone-700 text-stone-300 uppercase">
                {difficultyMode}
              </span>
              <span className="px-2 py-1 rounded bg-black/50 border border-stone-700 text-amber-300">
                Cred: {credibilityScore}%
              </span>
              <span className="hidden sm:inline px-2 py-1 rounded bg-black/50 border border-stone-700 text-emerald-300">
                {totalClues} Clues
              </span>
            </div>
          </div>

          {/* 3 Statutory Counts Navigation */}
          <div className="shrink-0 grid grid-cols-3 border-b border-amber-800/30 bg-[#100d0a] font-mono-noir text-[10px] sm:text-[11px]">
            {[
              { n: 1 as const, label: 'Count I · BNS § 103(1) Murder', count: draft.count1Exhibits.length },
              { n: 2 as const, label: 'Count II · BNS §§ 61(2)/238 Conspiracy', count: draft.count2Exhibits.length },
              { n: 3 as const, label: 'Count III · BNS § 238 Theft/Tampering', count: draft.count3Exhibits.length },
            ].map((t) => (
              <button
                key={t.n}
                onClick={() => setActiveCountTab(t.n)}
                className={`py-2.5 px-3 border-r last:border-r-0 border-stone-800 transition cursor-pointer flex items-center justify-center gap-2 ${
                  activeCountTab === t.n
                    ? 'bg-amber-600/20 text-amber-100 border-b-2 border-b-amber-400 font-bold'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                <span className="truncate">{t.label}</span>
                <span className="px-1.5 py-0.5 rounded bg-black/50 text-[10px] text-amber-300">
                  {t.count} exh
                </span>
              </button>
            ))}
          </div>

          {/* Charge Sheet Archival Form + Evidence Attachment Matrix */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
            {/* Left: Legal Theory Selection on Archival Cream Docket */}
            <div className="md:col-span-6 rounded bg-[#ebe3d0] text-[#1c1610] border border-[#b5a78b] p-4 sm:p-5 space-y-3.5">
              {activeCountTab === 1 && (
                <>
                  <div className="border-b-2 border-[#3a2d1e] pb-2 font-mono-noir text-xs font-bold uppercase text-[#7c231c]">
                    COUNT I · CULPABLE HOMICIDE AMOUNTING TO MURDER (BNS § 103(1))
                  </div>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Principal Killer</span>
                    <select
                      value={draft.count1Accused}
                      onChange={(e) => setDraft({ ...draft, count1Accused: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Principal Accused (15 Occupants) —</option>
                      {SUSPECT_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.berth} ({s.role})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Mechanism / Vehicle</span>
                    <select
                      value={draft.count1Method}
                      onChange={(e) => setDraft({ ...draft, count1Method: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Fatal Mechanism —</option>
                      {MURDER_METHODS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Verified Time of Death</span>
                    <select
                      value={draft.count1Time}
                      onChange={(e) => setDraft({ ...draft, count1Time: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Verified Window —</option>
                      {TIME_WINDOWS.map((tw) => (
                        <option key={tw.id} value={tw.id}>
                          {tw.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Established Motive</span>
                    <select
                      value={draft.count1Motive}
                      onChange={(e) => setDraft({ ...draft, count1Motive: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Underlying Motive —</option>
                      {MOTIVES.map((mv) => (
                        <option key={mv.id} value={mv.id}>
                          {mv.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {activeCountTab === 2 && (
                <>
                  <div className="border-b-2 border-[#3a2d1e] pb-2 font-mono-noir text-xs font-bold uppercase text-[#7c231c]">
                    COUNT II · CRIMINAL CONSPIRACY &amp; EVIDENCE STAGING (BNS §§ 61(2), 238)
                  </div>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Accomplice Co-Conspirator</span>
                    <select
                      value={draft.count2Accused}
                      onChange={(e) => setDraft({ ...draft, count2Accused: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Accomplice —</option>
                      {SUSPECT_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.berth} ({s.role})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Locked-Room Fabrication Act</span>
                    <select
                      value={draft.count2Action}
                      onChange={(e) => setDraft({ ...draft, count2Action: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Staging Act —</option>
                      {CONSPIRACY_ROLES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {activeCountTab === 3 && (
                <>
                  <div className="border-b-2 border-[#3a2d1e] pb-2 font-mono-noir text-xs font-bold uppercase text-[#7c231c]">
                    COUNT III · SEPARATE CRIME #2: BRIEFCASE THEFT &amp; TAMPERING (BNS § 238)
                  </div>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Accused (Briefcase Theft)</span>
                    <select
                      value={draft.count3Accused}
                      onChange={(e) => setDraft({ ...draft, count3Accused: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Briefcase Thief —</option>
                      {SUSPECT_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.berth} ({s.role})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono-noir text-[11px] font-bold uppercase">Verified Criminal Act</span>
                    <select
                      value={draft.count3Action}
                      onChange={(e) => setDraft({ ...draft, count3Action: e.target.value })}
                      className="w-full p-2 rounded bg-[#e1d7c0] border border-[#9e8d6f] text-xs font-semibold"
                    >
                      <option value="">— Select Crime #2 Act —</option>
                      {CRIME2_ACTIONS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {/* Magistrate Rejection Memo Box (if triggered) */}
              {rejectionMemo && (
                <div className="mt-3 p-3.5 bg-red-950/15 border-2 border-red-800 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2 font-mono-noir font-bold text-red-900">
                    <AlertOctagon className="w-4 h-4 shrink-0" />
                    <span>{rejectionMemo.title}</span>
                  </div>
                  <p className="text-[#2b1210] leading-snug font-semibold">{rejectionMemo.reason}</p>
                  <p className="font-mono-noir text-[11px] text-red-900">Hint: {rejectionMemo.hint}</p>
                </div>
              )}
            </div>

            {/* Right: Corroborating Exhibits Citation Tray */}
            <div className="md:col-span-6 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono-noir text-xs uppercase tracking-wider text-amber-300">
                    Cite Exhibits for Count {activeCountTab} (Pick 2–4)
                  </span>
                  <span className="font-mono-noir text-[10px] text-stone-400">
                    Selected: {activeExhibitsForTab.join(', ') || 'None'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[420px] overflow-y-auto pr-1">
                  {ALL_CITABLE_EXHIBITS.map((ex) => {
                    const selected = activeExhibitsForTab.includes(ex.id);
                    const logged = discoveredExhibits.has(ex.id);
                    return (
                      <button
                        key={ex.id}
                        onClick={() => toggleCountExhibit(activeCountTab, ex.id)}
                        className={`px-2.5 py-2 border text-left font-mono-noir text-[10px] transition cursor-pointer flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-bold'
                            : 'bg-[#191511] border-stone-800 hover:border-stone-600 text-stone-300'
                        }`}
                      >
                        <span className="truncate">
                          <strong className="text-amber-300">{ex.id}</strong> · {ex.label}
                        </span>
                        {logged && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={() => void handleSubmitChargeSheet()}
                className="w-full py-3 rounded-lg bg-amber-600/30 hover:bg-amber-600/45 border border-amber-400 text-amber-50 font-mono-noir text-xs tracking-[0.18em] uppercase font-bold flex items-center justify-center gap-2 shadow-lg cursor-pointer transition"
              >
                <Gavel className="w-4 h-4" />
                <span>Submit Final Charge Sheet to Magistrate</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STAGE 2: 3-POINT MOCK TRIAL COURTROOM ==================== */}
      {stage === 'trial' && (
        <div className="w-full max-w-[960px] max-h-[95dvh] overflow-y-auto rounded-xl bg-[#14110e] border border-amber-700/50 shadow-[0_32px_95px_rgba(0,0,0,0.96)] p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/35 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setProsecutionOpen(false);
                }}
                aria-label="Step back to desk"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] font-semibold uppercase transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">Step Back</span>
              </button>
              <Gavel className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <div className="font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.2em] uppercase text-amber-400 truncate">
                  SESSIONS COURT NO. 4, PUNE · STATE vs. GOKHALE, KULKARNI &amp; PAWAR
                </div>
                <h2 className="font-serif-noir text-lg sm:text-2xl text-[#f5ecdc]">
                  {currentObjection.title}
                </h2>
              </div>
            </div>
            <div className="font-mono-noir text-xs px-2.5 py-1 rounded bg-black/50 border border-stone-700 text-amber-300">
              Credibility: {credibilityScore}%
            </div>
          </div>

          {/* Defense Counsel Objection Card */}
          <div className="rounded-xl bg-[#1c1610] border-l-4 border-red-500 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono-noir text-[10px] uppercase tracking-widest text-red-400 font-bold">
                Defense Counsel · Adv. Farhan Qureshi
              </div>
              {voiceDrama.isSupported() && (
                <button
                  onClick={() =>
                    toggleVoice(`obj-${objectionIdx}`, currentObjection.defenseArgument, 'qureshi')
                  }
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-black/50 border border-stone-700 hover:border-amber-500/60 font-mono-noir text-[10px] uppercase text-amber-200 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>{speakingTag === `obj-${objectionIdx}` ? 'Stop' : 'Speak'}</span>
                </button>
              )}
            </div>
            <p className="font-serif text-lg italic text-[#f3ead8] leading-relaxed">
              {currentObjection.defenseArgument}
            </p>
          </div>

          {/* Courtroom Rebuttal Selector */}
          <div className="space-y-3">
            <div className="font-mono-noir text-xs text-amber-200">
              {currentObjection.requiredPrompt} ({trialSelected.length}/2 selected)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {currentObjection.validPool.map((id) => {
                const exMeta = ALL_CITABLE_EXHIBITS.find((e) => e.id === id);
                const selected = trialSelected.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => toggleTrialExhibit(id)}
                    className={`p-3 rounded-lg border text-left font-mono-noir text-xs transition cursor-pointer ${
                      selected
                        ? 'bg-emerald-950/60 border-emerald-400 text-emerald-100 font-bold'
                        : 'bg-[#191511] border-stone-800 hover:border-stone-600 text-stone-300'
                    }`}
                  >
                    <div className="text-amber-300 font-bold">{id}</div>
                    <div className="text-[11px] mt-0.5">{exMeta?.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {trialFeedback && (
            <div
              className={`rounded-lg p-4 border text-sm leading-relaxed ${
                trialFeedback.ok
                  ? 'bg-emerald-950/45 border-emerald-400 text-emerald-100'
                  : 'bg-red-950/45 border-red-400 text-red-100'
              }`}
            >
              {trialFeedback.msg}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            {trialFeedback?.ok ? (
              <button
                onClick={handleAdvanceTrial}
                className="px-6 py-2.5 rounded-lg bg-emerald-600/35 hover:bg-emerald-600/50 border border-emerald-400 font-mono-noir text-xs uppercase tracking-wider text-emerald-50 font-bold cursor-pointer"
              >
                {objectionIdx + 1 < MOCK_TRIAL_OBJECTIONS.length
                  ? 'Proceed to Next Defense Objection →'
                  : 'Hear Sessions Court Verdict →'}
              </button>
            ) : (
              <button
                onClick={handlePresentRebuttal}
                className="px-6 py-2.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/45 border border-amber-400 font-mono-noir text-xs uppercase tracking-wider text-amber-50 font-bold cursor-pointer"
              >
                Present Rebuttal Exhibits (BNSS § 173)
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== STAGE 3: CONVICTION BROADSHEET & BUREAU SCORECARD ==================== */}
      {stage === 'verdict' && (
        <div className="w-full max-w-[980px] max-h-[95dvh] overflow-y-auto rounded-xl bg-[#ebe3d0] text-[#1a1510] border-2 border-[#b5a78b] shadow-[0_32px_95px_rgba(0,0,0,0.96)] p-4 sm:p-8 space-y-4 sm:space-y-5">
          <div className="border-b-4 border-[#1c1610] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono-noir text-[11px] font-bold tracking-[0.22em] uppercase text-[#7c231c]">
                THE DECCAN MIRROR · SPECIAL EDITION · PUNE &amp; MUMBAI
              </div>
              <h2 className="font-serif-noir text-2xl sm:text-3xl font-bold leading-tight mt-1">
                CARRIAGE NO. 4 CONVICTION: TWO CRIMES, ONE GHOST FROM 2004 BHIWANDI UNMASKED
              </h2>
            </div>
            <div className="px-4 py-2 bg-[#1c1610] text-amber-300 font-mono-noir text-center">
              <div className="text-[10px] uppercase">Bureau Grade</div>
              <div className="text-2xl font-bold">
                {credibilityScore >= 90 && totalClues >= 12 ? 'S' : credibilityScore >= 75 ? 'A' : 'B'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-5">
              <EvidenceImage
                wrapperClassName="w-full rounded-sm border border-[#7c7058]"
                src="/evidence/thumb/e07_karjat_polaroid.webp"
                alt="11301-S Monsoon Express at Karjat"
                className="w-full h-auto grayscale contrast-125"
              />
              <div className="font-mono-noir text-[10px] text-[#4e4030] mt-1.5">
                CARRIAGE H1 SEALED · TWO SEPARATE CRIMES SEPARATED BY 7 MINUTES PROVEN BEYOND DOUBT
              </div>
            </div>

            <div className="md:col-span-7 space-y-3 font-serif text-[14.5px] leading-relaxed">
              <p>
                <strong>PUNE SESSIONS COURT —</strong> Prosecutor &amp; CID Special Crime investigators shattered the locked-room mystery aboard train 11301-S, securing convictions against <strong>Dr. Kavita Gokhale</strong> (BNS § 103(1)), retired engineer <strong>Devendra Kulkarni</strong> (BNS §§ 61(2), 238), and corporate accomplice <strong>Suresh Pawar</strong> (BNS § 238 theft), while opening federal CDSCO fraud indictments against VayuGen Chairman Harshvardhan Raichand.
              </p>

              <div className="grid grid-cols-3 gap-2 font-mono-noir text-xs bg-[#dfd5be] p-3 border border-[#b4a486]">
                <div>
                  <div className="text-[10px] text-[#5e4d3a]">CREDIBILITY</div>
                  <div className="font-bold text-base">{credibilityScore}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#5e4d3a]">CLUES LOGGED</div>
                  <div className="font-bold text-base">{totalClues}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#5e4d3a]">RESOURCES LEFT</div>
                  <div className="font-bold text-base">
                    {subpoenasRemaining + fslOrdersRemaining + informantCallsRemaining}/7
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-mono-noir text-xs font-bold text-[#7c231c]">
                    <Award className="w-4 h-4" />
                    <span>WAIT — EXTENSION 404 RINGING ON DESK...</span>
                  </div>
                  {serverRankInfo && (
                    <div className="font-mono-noir text-[11px] font-bold text-emerald-800">
                      ✓ {serverRankInfo}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => {
                    setPhoneRinging(false);
                    monsoonAudio.setPhoneRing(false);
                    monsoonAudio.playLampSwitch(false);
                    setStage('stinger');
                    if (voiceEnabled && !audioMuted && voiceDrama.isSupported()) {
                      setSpeakingTag('stinger');
                      voiceDrama.speak(STINGER_QUOTE, 'stinger', () => {
                        setSpeakingTag((curr) => (curr === 'stinger' ? null : curr));
                        monsoonAudio.playDialToneHangup();
                      });
                    } else {
                      window.setTimeout(() => monsoonAudio.playDialToneHangup(), 800);
                    }
                  }}
                  className="px-5 py-2.5 rounded bg-[#18130e] hover:bg-[#2a2117] text-amber-200 font-mono-noir text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-red-400 animate-pulse" />
                  <span>Answer Ringing Desk Line (Extension 404)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STAGE 4: SEASON 1 CLIFFHANGER STINGER ==================== */}
      {stage === 'stinger' && (
        <div className="fixed inset-0 z-50 bg-black flex items-center justify-center p-6">
          <div className="max-w-xl w-full space-y-6 text-center">
            <div className="flex items-center justify-center gap-3">
              <div className="font-mono-noir text-[11px] tracking-[0.28em] uppercase text-red-400">
                RECORDED CALL · UNIDENTIFIED ENCRYPTED RELAY
              </div>
              {voiceDrama.isSupported() && (
                <button
                  onClick={() => toggleVoice('stinger', STINGER_QUOTE, 'stinger')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 border border-stone-700 hover:border-red-400/60 font-mono-noir text-[10px] uppercase text-amber-200 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>{speakingTag === 'stinger' ? 'Stop' : 'Speak'}</span>
                </button>
              )}
            </div>
            <blockquote className="font-serif-noir text-xl sm:text-2xl text-[#f3ead8] leading-relaxed italic">
              “{STINGER_QUOTE}”
            </blockquote>
            <div className="font-mono-noir text-xs tracking-[0.22em] text-stone-400 uppercase pt-2">
              [ CLICK · DIAL TONE ]
            </div>
            <div className="pt-4 border-t border-stone-800 space-y-4">
              <div className="font-mono-noir text-xs tracking-[0.2em] uppercase text-amber-400 flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>END OF CASE 01 · SEASON 1 CONTINUES IN CASE 02: THE PANAJI LEDGER</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    voiceDrama.stop();
                    monsoonAudio.playPaperPickup();
                    setProsecutionOpen(false);
                  }}
                  className="px-6 py-2.5 rounded-full border border-stone-700 hover:border-amber-400/60 text-stone-200 hover:text-amber-200 font-mono-noir text-xs uppercase tracking-widest cursor-pointer transition"
                >
                  Return to Bureau Desk
                </button>
                <button
                  onClick={() => {
                    voiceDrama.stop();
                    monsoonAudio.playPaperPickup();
                    returnToLobby();
                  }}
                  className="px-6 py-2.5 rounded-full bg-amber-600/25 hover:bg-amber-600/40 border border-amber-400/60 text-amber-100 font-mono-noir text-xs uppercase tracking-widest cursor-pointer transition"
                >
                  Bureau HQ &amp; Leaderboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
