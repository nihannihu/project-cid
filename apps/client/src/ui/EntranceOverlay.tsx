import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  FolderOpen,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Maximize2,
  Microscope,
  Minimize2,
  Play,
  RefreshCw,
  Scale,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOfficeStore } from '../store/officeStore';
import { monsoonAudio } from '../engine/audio/monsoonAudio';
import {
  createSquadRoom,
  fetchGlobalLeaderboard,
  lookupSquadRoom,
  normalizeSquadCodeInput,
  warRoomClient,
  type SquadPreview,
  type SquadRole,
} from '../network/warRoomClient';
import { connectToSquad, disconnectFromSquad } from '../network/WarRoomSyncBridge';
import {
  computeOfficerRank,
  computeSquadMicroSeed,
  formatDuration,
  SEASON_1_CASES,
} from './lobbyData';
import {
  isFullscreenActive,
  toggleFullscreen,
} from './MobileOrientationGate';
import { EvidenceImage } from './EvidenceImage';

type LobbyTab = 'cases' | 'leaderboards' | 'squad' | 'career';
type LeaderboardPillar = 'first-try' | 'cold-logic' | 'hardcore-speed' | 'squad';
type PendingNameAction =
  | 'enter-case'
  | 'create-squad'
  | 'create-squad-fresh'
  | 'join-squad'
  | 'copy-code'
  | 'copy-link'
  | null;

const SQUAD_ROLES: SquadRole[] = [
  'Lead Inspector',
  'Digital Forensics',
  'Physical Lab',
  'Prosecution Counsel',
];

export function EntranceOverlay() {
  const enteredOffice = useOfficeStore((s) => s.enteredOffice);
  const enterOffice = useOfficeStore((s) => s.enterOffice);
  const audioMix = useOfficeStore((s) => s.audioMix);
  const audioMuted = useOfficeStore((s) => s.audioMuted);
  const triggerLightning = useOfficeStore((s) => s.triggerLightning);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const setDifficultyMode = useOfficeStore((s) => s.setDifficultyMode);
  const playerId = useOfficeStore((s) => s.playerId);
  const officerName = useOfficeStore((s) => s.officerName);
  const setOfficerName = useOfficeStore((s) => s.setOfficerName);
  const officerNameConfirmed = useOfficeStore((s) => s.officerNameConfirmed);
  const confirmOfficerName = useOfficeStore((s) => s.confirmOfficerName);
  const officerRole = useOfficeStore((s) => s.officerRole);
  const setOfficerRole = useOfficeStore((s) => s.setOfficerRole);
  const squadCode = useOfficeStore((s) => s.squadCode);
  const setSquadCode = useOfficeStore((s) => s.setSquadCode);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const caseSolved = useOfficeStore((s) => s.caseSolved);
  const finalGrade = useOfficeStore((s) => s.finalGrade);
  const credibilityScore = useOfficeStore((s) => s.credibilityScore);
  const playerRuns = useOfficeStore((s) => s.playerRuns);

  const warRoomStatus = useOfficeStore((s) => s.warRoomStatus);
  const warRoomMembers = useOfficeStore((s) => s.warRoomMembers);
  const warRoomChat = useOfficeStore((s) => s.warRoomChat);
  const globalLeaderboard = useOfficeStore((s) => s.globalLeaderboard);
  const serverOnline = useOfficeStore((s) => s.serverOnline);
  const setGlobalLeaderboard = useOfficeStore((s) => s.setGlobalLeaderboard);
  const pendingInviteCode = useOfficeStore((s) => s.pendingInviteCode);
  const setPendingInviteCode = useOfficeStore((s) => s.setPendingInviteCode);

  const [tab, setTab] = useState<LobbyTab>('cases');
  const [pillar, setPillar] = useState<LeaderboardPillar>('first-try');
  const [lbSearch, setLbSearch] = useState('');
  const [lbRefreshing, setLbRefreshing] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinPreview, setJoinPreview] = useState<SquadPreview | null>(null);
  const [squadFeedback, setSquadFeedback] = useState<{ kind: 'info' | 'ok' | 'err'; text: string } | null>(null);
  const [squadBusy, setSquadBusy] = useState(false);
  const [customCodeTyped, setCustomCodeTyped] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState<'code' | 'link' | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(isFullscreenActive);
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingNameAction>(null);

  const showNamePrompt = nameModalOpen;

  useEffect(() => {
    if (!showNamePrompt) return;
    setNameDraft(
      officerNameConfirmed
        ? officerName
        : officerName && officerName !== 'Insp. A. Kulkarni'
          ? officerName
          : ''
    );
  }, [showNamePrompt, officerNameConfirmed, officerName]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  // Auto-handle ?squad=CODE invite URLs when user opens a shared invite link
  useEffect(() => {
    if (!pendingInviteCode) return;
    setTab('squad');
    setJoinCodeInput(pendingInviteCode);
    setPendingInviteCode(null);
    void (async () => {
      const res = await lookupSquadRoom(pendingInviteCode);
      if (res.ok && res.squad) {
        setJoinPreview(res.squad);
        setSquadFeedback({
          kind: 'ok',
          text: `Invite link verified: ${res.squad.hostName} is waiting in Squad ${res.squad.code} (${res.squad.memberCount}/4).`,
        });
      } else {
        setSquadFeedback({
          kind: 'info',
          text: `Invite code ${pendingInviteCode} loaded — click Join Squad Now to connect or host it.`,
        });
      }
    })();
  }, [pendingInviteCode, setPendingInviteCode]);

  const clueCount = Object.keys(discoveredClues).length;
  const bestCred = useMemo(() => {
    if (playerRuns.length === 0) return credibilityScore;
    return Math.max(...playerRuns.map((r) => r.credibility));
  }, [playerRuns, credibilityScore]);
  const rank = computeOfficerRank(playerRuns.length, bestCred);
  const microSeed = useMemo(() => computeSquadMicroSeed(squadCode), [squadCode]);

  const sortedRuns = useMemo(() => {
    const basePool = serverOnline ? globalLeaderboard : [];
    const seen = new Set(basePool.map((r) => r.id));
    const localExtra = playerRuns.filter(
      (pr) =>
        !seen.has(pr.id) &&
        !basePool.some(
          (br) =>
            br.officerName === pr.officerName &&
            br.elapsedSeconds === pr.elapsedSeconds &&
            br.credibility === pr.credibility
        )
    );
    const merged = [...localExtra, ...basePool];

    const query = lbSearch.trim().toLowerCase();
    const filtered = query
      ? merged.filter(
          (r) =>
            r.officerName.toLowerCase().includes(query) ||
            (r.squadCode || '').toLowerCase().includes(query) ||
            r.rank.toLowerCase().includes(query)
        )
      : merged;

    if (pillar === 'first-try') {
      return [...filtered].sort(
        (a, b) =>
          Number(b.firstTry) - Number(a.firstTry) ||
          b.credibility - a.credibility ||
          a.elapsedSeconds - b.elapsedSeconds
      );
    }
    if (pillar === 'cold-logic') {
      return [...filtered].sort(
        (a, b) => b.resourcesSaved - a.resourcesSaved || b.credibility - a.credibility
      );
    }
    if (pillar === 'hardcore-speed') {
      return filtered
        .filter((r) => r.mode === 'hardcore')
        .sort((a, b) => a.elapsedSeconds - b.elapsedSeconds);
    }
    return filtered
      .filter((r) => Boolean(r.squadCode))
      .sort((a, b) => b.credibility - a.credibility || b.resourcesSaved - a.resourcesSaved);
  }, [globalLeaderboard, serverOnline, playerRuns, pillar, lbSearch]);

  if (enteredOffice) return null;

  const enterOfficeNow = () => {
    monsoonAudio.init(audioMix, audioMuted);
    enterOffice();
    window.setTimeout(() => {
      triggerLightning();
    }, 1800);
  };

  const handleEnter = () => {
    if (!officerNameConfirmed) {
      setPendingAction('enter-case');
      setNameModalOpen(true);
      return;
    }
    enterOfficeNow();
  };

  const handleRefreshLeaderboard = async () => {
    setLbRefreshing(true);
    const res = await fetchGlobalLeaderboard();
    setGlobalLeaderboard(res.runs, res.online);
    setLbRefreshing(false);
  };

  const handleCreateLiveSquad = async (
    forceNewCode = false,
    nameOverride?: string
  ): Promise<string | null> => {
    if (!officerNameConfirmed && !nameOverride) {
      setPendingAction(forceNewCode ? 'create-squad-fresh' : 'create-squad');
      setNameModalOpen(true);
      return null;
    }
    monsoonAudio.playPinClick();
    setSquadBusy(true);
    setJoinPreview(null);
    const desired =
      !forceNewCode && customCodeTyped ? normalizeSquadCodeInput(squadCode) || undefined : undefined;
    const res = await createSquadRoom({
      playerId,
      officerName: nameOverride || officerName || 'Insp. A. Kulkarni',
      role: officerRole,
      difficultyMode,
      requestedCode: desired,
    });
    setSquadBusy(false);

    if (!res.ok || !res.code) {
      setSquadFeedback({
        kind: 'err',
        text: res.error || 'Could not reach Cloudflare War Room server to open live squad.',
      });
      return null;
    }

    setCustomCodeTyped(false);
    setSquadCode(res.code);
    connectToSquad(res.code, true);
    setSquadFeedback({
      kind: 'ok',
      text: `Live Global War Room ${res.code} is OPEN! Friends on any phone or PC can join now.`,
    });
    return res.code;
  };

  const handleCheckSquad = async () => {
    const clean = normalizeSquadCodeInput(joinCodeInput);
    if (!clean || clean.length < 4) {
      setSquadFeedback({ kind: 'err', text: 'Paste a partner Squad Code or invite link first (e.g. SCB-4819).' });
      return;
    }
    setJoinCodeInput(clean);
    monsoonAudio.playPinClick();
    setSquadBusy(true);
    const res = await lookupSquadRoom(clean);
    setSquadBusy(false);
    if (!res.ok || !res.squad) {
      setJoinPreview(null);
      setSquadFeedback({
        kind: 'err',
        text: res.error || `No active room found for "${clean}". Ask your partner to click Create Live Squad first.`,
      });
      return;
    }
    setJoinPreview(res.squad);
    setSquadFeedback({
      kind: 'ok',
      text: `Squad ${res.squad.code} found — Host: ${res.squad.hostName} (${res.squad.memberCount}/4 online).`,
    });
  };

  const handleJoinSquad = async (nameOverride?: string) => {
    if (!officerNameConfirmed && !nameOverride) {
      setPendingAction('join-squad');
      setNameModalOpen(true);
      return;
    }
    const clean = normalizeSquadCodeInput(joinPreview?.code || joinCodeInput);
    if (!clean || clean.length < 4) {
      setSquadFeedback({ kind: 'err', text: 'Enter a valid Squad Code (e.g. SCB-4819).' });
      return;
    }
    setJoinCodeInput(clean);
    monsoonAudio.playPinClick();
    setSquadBusy(true);
    const check = joinPreview && joinPreview.code === clean
      ? { ok: true, squad: joinPreview }
      : await lookupSquadRoom(clean);
    setSquadBusy(false);
    if (!check.ok || !check.squad) {
      setSquadFeedback({
        kind: 'err',
        text: check.error || `No active room found for "${clean}". Ask your partner to click Create Live Squad or Copy Code first.`,
      });
      return;
    }
    setJoinPreview(null);
    setSquadCode(check.squad.code);
    connectToSquad(check.squad.code, false);
    setSquadFeedback({
      kind: 'ok',
      text: `Joined Live Squad ${check.squad.code} as ${nameOverride || officerName} (${officerRole}).`,
    });
  };

  const handleCopy = async (mode: 'code' | 'link', nameOverride?: string) => {
    if (!officerNameConfirmed && !nameOverride && warRoomStatus !== 'connected') {
      setPendingAction(mode === 'code' ? 'copy-code' : 'copy-link');
      setNameModalOpen(true);
      return;
    }
    // CRITICAL: Auto-create & register live room BEFORE copying so friends NEVER get "Squad code not found"!
    let activeCode: string | null = squadCode;
    if (warRoomStatus !== 'connected') {
      activeCode = await handleCreateLiveSquad(false, nameOverride);
      if (!activeCode) return;
    }
    const clean = normalizeSquadCodeInput(activeCode || squadCode);
    const value =
      mode === 'code'
        ? clean
        : `${window.location.origin}/?squad=${encodeURIComponent(clean)}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedFlag(mode);
      setSquadFeedback({
        kind: 'ok',
        text: `Room ${clean} is LIVE & ${mode === 'code' ? 'code' : 'invite link'} copied! Paste to your friend on WhatsApp/Discord.`,
      });
      window.setTimeout(() => setCopiedFlag((c) => (c === mode ? null : c)), 2500);
    } catch {
      setSquadFeedback({ kind: 'ok', text: `Room ${clean} is LIVE! Share manually: ${value}` });
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = chatInput.trim();
    if (!txt || warRoomStatus !== 'connected') return;
    warRoomClient.sendChat(txt);
    setChatInput('');
  };

  const handleLaunchSquad = () => {
    monsoonAudio.init(audioMix, audioMuted);
    if (warRoomStatus === 'connected') {
      warRoomClient.sendLaunch();
    }
    enterOffice();
    window.setTimeout(() => triggerLightning(), 1800);
  };

  const featuredCase = SEASON_1_CASES[0];

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex flex-col bg-[radial-gradient(ellipse_at_top,rgba(26,18,12,0.72)_0%,rgba(6,6,9,0.92)_68%,rgba(4,4,6,0.97)_100%)] backdrop-blur-[4px] text-[#ebe2d2] overflow-y-auto no-scrollbar safe-inset">
      {/* Officer Duty Sign-In & Callsign Modal (Triggered on Open Case File / Squad Join or Badge Edit) */}
      {showNamePrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/82 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-xl bg-[#110e0b]/98 border border-amber-500/50 shadow-[0_28px_90px_rgba(0,0,0,0.96)] p-6 space-y-4">
            <div className="space-y-1">
              <div className="font-mono-noir text-[10px] uppercase tracking-[0.24em] text-amber-400">
                Maharashtra CID · Special Crime Branch
              </div>
              <h2 className="font-serif-noir text-2xl text-[#f5ecdc]">
                {officerNameConfirmed && !pendingAction ? 'Update Officer Callsign' : 'Officer Duty Sign-In'}
              </h2>
              <p className="text-xs text-stone-300 leading-relaxed">
                Enter your name or callsign before entering the Bureau. Saved automatically on this device for Squad War Room &amp; Global Leaderboards — no password needed.
              </p>
            </div>

            {pendingInviteCode && (
              <div className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/45 font-mono-noir text-[11px] text-emerald-200">
                Invited to Live Squad <span className="font-bold">{pendingInviteCode}</span> — enter your name to join
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanName = nameDraft.trim();
                if (cleanName.length < 2) return;
                monsoonAudio.playPinClick();
                confirmOfficerName(cleanName);
                setNameModalOpen(false);
                const nextAction = pendingAction;
                setPendingAction(null);
                if (nextAction === 'enter-case') {
                  enterOfficeNow();
                } else if (nextAction === 'join-squad') {
                  void handleJoinSquad(cleanName);
                } else if (nextAction === 'create-squad') {
                  void handleCreateLiveSquad(false, cleanName);
                } else if (nextAction === 'create-squad-fresh') {
                  void handleCreateLiveSquad(true, cleanName);
                } else if (nextAction === 'copy-code') {
                  void handleCopy('code', cleanName);
                } else if (nextAction === 'copy-link') {
                  void handleCopy('link', cleanName);
                }
              }}
              className="space-y-4"
            >
              <input
                type="text"
                autoFocus
                maxLength={28}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Enter your name (e.g. Nihan, Arjun, Maya)..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-black/65 border border-amber-500/50 focus:border-amber-400 text-sm text-amber-100 placeholder:text-stone-500 focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPendingAction(null);
                    setNameModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-black/50 hover:bg-stone-900 border border-stone-700 font-mono-noir text-xs uppercase tracking-wider text-stone-300 cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={nameDraft.trim().length < 2}
                  className="px-5 py-2.5 rounded-lg bg-amber-600/35 hover:bg-amber-600/50 disabled:opacity-45 border border-amber-400 font-mono-noir text-xs uppercase tracking-[0.16em] font-bold text-amber-50 cursor-pointer transition"
                >
                  {pendingAction === 'enter-case'
                    ? 'Save Badge & Open Case'
                    : pendingAction
                      ? 'Save Badge & Continue'
                      : 'Save Callsign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Top Prestige Studio Header */}
      <header className="shrink-0 max-w-6xl w-full mx-auto px-3 sm:px-8 pt-3 sm:pt-6 pb-3 sm:pb-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 border-b border-amber-500/20">
        <div>
          <div className="flex items-center gap-2 font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.22em] sm:tracking-[0.28em] uppercase text-amber-400/90">
            <span>Maharashtra CID · SCB</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[9px] tracking-wider ${
                serverOnline
                  ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                  : 'bg-stone-900/80 border-stone-700 text-stone-400'
              }`}
            >
              {serverOnline ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
              <span>{serverOnline ? 'SERVER LIVE' : 'LOCAL CACHE'}</span>
            </span>
          </div>
          <h1 className="font-serif-noir text-xl sm:text-3xl font-semibold tracking-wide text-[#f5ecdc] mt-0.5">
            PROJECT CID <span className="text-amber-300/80 font-normal italic text-base sm:text-xl">— Bureau HQ</span>
          </h1>
        </div>

        {/* Navigation Pills */}
        <nav className="flex items-center gap-1.5 font-mono-noir text-[10px] sm:text-[11px] uppercase tracking-wider overflow-x-auto no-scrollbar max-w-full py-0.5">
          {[
            { id: 'cases' as const, label: 'Case Files', icon: FolderOpen },
            { id: 'leaderboards' as const, label: 'Leaderboards', icon: Trophy },
            {
              id: 'squad' as const,
              label:
                warRoomStatus === 'connected'
                  ? `Squad (${warRoomMembers.length}/4)`
                  : 'Squad War Room',
              icon: Users,
            },
            { id: 'career' as const, label: 'Officer Record', icon: Award },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setLockedNotice(null);
                  setTab(item.id);
                  if (item.id === 'leaderboards') {
                    void handleRefreshLeaderboard();
                  }
                }}
                className={`shrink-0 whitespace-nowrap flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border transition cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-100'
                    : 'bg-black/40 border-stone-800 text-stone-400 hover:text-stone-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void toggleFullscreen()}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/50 hover:bg-stone-900 border border-amber-500/35 font-mono-noir text-[10px] uppercase tracking-wider text-amber-200 cursor-pointer transition"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>

          {/* Clickable Officer Identity Pill (Desktop + Mobile) */}
          <button
            onClick={() => {
              setPendingAction(null);
              setNameModalOpen(true);
            }}
            title="Edit Officer Callsign & Service Record"
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-md bg-black/45 hover:bg-stone-900 border border-stone-800 hover:border-amber-500/45 font-mono-noir text-[10px] uppercase tracking-wider sm:tracking-widest text-stone-200 cursor-pointer transition"
          >
            <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate max-w-[140px] sm:max-w-none">
              {officerNameConfirmed ? (
                <>
                  <span className="hidden lg:inline">{rank} · </span>
                  {officerName}
                </>
              ) : (
                'Set Callsign'
              )}
            </span>
          </button>
        </div>
      </header>

      {/* Main Lobby Content */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-8 py-4 sm:py-6">
        {/* ==================== TAB 1: CASE FILES (AAA NOIR LANDING SHOWCASE) ==================== */}
        {tab === 'cases' && (
          <div className="space-y-7">
            {/* Featured Case 01 Hero Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-gradient-to-br from-[#14100c]/96 via-[#0d0b09]/96 to-[#090807]/96 border border-amber-500/35 shadow-[0_32px_100px_rgba(0,0,0,0.94)]">
              <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[420px]">
                <EvidenceImage
                  priority
                  wrapperClassName="w-full h-full"
                  src={featuredCase.coverImg}
                  alt={featuredCase.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0d0b09] via-transparent to-black/40" />
                <div className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded bg-emerald-950/90 border border-emerald-400/60 font-mono-noir text-[10px] uppercase tracking-widest text-emerald-200 font-bold">
                  CASE 01 · PLAYABLE NOW
                </div>
                <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded bg-black/80 border border-amber-500/40 font-mono-noir text-[10px] uppercase tracking-wider text-amber-300">
                  FIR 0418/2026
                </div>
                <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded bg-black/80 border border-stone-700/70 font-mono-noir text-[10px] uppercase tracking-wider text-stone-200">
                    TRAIN 11301-S · BHOR GHAT · {featuredCase.date}
                  </span>
                  {caseSolved && finalGrade && (
                    <span className="px-3 py-1 rounded bg-emerald-950/90 border border-emerald-400/60 font-mono-noir text-xs font-bold text-emerald-200 uppercase">
                      Convicted · Grade {finalGrade}
                    </span>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="font-mono-noir text-[10px] uppercase tracking-[0.24em] text-amber-400">
                    Season 1 Prologue · Interactive 3D Forensic Thriller
                  </div>

                  <div>
                    <h2 className="font-serif-noir text-3xl sm:text-5xl font-semibold text-[#f5ecdc] leading-tight">
                      Carriage No. 4{' '}
                      <span className="text-amber-300/85 font-normal italic text-xl sm:text-2xl block sm:inline">
                        — The Monsoon Express
                      </span>
                    </h2>
                  </div>

                  <p className="text-sm text-stone-300 leading-relaxed">
                    A pharma whistleblower is found dead inside a First AC coupé bolted from the inside. Sweep 365nm UV light, dust latent prints, crack a seized phone, interrogate 5 suspects, and win a Sessions Court conviction — solo or with a live squad.
                  </p>

                  {/* 3-Pillar Feature Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-black/45 border border-stone-800/90">
                      <Microscope className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-mono-noir text-[10px] uppercase tracking-wider text-amber-200 font-bold">
                          5 Forensic Labs
                        </div>
                        <div className="text-[11px] text-stone-400 leading-tight mt-0.5">
                          3.8× Lens · UV · Darkroom · EQ
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-black/45 border border-stone-800/90">
                      <Users className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-mono-noir text-[10px] uppercase tracking-wider text-sky-200 font-bold">
                          1–4 Player Co-Op
                        </div>
                        <div className="text-[11px] text-stone-400 leading-tight mt-0.5">
                          Live Sync Board &amp; Team Chat
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-black/45 border border-stone-800/90">
                      <Scale className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-mono-noir text-[10px] uppercase tracking-wider text-emerald-200 font-bold">
                          Sessions Trial
                        </div>
                        <div className="text-[11px] text-stone-400 leading-tight mt-0.5">
                          BNSS § 193 Charge &amp; Rebuttal
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dual Difficulty Selector */}
                <div className="space-y-2">
                  <div className="font-mono-noir text-[10px] uppercase tracking-[0.2em] text-amber-300">
                    Select Investigation Protocol
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      onClick={() => setDifficultyMode('inspector')}
                      className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                        difficultyMode === 'inspector'
                          ? 'bg-sky-950/45 border-sky-400 text-sky-50'
                          : 'bg-black/35 border-stone-800 text-stone-300 hover:border-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Inspector Mode</span>
                        <span className="font-mono-noir text-[10px] text-sky-300">GUIDED</span>
                      </div>
                      <p className="text-[11px] text-stone-400 mt-1 leading-snug">
                        Quick terminal lookups, phone date hints, dusting assist &amp; guided lens notes.
                      </p>
                    </button>

                    <button
                      onClick={() => setDifficultyMode('hardcore')}
                      className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                        difficultyMode === 'hardcore'
                          ? 'bg-amber-950/45 border-amber-400 text-amber-50'
                          : 'bg-black/35 border-stone-800 text-stone-300 hover:border-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                          Special Crime (Hardcore)
                        </span>
                        <span className="font-mono-noir text-[10px] text-amber-300">RANKED</span>
                      </div>
                      <p className="text-[11px] text-stone-400 mt-1 leading-snug">
                        Zero shortcuts, manual Vahan/Press queries, manual ridge dusting &amp; blank Charge Sheet.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="font-mono-noir text-[11px] text-stone-400">
                    {warRoomStatus === 'connected'
                      ? `Squad ${squadCode} (${warRoomMembers.length}/4 Live)`
                      : clueCount > 0
                      ? `Saved Dossier: ${clueCount} Clues Logged · Credibility ${credibilityScore}%`
                      : `Est. ${featuredCase.estTime} · Solo or 2–4 Player Squad`}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => setTab('squad')}
                      className="flex items-center gap-1.5 px-4 py-3 rounded-lg bg-[#1a1510] hover:bg-[#241d15] border border-stone-700 text-stone-200 font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer transition"
                    >
                      <Users className="w-3.5 h-3.5 text-sky-400" />
                      <span>{warRoomStatus === 'connected' ? 'Squad Room' : 'Play With Team (2–4P)'}</span>
                    </button>
                    <button
                      onClick={handleEnter}
                      className="flex items-center gap-2 px-7 py-3 rounded-lg bg-gradient-to-r from-amber-600/45 via-amber-500/35 to-amber-600/45 hover:from-amber-500/60 hover:to-amber-500/50 border border-amber-400 text-amber-50 font-mono-noir text-xs font-bold tracking-[0.22em] uppercase shadow-[0_0_32px_rgba(245,158,11,0.28)] cursor-pointer transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-amber-200 text-amber-200" />
                      <span>{clueCount > 0 ? 'Resume Investigation' : 'Open Case File'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Inside the Investigation Visual Showcase */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-mono-noir text-[11px] uppercase tracking-[0.22em] text-amber-300/90">
                  Inside the Investigation — Built for Real Deduction
                </h3>
                <span className="font-mono-noir text-[10px] text-stone-500 uppercase tracking-wider">
                  No Login Required · Browser 3D Engine
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    img: '/evidence/thumb/e09_uv_tray_ambient.webp',
                    eyebrow: '01 · Forensic Workbench',
                    desc: 'Sweep 365nm UV blacklight, dust latent ridges & isolate 21:42 audio.',
                  },
                  {
                    img: '/evidence/thumb/e13_monkey_hill_night.webp',
                    eyebrow: '02 · Darkroom & Digital Ops',
                    desc: 'Push night culvert footage in Rust/WASM & crack seized smartphones.',
                  },
                  {
                    img: '/evidence/thumb/cctv_e21_csmt.webp',
                    eyebrow: '03 · Interrogation & Courtroom',
                    desc: 'Break 5 suspect alibis with CCTV & defeat Defense Counsel at trial.',
                  },
                ].map((card) => (
                  <div
                    key={card.eyebrow}
                    className="rounded-xl overflow-hidden bg-[#100e0c]/92 border border-stone-800/90 shadow-lg"
                  >
                    <div className="h-32 relative overflow-hidden">
                      <EvidenceImage
                        wrapperClassName="w-full h-full"
                        src={card.img}
                        alt={card.eyebrow}
                        className="w-full h-full object-cover brightness-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#100e0c] via-transparent to-transparent" />
                    </div>
                    <div className="p-4 space-y-1">
                      <div className="font-mono-noir text-[10px] uppercase tracking-[0.18em] text-amber-400">
                        {card.eyebrow}
                      </div>
                      <p className="text-xs text-stone-300 leading-relaxed">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Season 1 Upcoming Filing Cabinet Cases */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-mono-noir text-[11px] uppercase tracking-[0.22em] text-stone-400">
                  Season 1 Filing Drawer — The Monsoon Syndicate
                </h3>
                {lockedNotice && (
                  <span className="font-mono-noir text-[11px] text-amber-300">{lockedNotice}</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {SEASON_1_CASES.slice(1).map((c) => (
                  <button
                    key={c.id}
                    onClick={() =>
                      setLockedNotice(
                        `${c.title} unlocks in Season 1 Episode Pack after Case 01.`
                      )
                    }
                    className="group text-left rounded-lg overflow-hidden bg-[#100e0c]/90 border border-stone-800 hover:border-amber-700/50 transition cursor-pointer"
                  >
                    <div className="h-32 relative overflow-hidden">
                      <EvidenceImage
                        wrapperClassName="w-full h-full"
                        src={c.coverImg}
                        alt={c.title}
                        className="w-full h-full object-cover grayscale brightness-50 group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 border border-stone-700 font-mono-noir text-[9px] uppercase text-stone-300 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-amber-400" />
                        <span>{c.date}</span>
                      </div>
                    </div>
                    <div className="p-4 space-y-1">
                      <div className="font-mono-noir text-[9.5px] tracking-widest uppercase text-amber-400/80">
                        {c.caseNumber}
                      </div>
                      <div className="font-serif-noir text-lg text-[#f3ead8]">{c.title}</div>
                      <p className="text-xs text-stone-400 line-clamp-2">{c.hook}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: LIVE SERVER 4-PILLAR LEADERBOARDS ==================== */}
        {tab === 'leaderboards' && (
          <div className="rounded-xl bg-[#110e0b]/92 border border-amber-700/35 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-serif-noir text-2xl text-[#f5ecdc]">
                    Global &amp; Bureau Standings — Case 01
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded font-mono-noir text-[9.5px] uppercase border ${
                      serverOnline
                        ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                        : 'bg-stone-900 border-stone-700 text-stone-400'
                    }`}
                  >
                    {serverOnline ? 'Live Server DB' : 'Offline Cache'}
                  </span>
                </div>
                <p className="text-xs text-stone-400 mt-0.5">
                  Multi-pillar ranking separates first-try forensic mastery from raw speedruns.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={lbSearch}
                    onChange={(e) => setLbSearch(e.target.value)}
                    placeholder="Search officer or squad..."
                    className="pl-8 pr-3 py-1.5 rounded bg-black/55 border border-stone-700 focus:border-amber-400 font-mono-noir text-[11px] text-amber-100 placeholder:text-stone-500 focus:outline-none w-48"
                  />
                </div>
                <button
                  onClick={handleRefreshLeaderboard}
                  disabled={lbRefreshing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-black/50 hover:bg-stone-900 border border-stone-700 font-mono-noir text-[10px] uppercase text-amber-200 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${lbRefreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 font-mono-noir text-[10px] uppercase">
              {[
                { id: 'first-try' as const, label: 'First-Try Convictions' },
                { id: 'cold-logic' as const, label: 'Cold Logic (Resources)' },
                { id: 'hardcore-speed' as const, label: 'Hardcore Speed' },
                { id: 'squad' as const, label: 'Squad Co-Op' },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPillar(p.id)}
                  className={`px-3 py-1.5 rounded border cursor-pointer ${
                    pillar === p.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                      : 'bg-black/40 border-stone-800 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono-noir text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-stone-400 border-b border-stone-800">
                  <tr>
                    <th className="py-2.5 pr-4">#</th>
                    <th className="py-2.5 pr-4">Officer / Squad</th>
                    <th className="py-2.5 pr-4">Protocol</th>
                    <th className="py-2.5 pr-4">Grade</th>
                    <th className="py-2.5 pr-4">Credibility</th>
                    <th className="py-2.5 pr-4">Resources Left</th>
                    <th className="py-2.5 pr-4">Time</th>
                    <th className="py-2.5">First Try</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800/70">
                  {sortedRuns.map((r, i) => {
                    const isMine =
                      playerRuns.some((pr) => pr.id === r.id) ||
                      r.officerName.toLowerCase() === officerName.trim().toLowerCase();
                    return (
                      <tr
                        key={r.id}
                        className={isMine ? 'bg-amber-500/12 text-amber-100' : 'text-stone-200'}
                      >
                        <td className="py-3 pr-4 font-bold text-amber-400">{i + 1}</td>
                        <td className="py-3 pr-4">
                          <div className="font-semibold flex items-center gap-1.5">
                            <span>{r.officerName}</span>
                            {isMine && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/25 text-[9px] text-amber-200">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {r.rank} {r.squadCode ? `· Squad ${r.squadCode}` : ''}
                          </div>
                        </td>
                        <td className="py-3 pr-4 uppercase text-[10px]">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              r.mode === 'hardcore'
                                ? 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
                                : 'bg-sky-950/60 text-sky-300 border border-sky-500/30'
                            }`}
                          >
                            {r.mode}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-bold text-amber-300">{r.grade}</td>
                        <td className="py-3 pr-4">{r.credibility}%</td>
                        <td className="py-3 pr-4">{r.resourcesSaved}/7</td>
                        <td className="py-3 pr-4">{formatDuration(r.elapsedSeconds)}</td>
                        <td className="py-3">
                          {r.firstTry ? (
                            <span className="text-emerald-400">YES</span>
                          ) : (
                            <span className="text-stone-500">NO</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {sortedRuns.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-stone-400">
                        No matching officer records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: LIVE MULTIPLAYER SQUAD WAR ROOM ==================== */}
        {tab === 'squad' && (
          <div className="space-y-5">
            {/* Officer Name & Squad Role Bar */}
            <div className="rounded-xl bg-[#110e0b]/92 border border-amber-700/35 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex flex-col gap-1 font-mono-noir text-[10px] uppercase text-stone-400">
                  <span>Your Officer Name (Shown to Squad &amp; Leaderboard)</span>
                  <input
                    type="text"
                    value={officerName}
                    onChange={(e) => setOfficerName(e.target.value)}
                    placeholder="Insp. A. Kulkarni"
                    className="px-3 py-1.5 rounded bg-black/55 border border-amber-500/45 text-sm text-amber-100 focus:outline-none w-56"
                  />
                </label>

                <label className="flex flex-col gap-1 font-mono-noir text-[10px] uppercase text-stone-400">
                  <span>Assigned Squad Desk Role</span>
                  <select
                    value={officerRole}
                    onChange={(e) => setOfficerRole(e.target.value as SquadRole)}
                    className="px-3 py-1.5 rounded bg-black/55 border border-stone-700 focus:border-amber-400 text-sm text-stone-100 focus:outline-none"
                  >
                    {SQUAD_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2 font-mono-noir text-xs">
                {warRoomStatus === 'connected' ? (
                  <span className="px-3 py-1.5 rounded bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>LIVE GLOBAL ROOM · {squadCode} (READY FOR FRIENDS)</span>
                  </span>
                ) : warRoomStatus === 'connecting' ? (
                  <span className="px-3 py-1.5 rounded bg-amber-950/50 border border-amber-500/45 text-amber-200">
                    CONNECTING TO GLOBAL WAR ROOM...
                  </span>
                ) : (
                  <span className="px-3 py-1.5 rounded bg-black/50 border border-stone-800 text-stone-400">
                    NOT HOSTED YET — CLICK CREATE OR COPY TO OPEN LIVE ROOM
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT: HOST OR JOIN BY CODE */}
              <div className="lg:col-span-6 space-y-5">
                {/* SECTION A: HOST A SQUAD */}
                <div className="rounded-xl bg-[#110e0b]/92 border border-amber-700/35 p-5 space-y-4">
                  <div>
                    <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-amber-400">
                      Option A · Host Live 2–4 Player Squad
                    </div>
                    <h2 className="font-serif-noir text-xl text-[#f5ecdc] mt-0.5">
                      Create &amp; Share Dispatch Code
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={squadCode}
                      onChange={(e) => {
                        setSquadCode(e.target.value);
                        setCustomCodeTyped(true);
                      }}
                      className="px-3.5 py-2 rounded bg-black/55 border border-amber-500/50 font-mono-noir text-lg font-bold tracking-[0.2em] text-amber-200 uppercase w-40 focus:outline-none"
                    />
                    <button
                      onClick={() => void handleCreateLiveSquad(false)}
                      disabled={squadBusy}
                      className="px-4 py-2.5 rounded bg-amber-600/30 hover:bg-amber-600/45 border border-amber-400 font-mono-noir text-xs uppercase text-amber-50 font-semibold cursor-pointer transition"
                    >
                      {warRoomStatus === 'connected' ? 'Re-Host Room' : 'Create Live Squad'}
                    </button>
                    <button
                      onClick={() => void handleCreateLiveSquad(true)}
                      disabled={squadBusy}
                      title="Generate & Host Fresh Code"
                      className="p-2.5 rounded bg-[#1b1610] hover:bg-[#271f17] border border-stone-700 text-stone-200 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 text-amber-400" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => void handleCopy('code')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-black/45 hover:bg-stone-900 border border-stone-700 font-mono-noir text-[11px] text-stone-200 cursor-pointer"
                    >
                      {copiedFlag === 'code' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      <span>{copiedFlag === 'code' ? 'Code Copied!' : 'Copy Code'}</span>
                    </button>

                    <button
                      onClick={() => void handleCopy('link')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-black/45 hover:bg-stone-900 border border-stone-700 font-mono-noir text-[11px] text-amber-200 cursor-pointer"
                    >
                      {copiedFlag === 'link' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      <span>
                        {copiedFlag === 'link' ? 'Invite URL Copied!' : 'Copy Partner Invite Link'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* SECTION B: PASTE FRIEND'S CODE & CHECK OUT BEFORE JOINING */}
                <div className="rounded-xl bg-[#110e0b]/92 border border-sky-700/35 p-5 space-y-4">
                  <div>
                    <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-sky-300">
                      Option B · Join Partner’s Squad
                    </div>
                    <h2 className="font-serif-noir text-xl text-[#f5ecdc] mt-0.5">
                      Paste Squad Code &amp; Check Room
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="Paste code (e.g. SCB-4819)"
                      className="flex-1 min-w-[180px] px-3.5 py-2 rounded bg-black/55 border border-sky-500/45 font-mono-noir text-sm tracking-[0.16em] text-sky-100 uppercase placeholder:tracking-normal placeholder:normal-case placeholder:text-stone-500 focus:outline-none"
                    />
                    <button
                      onClick={() => void handleCheckSquad()}
                      disabled={squadBusy}
                      className="px-3.5 py-2 rounded bg-[#141a22] hover:bg-[#1b2430] border border-sky-500/50 font-mono-noir text-xs uppercase text-sky-200 cursor-pointer"
                    >
                      Check Code
                    </button>
                    <button
                      onClick={() => void handleJoinSquad()}
                      disabled={squadBusy}
                      className="flex items-center gap-1.5 px-4 py-2 rounded bg-sky-600/35 hover:bg-sky-600/50 border border-sky-400 font-mono-noir text-xs uppercase text-sky-50 font-semibold cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Join</span>
                    </button>
                  </div>

                  {/* Verified Partner Room Preview Card */}
                  {joinPreview && (
                    <div className="p-3.5 rounded-lg bg-sky-950/35 border border-sky-400/50 space-y-2 text-xs font-mono-noir">
                      <div className="flex items-center justify-between">
                        <span className="text-sky-200 font-bold">
                          ROOM {joinPreview.code} VERIFIED
                        </span>
                        <span className="text-emerald-300">
                          {joinPreview.memberCount}/{joinPreview.maxMembers} Officers Online
                        </span>
                      </div>
                      <div className="text-stone-300 text-[11px]">
                        Host: <strong className="text-white">{joinPreview.hostName}</strong> · Protocol:{' '}
                        <strong className="text-amber-300">{joinPreview.difficultyMode.toUpperCase()}</strong>
                      </div>
                      <button
                        onClick={() => void handleJoinSquad()}
                        className="w-full py-2 rounded bg-emerald-600/35 hover:bg-emerald-600/50 border border-emerald-400 text-emerald-50 font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Confirm &amp; Enter Squad {joinPreview.code}
                      </button>
                    </div>
                  )}

                  {squadFeedback && (
                    <div
                      className={`p-3 rounded border text-xs font-mono-noir ${
                        squadFeedback.kind === 'err'
                          ? 'bg-red-950/35 border-red-500/50 text-red-200'
                          : squadFeedback.kind === 'ok'
                          ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                          : 'bg-black/45 border-stone-700 text-stone-300'
                      }`}
                    >
                      {squadFeedback.text}
                    </div>
                  )}
                </div>

                {/* Anti-Spoiler Per-Squad Micro-Seed */}
                <div className="rounded-xl bg-[#110e0b]/92 border border-amber-700/35 p-4 space-y-2 font-mono-noir text-xs">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-amber-400">
                    Deterministic Anti-Spoiler Seed · {squadCode}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] bg-black/45 border border-stone-800 p-2.5 rounded">
                    <div>
                      <div className="text-stone-400">AUDIO NOTCH</div>
                      <div className="text-emerald-300 font-bold">{microSeed.notchFrequencyHz} Hz</div>
                    </div>
                    <div>
                      <div className="text-stone-400">FASTAG DELTA</div>
                      <div className="text-sky-300 font-bold">+{microSeed.fastagSecondOffset}s</div>
                    </div>
                    <div>
                      <div className="text-stone-400">PIN OFFSET</div>
                      <div className="text-amber-300 font-bold">+{microSeed.pinDayShift}d</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: REAL-TIME 4-SEAT ROSTER + LIVE SQUAD CHAT + LAUNCH */}
              <div className="lg:col-span-6 rounded-xl bg-[#110e0b]/92 border border-amber-700/35 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-mono-noir text-[10px] uppercase tracking-[0.2em] text-amber-400">
                        Live War Room Seats ({warRoomStatus === 'connected' ? warRoomMembers.length : 1}/4)
                      </div>
                      <h3 className="font-serif-noir text-xl text-[#f5ecdc]">
                        Active Squad Roster
                      </h3>
                    </div>

                    {warRoomStatus === 'connected' && (
                      <button
                        onClick={() => {
                          disconnectFromSquad();
                          setSquadFeedback({ kind: 'info', text: 'Disconnected from live squad.' });
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-950/40 hover:bg-red-900/50 border border-red-500/45 font-mono-noir text-[10px] uppercase text-red-200 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Leave</span>
                      </button>
                    )}
                  </div>

                  {/* 4 Real Seats */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Array.from({ length: 4 }).map((_, idx) => {
                      const realMember =
                        warRoomStatus === 'connected'
                          ? warRoomMembers[idx]
                          : idx === 0
                          ? {
                              playerId,
                              officerName,
                              role: officerRole,
                              station: 'Local Preview',
                              isHost: true,
                              joinedAt: '',
                            }
                          : undefined;

                      if (!realMember) {
                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border border-dashed border-stone-800 bg-black/35 font-mono-noir text-xs text-stone-500"
                          >
                            <div className="text-[10px] uppercase">Seat {idx + 1} · Open</div>
                            <div className="mt-1">Waiting for partner code/link...</div>
                          </div>
                        );
                      }

                      const isSelf = realMember.playerId === playerId;
                      return (
                        <div
                          key={realMember.playerId}
                          className="p-3 rounded-lg border bg-emerald-950/35 border-emerald-500/45 font-mono-noir text-xs text-emerald-100"
                        >
                          <div className="flex items-center justify-between text-[10px] uppercase text-amber-300">
                            <span>{realMember.role}</span>
                            <div className="flex gap-1">
                              {realMember.isHost && (
                                <span className="px-1.5 rounded bg-amber-500/25 text-amber-200">
                                  HOST
                                </span>
                              )}
                              {isSelf && (
                                <span className="px-1.5 rounded bg-emerald-500/25 text-emerald-200">
                                  YOU
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mt-1 font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">{realMember.officerName}</span>
                          </div>
                          <div className="text-[10px] text-stone-400 mt-0.5">
                            {realMember.station}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Squad Comms Chat */}
                  <div className="rounded-lg bg-black/50 border border-stone-800 flex flex-col h-52 overflow-hidden">
                    <div className="px-3 py-2 border-b border-stone-800 font-mono-noir text-[10px] uppercase tracking-wider text-stone-400 flex justify-between">
                      <span>Encrypted Squad Comms Channel</span>
                      <span>
                        {warRoomStatus === 'connected' ? 'REAL-TIME SYNC ON' : 'CONNECT TO CHAT'}
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                      {warRoomChat.length === 0 ? (
                        <div className="text-stone-500 font-mono-noir text-[11px]">
                          Create a Live Squad or Join with a partner’s code to exchange real-time leads, clues, and corkboard pins.
                        </div>
                      ) : (
                        warRoomChat.map((m) => (
                          <div
                            key={m.id}
                            className={
                              m.isSystem ? 'text-amber-300/90 font-mono-noir text-[11px]' : 'text-stone-200'
                            }
                          >
                            {!m.isSystem && (
                              <span className="font-mono-noir text-[11px] font-bold text-sky-300 mr-1.5">
                                [{m.time}] {m.officerName}:
                              </span>
                            )}
                            <span>{m.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <form onSubmit={handleSendChat} className="p-2 border-t border-stone-800 flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        disabled={warRoomStatus !== 'connected'}
                        placeholder={
                          warRoomStatus === 'connected'
                            ? 'Send lead to squad...'
                            : 'Connect to a live squad first...'
                        }
                        className="flex-1 px-2.5 py-1.5 rounded bg-black/60 border border-stone-700 text-xs text-stone-100 focus:outline-none disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={warRoomStatus !== 'connected' || !chatInput.trim()}
                        className="px-3 py-1.5 rounded bg-amber-600/30 hover:bg-amber-600/45 disabled:opacity-40 border border-amber-400/60 text-amber-100 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </div>

                {/* Launch Into Office CTA */}
                <button
                  onClick={handleLaunchSquad}
                  className="w-full py-3 rounded-lg bg-amber-600/30 hover:bg-amber-600/45 border border-amber-400 text-amber-50 font-mono-noir text-xs tracking-[0.2em] uppercase font-bold flex items-center justify-center gap-2 shadow-lg cursor-pointer transition"
                >
                  <Play className="w-4 h-4 text-amber-300" />
                  <span>
                    {warRoomStatus === 'connected'
                      ? `Launch Squad ${squadCode} Into Case 01`
                      : 'Enter Case 01 Desk'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: OFFICER SERVICE RECORD ==================== */}
        {tab === 'career' && (
          <div className="rounded-xl bg-[#110e0b]/92 border border-amber-700/35 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-amber-400">
                  Maharashtra State CID Personnel File · ID {playerId}
                </div>
                <h2 className="font-serif-noir text-2xl text-[#f5ecdc] mt-0.5">{rank}</h2>
              </div>
              <label className="flex items-center gap-2 font-mono-noir text-xs">
                <span className="text-stone-400 uppercase">Callsign:</span>
                <input
                  type="text"
                  value={officerName}
                  onChange={(e) => setOfficerName(e.target.value)}
                  className="px-3 py-1.5 rounded bg-black/55 border border-amber-500/45 text-amber-100 focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-noir">
              <div className="p-4 rounded-lg bg-black/45 border border-stone-800">
                <div className="text-[10px] text-stone-400 uppercase">Cases Solved</div>
                <div className="text-2xl font-bold text-amber-300 mt-1">{playerRuns.length}</div>
              </div>
              <div className="p-4 rounded-lg bg-black/45 border border-stone-800">
                <div className="text-[10px] text-stone-400 uppercase">Best Credibility</div>
                <div className="text-2xl font-bold text-emerald-300 mt-1">{bestCred}%</div>
              </div>
              <div className="p-4 rounded-lg bg-black/45 border border-stone-800">
                <div className="text-[10px] text-stone-400 uppercase">Active Clues</div>
                <div className="text-2xl font-bold text-stone-100 mt-1">{clueCount}</div>
              </div>
              <div className="p-4 rounded-lg bg-black/45 border border-stone-800">
                <div className="text-[10px] text-stone-400 uppercase">Case 01 Status</div>
                <div className="text-2xl font-bold text-amber-300 mt-1">
                  {caseSolved && finalGrade ? `Grade ${finalGrade}` : 'Active'}
                </div>
              </div>
            </div>

            <div className="text-xs text-stone-400">
              {playerRuns.length === 0
                ? 'Complete Case 01 (Carriage No. 4) to submit your verified conviction onto your Service Record & Live Global Standings.'
                : `Latest verified conviction recorded on ${playerRuns[0].completedAt} (${playerRuns[0].mode.toUpperCase()} Mode, Grade ${playerRuns[0].grade}).`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
