import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  Search,
  Send,
  Shield,
  Users,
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
    const shareOrigin = window.location.hostname.includes('itch.zone')
      ? 'https://cid.nihu.in'
      : window.location.origin;
    const value =
      mode === 'code'
        ? clean
        : `${shareOrigin}/?squad=${encodeURIComponent(clean)}`;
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
    <div className="fixed inset-0 h-[100dvh] z-40 flex flex-col bg-[#080706] text-[#f2eadc] overflow-y-auto no-scrollbar safe-inset">
      {/* Officer Duty Sign-In & Callsign Modal (Triggered on Open Case File / Squad Join or Badge Edit) */}
      {showNamePrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060504]/86 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[2px] bg-[#0e0c0a] border border-[#c8a15a]/45 shadow-[0_32px_96px_rgba(0,0,0,0.96)] p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <div className="font-mono-noir text-[10px] uppercase tracking-[0.26em] text-[#c8a15a]">
                Maharashtra CID · Special Crime Branch
              </div>
              <h2 className="font-serif-noir text-3xl text-[#f5eee2]">
                {officerNameConfirmed && !pendingAction ? 'Update Officer Callsign' : 'Officer Duty Sign-In'}
              </h2>
              <p className="text-xs text-[#b5ab9a] leading-relaxed">
                Enter your name or callsign before entering the Bureau. Saved automatically on this device for Squad War Room &amp; Global Standings — no password required.
              </p>
            </div>

            {pendingInviteCode && (
              <div className="px-3.5 py-2 rounded-[2px] bg-[#15120e] border-l-2 border-l-[#c8a15a] border border-[#efe7d8]/15 font-mono-noir text-[11px] text-[#e7dfd2]">
                Invited to Live Squad <span className="font-semibold text-[#c8a15a]">{pendingInviteCode}</span> — enter your name to join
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
                className="w-full px-3.5 py-2.5 rounded-[2px] bg-[#080706] border border-[#efe7d8]/25 focus:border-[#c8a15a] text-sm text-[#f5eee2] placeholder:text-[#6f6659] focus:outline-none"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPendingAction(null);
                    setNameModalOpen(false);
                  }}
                  className="px-4 py-2.5 rounded-[2px] border border-[#efe7d8]/20 hover:border-[#efe7d8]/40 bg-transparent font-mono-noir text-[11px] uppercase tracking-[0.16em] text-[#b5ab9a] hover:text-[#f2eadc] cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={nameDraft.trim().length < 2}
                  className="px-5 py-2.5 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] disabled:opacity-40 font-mono-noir text-[11px] uppercase tracking-[0.18em] font-semibold text-[#090806] cursor-pointer transition"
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

      {/* Single-Row Architectural Editorial Header */}
      <header className="shrink-0 w-full border-b border-[#efe7d8]/12 bg-[#080706]/95 backdrop-blur-sm z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left Wordmark + Subtle Online Dot (Zero SaaS Pill Box) */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <h1 className="font-serif-noir text-xl sm:text-2xl font-normal tracking-[0.06em] text-[#f5eee2] whitespace-nowrap">
              PROJECT CID
            </h1>
            <span className="hidden xl:inline-block h-3.5 w-[1px] bg-[#efe7d8]/18" />
            <span className="hidden xl:inline-flex items-center gap-2 font-mono-noir text-[10px] tracking-[0.22em] uppercase text-[#857b6d] whitespace-nowrap">
              <span>Maharashtra SCB</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5 text-[#c8a15a]">
                <span className="inline-block w-1.5 h-1.5 bg-[#c8a15a]" />
                {serverOnline ? 'ONLINE' : 'OFFLINE'}
              </span>
            </span>
          </div>

          {/* Center Editorial Underline Navigation */}
          <nav className="flex items-center gap-5 sm:gap-7 font-mono-noir text-[11px] uppercase tracking-[0.18em] overflow-x-auto no-scrollbar py-1">
            {[
              { id: 'cases' as const, label: 'Case Files' },
              { id: 'leaderboards' as const, label: 'Standings' },
              {
                id: 'squad' as const,
                label:
                  warRoomStatus === 'connected'
                    ? `Squad (${warRoomMembers.length}/4)`
                    : 'Squad Room',
              },
              { id: 'career' as const, label: 'Service Record' },
            ].map((item) => {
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
                  className={`shrink-0 whitespace-nowrap py-2 border-b outline-none focus:outline-none focus-visible:bg-[#c8a15a]/10 transition cursor-pointer ${
                    active
                      ? 'border-[#c8a15a] text-[#f5eee2]'
                      : 'border-transparent text-[#857b6d] hover:text-[#dfd5c4]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Callsign & Discrete Fullscreen Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setPendingAction(null);
                setNameModalOpen(true);
              }}
              title="Edit Officer Callsign"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border border-[#efe7d8]/20 hover:border-[#c8a15a]/65 bg-[#0e0c0a] font-mono-noir text-[10px] uppercase tracking-[0.18em] text-[#ded4c3] hover:text-[#f5eee2] cursor-pointer transition whitespace-nowrap"
            >
              <Shield className="w-3 h-3 text-[#c8a15a] shrink-0" />
              <span className="truncate max-w-[120px] sm:max-w-none">
                {officerNameConfirmed ? officerName : 'Set Callsign'}
              </span>
            </button>

            <button
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="hidden sm:inline-flex items-center justify-center p-2 rounded-[2px] border border-[#efe7d8]/15 hover:border-[#c8a15a]/60 bg-[#0e0c0a] text-[#9b9080] hover:text-[#f5eee2] cursor-pointer transition"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* ==================== TAB 1: WIDESCREEN CINEMA HERO + ARCHIVE ==================== */}
      {tab === 'cases' && (
        <div className="flex-1 w-full">
          {/* Full-Bleed Cinema Hero */}
          <section className="relative w-full overflow-hidden border-b border-[#efe7d8]/10 min-h-[540px] lg:min-h-[600px] flex items-center bg-[#080706]">
            <div className="absolute inset-0">
              <EvidenceImage
                priority
                wrapperClassName="w-full h-full"
                src={featuredCase.coverImg}
                alt={featuredCase.title}
                className="w-full h-full object-cover object-[72%_center] scale-[1.02]"
              />
              {/* Atmospheric Cinema Scrims: Deep Obsidian Left Stack Blending Smoothly Into Photograph */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#080706] via-[#080706]/86 to-[#080706]/15" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080706] via-transparent to-[#080706]/55" />
              <div className="absolute inset-0 cid-film-grain" />
            </div>

            <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-10 py-10 sm:py-14">
              <div className="max-w-xl space-y-5">
                <div className="font-mono-noir text-[10px] tracking-[0.26em] uppercase text-[#c8a15a]">
                  CASE 01 &nbsp;·&nbsp; FIR 0418/2026 &nbsp;·&nbsp; BHOR GHAT, {featuredCase.date}
                </div>

                <div>
                  <h2 className="font-serif-noir text-5xl sm:text-7xl font-normal tracking-[-0.015em] text-[#f5eee2] leading-[0.95]">
                    Carriage No. 4
                  </h2>
                  <div className="font-serif-noir italic text-2xl sm:text-3xl text-[#c8a15a]/90 mt-1.5">
                    — The Monsoon Express
                  </div>
                </div>

                <p className="text-sm sm:text-[15px] text-[#c8bfb0] leading-relaxed max-w-lg">
                  A pharma whistleblower lies dead inside a First AC coupé bolted from within. Sweep 365nm blacklight, lift latent ridges, break suspect alibis, and prosecute the conspiracy in Sessions Court.
                </p>

                {/* Minimalist Architectural Protocol Selector */}
                <div className="space-y-2 pt-1">
                  <div className="font-mono-noir text-[10px] uppercase tracking-[0.24em] text-[#857b6d]">
                    Investigation Protocol
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      onClick={() => setDifficultyMode('inspector')}
                      className={`p-3.5 rounded-[2px] border text-left transition cursor-pointer bg-[#100e0c]/90 ${
                        difficultyMode === 'inspector'
                          ? 'border-[#c8a15a]/75 border-l-2 border-l-[#c8a15a] text-[#f5eee2]'
                          : 'border-[#efe7d8]/12 text-[#8d8375] hover:border-[#efe7d8]/28 hover:text-[#dfd5c4]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono-noir text-[11px] tracking-wider uppercase">
                        <span className="font-semibold">Inspector</span>
                        <span className="text-[9.5px] text-[#b4aa9a]">GUIDED</span>
                      </div>
                      <p className="text-[11px] text-[#9b9080] mt-1 leading-snug">
                        Guided terminal lookups, phone date hints &amp; lens notes.
                      </p>
                    </button>

                    <button
                      onClick={() => setDifficultyMode('hardcore')}
                      className={`p-3.5 rounded-[2px] border text-left transition cursor-pointer bg-[#100e0c]/90 ${
                        difficultyMode === 'hardcore'
                          ? 'border-[#c8a15a]/75 border-l-2 border-l-[#c8a15a] text-[#f5eee2]'
                          : 'border-[#efe7d8]/12 text-[#8d8375] hover:border-[#efe7d8]/28 hover:text-[#dfd5c4]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono-noir text-[11px] tracking-wider uppercase">
                        <span className="font-semibold">Special Crime</span>
                        <span className="text-[9.5px] text-[#c8a15a]">HARDCORE</span>
                      </div>
                      <p className="text-[11px] text-[#9b9080] mt-1 leading-snug">
                        Manual Vahan queries, manual dusting &amp; blank Charge Sheet.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Primary & Secondary Action Row */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={handleEnter}
                    className="inline-flex items-center gap-2.5 px-8 py-4 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] text-[#090806] font-mono-noir text-[11px] font-semibold tracking-[0.24em] uppercase cursor-pointer transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-[#090806] text-[#090806]" />
                    <span>{clueCount > 0 ? 'Resume Investigation' : 'Open Case File'}</span>
                  </button>

                  <button
                    onClick={() => setTab('squad')}
                    className="inline-flex items-center gap-2 px-6 py-4 rounded-[2px] border border-[#efe7d8]/25 hover:border-[#c8a15a]/70 bg-[#080706]/65 text-[#ece3d4] font-mono-noir text-[11px] tracking-[0.2em] uppercase cursor-pointer transition"
                  >
                    <Users className="w-3.5 h-3.5 text-[#c8a15a]" />
                    <span>{warRoomStatus === 'connected' ? `Squad ${squadCode}` : 'Squad Co-Op'}</span>
                  </button>
                </div>

                {/* Clean Editorial Spec Strip (Single Unbroken Line on Desktop) */}
                <div className="pt-4 border-t border-[#efe7d8]/12 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1.5 font-mono-noir text-[10px] tracking-[0.14em] uppercase text-[#948a7b] sm:whitespace-nowrap">
                  <span>5 Forensic Labs</span>
                  <span>·</span>
                  <span>1–4 Player War Room</span>
                  <span>·</span>
                  <span>Sessions Trial</span>
                  <span>·</span>
                  <span>
                    {warRoomStatus === 'connected'
                      ? `Squad ${squadCode} (${warRoomMembers.length}/4)`
                      : clueCount > 0
                        ? `${clueCount} Clues Saved`
                        : 'No Login'}
                  </span>
                  {caseSolved && finalGrade && (
                    <>
                      <span>·</span>
                      <span className="text-[#c8a15a]">Convicted · Grade {finalGrade}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Below-the-Fold Archival Showcase & Season Drawer */}
          <div className="max-w-7xl w-full mx-auto px-5 sm:px-10 py-10 space-y-12">
            {/* The Investigation — 3 Wide Photographic Plates */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-mono-noir text-[11px] uppercase tracking-[0.24em] text-[#c8a15a]">
                  The Investigation — Archival Forensic Suite
                </h3>
                <span className="font-mono-noir text-[10px] uppercase tracking-[0.2em] text-[#7e7466]">
                  Real-Time 3D Desk · Rust/WASM Forensics
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    img: '/evidence/thumb/e09_uv_tray_ambient.webp',
                    eyebrow: '01 · Forensic Workbench',
                    title: '365nm Blacklight & Ridge Lift',
                    desc: 'Sweep ultraviolet trace over the stainless carafe, dust brass locks, and isolate train horn spectrograms.',
                  },
                  {
                    img: '/evidence/thumb/e13_monkey_hill_night.webp',
                    eyebrow: '02 · Darkroom & Digital Ops',
                    title: 'Rust/WASM Negative Recovery',
                    desc: 'Pull night culvert stills out of crushing darkness and bypass seized suspect passcodes.',
                  },
                  {
                    img: '/evidence/thumb/cctv_e21_csmt.webp',
                    eyebrow: '03 · Interrogation & Trial',
                    title: 'Break Alibis in Sessions Court',
                    desc: 'Confront five passengers with time-stamped CCTV and overcome Defense Counsel objections.',
                  },
                ].map((card) => (
                  <div
                    key={card.eyebrow}
                    className="rounded-[2px] overflow-hidden bg-[#0e0c0a] border border-[#efe7d8]/12"
                  >
                    <div className="h-36 relative overflow-hidden">
                      <EvidenceImage
                        wrapperClassName="w-full h-full"
                        src={card.img}
                        alt={card.title}
                        className="w-full h-full object-cover saturate-75 contrast-110 brightness-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0e0c0a] via-transparent to-transparent" />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="font-mono-noir text-[10px] uppercase tracking-[0.2em] text-[#c8a15a]">
                        {card.eyebrow}
                      </div>
                      <div className="font-serif-noir text-xl text-[#f2eadc]">{card.title}</div>
                      <p className="text-xs text-[#a89e8e] leading-relaxed">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Season 1 Case Archive */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-mono-noir text-[11px] uppercase tracking-[0.24em] text-[#857b6d]">
                  Season 01 Case Archive — The Monsoon Syndicate
                </h3>
                {lockedNotice && (
                  <span className="font-mono-noir text-[11px] text-[#c8a15a]">{lockedNotice}</span>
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
                    className="group text-left rounded-[2px] overflow-hidden bg-[#0e0c0a] border border-[#efe7d8]/12 hover:border-[#c8a15a]/45 transition cursor-pointer"
                  >
                    <div className="h-32 relative overflow-hidden">
                      <EvidenceImage
                        wrapperClassName="w-full h-full"
                        src={c.coverImg}
                        alt={c.title}
                        className="w-full h-full object-cover grayscale brightness-50 group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0e0c0a] via-transparent to-transparent" />
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-[2px] bg-[#080706]/85 border border-[#efe7d8]/15 font-mono-noir text-[9px] uppercase tracking-wider text-[#b5ab9a] flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-[#c8a15a]" />
                        <span>SEALED</span>
                      </div>
                    </div>
                    <div className="p-4 space-y-1">
                      <div className="font-mono-noir text-[9.5px] tracking-[0.2em] uppercase text-[#c8a15a]/85">
                        {c.caseNumber}
                      </div>
                      <div className="font-serif-noir text-lg text-[#f2eadc]">{c.title}</div>
                      <p className="text-xs text-[#857b6d] line-clamp-2">{c.hook}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ==================== NON-HERO TABS CONTAINER ==================== */}
      {tab !== 'cases' && (
        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {/* ==================== TAB 2: LIVE SERVER 4-PILLAR STANDINGS ==================== */}
          {tab === 'leaderboards' && (
            <div className="rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-5 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#efe7d8]/12 pb-5">
                <div>
                  <div className="font-mono-noir text-[10px] uppercase tracking-[0.24em] text-[#c8a15a]">
                    {serverOnline ? 'BUREAU STANDINGS · SYNCHRONIZED' : 'LOCAL STANDINGS · OFFLINE'}
                  </div>
                  <h2 className="font-serif-noir text-3xl text-[#f5eee2] mt-1">
                    Global &amp; Bureau Standings — Case 01
                  </h2>
                  <p className="text-xs text-[#948a7b] mt-1">
                    Multi-pillar archival ranking separating first-try forensic convictions from speedruns.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#857b6d] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={lbSearch}
                      onChange={(e) => setLbSearch(e.target.value)}
                      placeholder="Search officer or squad..."
                      className="pl-8 pr-3 py-2 rounded-[2px] bg-[#080706] border border-[#efe7d8]/20 focus:border-[#c8a15a] font-mono-noir text-[11px] text-[#f2eadc] placeholder:text-[#6f6659] focus:outline-none w-60"
                    />
                  </div>
                  <button
                    onClick={handleRefreshLeaderboard}
                    disabled={lbRefreshing}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] bg-[#14110e] hover:bg-[#1c1813] border border-[#efe7d8]/20 hover:border-[#c8a15a]/60 font-mono-noir text-[10px] uppercase tracking-wider text-[#e7dfd2] cursor-pointer transition"
                  >
                    <RefreshCw className={`w-3 h-3 text-[#c8a15a] ${lbRefreshing ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 border-b border-[#efe7d8]/10 font-mono-noir text-[10px] uppercase tracking-[0.18em]">
                {[
                  { id: 'first-try' as const, label: 'First-Try Convictions' },
                  { id: 'cold-logic' as const, label: 'Cold Logic (Resources)' },
                  { id: 'hardcore-speed' as const, label: 'Hardcore Speed' },
                  { id: 'squad' as const, label: 'Squad Co-Op' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPillar(p.id)}
                    className={`pb-2.5 border-b outline-none focus:outline-none focus-visible:bg-[#c8a15a]/10 cursor-pointer transition ${
                      pillar === p.id
                        ? 'border-[#c8a15a] text-[#f5eee2]'
                        : 'border-transparent text-[#857b6d] hover:text-[#dfd5c4]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono-noir text-xs">
                  <thead className="text-[10px] uppercase tracking-[0.18em] text-[#857b6d] border-b border-[#efe7d8]/12">
                    <tr>
                      <th className="py-3 pr-4">#</th>
                      <th className="py-3 pr-4">Officer / Squad</th>
                      <th className="py-3 pr-4">Protocol</th>
                      <th className="py-3 pr-4">Grade</th>
                      <th className="py-3 pr-4">Credibility</th>
                      <th className="py-3 pr-4">Resources Left</th>
                      <th className="py-3 pr-4">Time</th>
                      <th className="py-3">First Try</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efe7d8]/10">
                    {sortedRuns.map((r, i) => {
                      const isMine =
                        playerRuns.some((pr) => pr.id === r.id) ||
                        r.officerName.toLowerCase() === officerName.trim().toLowerCase();
                      return (
                        <tr
                          key={r.id}
                          className={isMine ? 'bg-[#c8a15a]/10 text-[#f5eee2]' : 'text-[#c8bfb0]'}
                        >
                          <td className="py-3.5 pr-4 font-semibold text-[#c8a15a]">{i + 1}</td>
                          <td className="py-3.5 pr-4">
                            <div className="font-semibold flex items-center gap-2 text-[#f2eadc]">
                              <span>{r.officerName}</span>
                              {isMine && (
                                <span className="px-1.5 py-0.5 rounded-[2px] border border-[#c8a15a]/50 text-[9px] text-[#c8a15a] uppercase tracking-wider">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#857b6d] mt-0.5">
                              {r.rank} {r.squadCode ? `· Squad ${r.squadCode}` : ''}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 uppercase text-[10px] tracking-wider">
                            <span
                              className={`px-2 py-0.5 rounded-[2px] border ${
                                r.mode === 'hardcore'
                                  ? 'border-[#c8a15a]/45 text-[#c8a15a]'
                                  : 'border-[#efe7d8]/20 text-[#b4aa9a]'
                              }`}
                            >
                              {r.mode}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 font-semibold text-[#c8a15a]">{r.grade}</td>
                          <td className="py-3.5 pr-4">{r.credibility}%</td>
                          <td className="py-3.5 pr-4">{r.resourcesSaved}/7</td>
                          <td className="py-3.5 pr-4">{formatDuration(r.elapsedSeconds)}</td>
                          <td className="py-3.5">
                            {r.firstTry ? (
                              <span className="text-[#e8dcc8]">YES</span>
                            ) : (
                              <span className="text-[#6b6257]">NO</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {sortedRuns.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-[#857b6d]">
                          No verified conviction records logged yet.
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
              <div className="rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex flex-col gap-1 font-mono-noir text-[10px] uppercase tracking-wider text-[#857b6d]">
                    <span>Your Officer Name (Squad &amp; Standings)</span>
                    <input
                      type="text"
                      value={officerName}
                      onChange={(e) => setOfficerName(e.target.value)}
                      placeholder="Insp. A. Kulkarni"
                      className="px-3 py-2 rounded-[2px] bg-[#080706] border border-[#efe7d8]/20 focus:border-[#c8a15a] text-sm text-[#f2eadc] focus:outline-none w-56"
                    />
                  </label>

                  <label className="flex flex-col gap-1 font-mono-noir text-[10px] uppercase tracking-wider text-[#857b6d]">
                    <span>Assigned Squad Desk Role</span>
                    <select
                      value={officerRole}
                      onChange={(e) => setOfficerRole(e.target.value as SquadRole)}
                      className="px-3 py-2 rounded-[2px] bg-[#080706] border border-[#efe7d8]/20 focus:border-[#c8a15a] text-sm text-[#f2eadc] focus:outline-none"
                    >
                      {SQUAD_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="font-mono-noir text-[10px] uppercase tracking-[0.2em]">
                  {warRoomStatus === 'connected' ? (
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[2px] border border-[#c8a15a]/55 bg-[#15120e] text-[#c8a15a]">
                      <span className="inline-block w-1.5 h-1.5 bg-[#c8a15a]" />
                      <span>LIVE ROOM · {squadCode}</span>
                    </span>
                  ) : warRoomStatus === 'connecting' ? (
                    <span className="px-3 py-1.5 rounded-[2px] border border-[#c8a15a]/40 bg-[#14110e] text-[#ded4c3]">
                      CONNECTING TO WAR ROOM...
                    </span>
                  ) : (
                    <span className="text-[#857b6d]">
                      NOT HOSTED — CREATE OR COPY TO OPEN ROOM
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT: HOST OR JOIN BY CODE */}
                <div className="lg:col-span-6 space-y-5">
                  {/* SECTION A: HOST A SQUAD */}
                  <div className="rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-5 space-y-4">
                    <div>
                      <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-[#c8a15a]">
                        Option A · Host Live 2–4 Player Squad
                      </div>
                      <h2 className="font-serif-noir text-2xl text-[#f5eee2] mt-0.5">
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
                        className="px-3.5 py-2.5 rounded-[2px] bg-[#080706] border border-[#c8a15a]/45 font-mono-noir text-lg font-semibold tracking-[0.2em] text-[#c8a15a] uppercase w-40 focus:outline-none"
                      />
                      <button
                        onClick={() => void handleCreateLiveSquad(false)}
                        disabled={squadBusy}
                        className="px-5 py-3 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] font-mono-noir text-[11px] uppercase tracking-[0.16em] text-[#090806] font-semibold cursor-pointer transition"
                      >
                        {warRoomStatus === 'connected' ? 'Re-Host Room' : 'Create Live Squad'}
                      </button>
                      <button
                        onClick={() => void handleCreateLiveSquad(true)}
                        disabled={squadBusy}
                        title="Generate & Host Fresh Code"
                        className="p-3 rounded-[2px] bg-[#14110e] hover:bg-[#1c1813] border border-[#efe7d8]/20 text-[#ded4c3] cursor-pointer transition"
                      >
                        <RefreshCw className="w-4 h-4 text-[#c8a15a]" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => void handleCopy('code')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-[#080706] hover:bg-[#14110e] border border-[#efe7d8]/20 font-mono-noir text-[10.5px] uppercase tracking-[0.14em] text-[#ded4c3] cursor-pointer transition"
                      >
                        {copiedFlag === 'code' ? (
                          <Check className="w-3.5 h-3.5 text-[#c8a15a]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#c8a15a]" />
                        )}
                        <span>{copiedFlag === 'code' ? 'Code Copied' : 'Copy Code'}</span>
                      </button>

                      <button
                        onClick={() => void handleCopy('link')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-[#080706] hover:bg-[#14110e] border border-[#efe7d8]/20 font-mono-noir text-[10.5px] uppercase tracking-[0.14em] text-[#c8a15a] cursor-pointer transition"
                      >
                        {copiedFlag === 'link' ? (
                          <Check className="w-3.5 h-3.5 text-[#c8a15a]" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5 text-[#c8a15a]" />
                        )}
                        <span>
                          {copiedFlag === 'link' ? 'Invite URL Copied' : 'Copy Partner Invite Link'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* SECTION B: PASTE FRIEND'S CODE & CHECK OUT BEFORE JOINING */}
                  <div className="rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-5 space-y-4">
                    <div>
                      <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-[#c8a15a]">
                        Option B · Join Partner’s Squad
                      </div>
                      <h2 className="font-serif-noir text-2xl text-[#f5eee2] mt-0.5">
                        Paste Squad Code &amp; Check Room
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                        placeholder="Paste code (e.g. SCB-4819)"
                        className="flex-1 min-w-[180px] px-3.5 py-2 rounded-[2px] bg-[#080706] border border-[#efe7d8]/20 focus:border-[#c8a15a] font-mono-noir text-sm tracking-[0.16em] text-[#f2eadc] uppercase placeholder:tracking-normal placeholder:normal-case placeholder:text-[#6f6659] focus:outline-none"
                      />
                      <button
                        onClick={() => void handleCheckSquad()}
                        disabled={squadBusy}
                        className="px-3.5 py-2.5 rounded-[2px] bg-[#14110e] hover:bg-[#1c1813] border border-[#efe7d8]/20 font-mono-noir text-[11px] uppercase tracking-wider text-[#ded4c3] cursor-pointer transition"
                      >
                        Check Code
                      </button>
                      <button
                        onClick={() => void handleJoinSquad()}
                        disabled={squadBusy}
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] font-mono-noir text-[11px] uppercase tracking-wider text-[#090806] font-semibold cursor-pointer transition"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Join</span>
                      </button>
                    </div>

                    {/* Verified Partner Room Preview Card */}
                    {joinPreview && (
                      <div className="p-3.5 rounded-[2px] bg-[#14110e] border-l-2 border-l-[#c8a15a] border border-[#efe7d8]/15 space-y-2 text-xs font-mono-noir">
                        <div className="flex items-center justify-between">
                          <span className="text-[#c8a15a] font-semibold">
                            ROOM {joinPreview.code} VERIFIED
                          </span>
                          <span className="text-[#ded4c3]">
                            {joinPreview.memberCount}/{joinPreview.maxMembers} Officers Online
                          </span>
                        </div>
                        <div className="text-[#948a7b] text-[11px]">
                          Host: <strong className="text-[#f2eadc]">{joinPreview.hostName}</strong> · Protocol:{' '}
                          <strong className="text-[#c8a15a]">{joinPreview.difficultyMode.toUpperCase()}</strong>
                        </div>
                        <button
                          onClick={() => void handleJoinSquad()}
                          className="w-full py-2.5 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] text-[#090806] font-semibold uppercase tracking-wider cursor-pointer transition"
                        >
                          Confirm &amp; Enter Squad {joinPreview.code}
                        </button>
                      </div>
                    )}

                    {squadFeedback && (
                      <div
                        className={`p-3 rounded-[2px] border text-xs font-mono-noir ${
                          squadFeedback.kind === 'err'
                            ? 'bg-[#1a0d0c] border-[#8b2c24]/60 text-[#e0a29a]'
                            : squadFeedback.kind === 'ok'
                              ? 'bg-[#14110e] border-[#c8a15a]/50 text-[#e7dfd2]'
                              : 'bg-[#080706] border-[#efe7d8]/15 text-[#948a7b]'
                        }`}
                      >
                        {squadFeedback.text}
                      </div>
                    )}
                  </div>

                  {/* Anti-Spoiler Per-Squad Micro-Seed */}
                  <div className="rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-4 space-y-2.5 font-mono-noir text-xs">
                    <div className="text-[10px] uppercase tracking-[0.2em] text-[#c8a15a]">
                      Deterministic Anti-Spoiler Seed · {squadCode}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px] bg-[#080706] border border-[#efe7d8]/10 p-3 rounded-[2px]">
                      <div>
                        <div className="text-[#857b6d] text-[10px]">AUDIO NOTCH</div>
                        <div className="text-[#f2eadc] font-semibold mt-0.5">{microSeed.notchFrequencyHz} Hz</div>
                      </div>
                      <div>
                        <div className="text-[#857b6d] text-[10px]">FASTAG DELTA</div>
                        <div className="text-[#f2eadc] font-semibold mt-0.5">+{microSeed.fastagSecondOffset}s</div>
                      </div>
                      <div>
                        <div className="text-[#857b6d] text-[10px]">PIN OFFSET</div>
                        <div className="text-[#c8a15a] font-semibold mt-0.5">+{microSeed.pinDayShift}d</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT: REAL-TIME 4-SEAT ROSTER + LIVE SQUAD CHAT + LAUNCH */}
                <div className="lg:col-span-6 rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-[#c8a15a]">
                          Live War Room Seats ({warRoomStatus === 'connected' ? warRoomMembers.length : 1}/4)
                        </div>
                        <h3 className="font-serif-noir text-2xl text-[#f5eee2]">
                          Active Squad Roster
                        </h3>
                      </div>

                      {warRoomStatus === 'connected' && (
                        <button
                          onClick={() => {
                            disconnectFromSquad();
                            setSquadFeedback({ kind: 'info', text: 'Disconnected from live squad.' });
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#1a0d0c] hover:bg-[#261210] border border-[#8b2c24]/60 font-mono-noir text-[10px] uppercase text-[#e0a29a] cursor-pointer transition"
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
                              className="p-3 rounded-[2px] border border-dashed border-[#efe7d8]/12 bg-[#080706] font-mono-noir text-xs text-[#6f6659]"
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
                            className="p-3 rounded-[2px] border border-[#c8a15a]/45 border-l-2 border-l-[#c8a15a] bg-[#14110e] font-mono-noir text-xs text-[#f2eadc]"
                          >
                            <div className="flex items-center justify-between text-[10px] uppercase text-[#c8a15a]">
                              <span>{realMember.role}</span>
                              <div className="flex gap-1">
                                {realMember.isHost && (
                                  <span className="px-1.5 rounded-[2px] border border-[#c8a15a]/40 text-[#c8a15a]">
                                    HOST
                                  </span>
                                )}
                                {isSelf && (
                                  <span className="px-1.5 rounded-[2px] border border-[#efe7d8]/25 text-[#e7dfd2]">
                                    YOU
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="mt-1 font-semibold flex items-center gap-1.5">
                              <span className="inline-block w-1.5 h-1.5 bg-[#c8a15a] shrink-0" />
                              <span className="truncate">{realMember.officerName}</span>
                            </div>
                            <div className="text-[10px] text-[#857b6d] mt-0.5">
                              {realMember.station}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Live Squad Comms Chat */}
                    <div className="rounded-[2px] bg-[#080706] border border-[#efe7d8]/12 flex flex-col h-52 overflow-hidden">
                      <div className="px-3 py-2 border-b border-[#efe7d8]/10 font-mono-noir text-[10px] uppercase tracking-wider text-[#857b6d] flex justify-between">
                        <span>Encrypted Squad Comms</span>
                        <span className={warRoomStatus === 'connected' ? 'text-[#c8a15a]' : ''}>
                          {warRoomStatus === 'connected' ? 'REAL-TIME SYNC ON' : 'OFFLINE'}
                        </span>
                      </div>
                      <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                        {warRoomChat.length === 0 ? (
                          <div className="text-[#6f6659] font-mono-noir text-[11px]">
                            Create a Live Squad or Join with a partner’s code to exchange real-time leads, clues, and corkboard pins.
                          </div>
                        ) : (
                          warRoomChat.map((m) => (
                            <div
                              key={m.id}
                              className={
                                m.isSystem ? 'text-[#c8a15a]/90 font-mono-noir text-[11px]' : 'text-[#ded4c3]'
                              }
                            >
                              {!m.isSystem && (
                                <span className="font-mono-noir text-[11px] font-semibold text-[#c8a15a] mr-1.5">
                                  [{m.time}] {m.officerName}:
                                </span>
                              )}
                              <span>{m.text}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <form onSubmit={handleSendChat} className="p-2 border-t border-[#efe7d8]/10 flex gap-2">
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
                          className="flex-1 px-2.5 py-1.5 rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 focus:border-[#c8a15a] text-xs text-[#f2eadc] focus:outline-none disabled:opacity-50"
                        />
                        <button
                          type="submit"
                          disabled={warRoomStatus !== 'connected' || !chatInput.trim()}
                          className="px-3 py-1.5 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] disabled:opacity-35 text-[#090806] cursor-pointer transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Launch Into Office CTA */}
                  <button
                    onClick={handleLaunchSquad}
                    className="w-full py-3.5 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] text-[#090806] font-mono-noir text-xs tracking-[0.2em] uppercase font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-[#090806] text-[#090806]" />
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
            <div className="rounded-[2px] bg-[#0e0c0a] border border-[#efe7d8]/15 p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#efe7d8]/12 pb-5">
                <div>
                  <div className="font-mono-noir text-[10px] uppercase tracking-[0.22em] text-[#c8a15a]">
                    Maharashtra State CID Personnel File · ID {playerId}
                  </div>
                  <h2 className="font-serif-noir text-3xl text-[#f5eee2] mt-1">{rank}</h2>
                </div>
                <label className="flex items-center gap-2.5 font-mono-noir text-xs">
                  <span className="text-[#857b6d] uppercase tracking-wider">Callsign:</span>
                  <input
                    type="text"
                    value={officerName}
                    onChange={(e) => setOfficerName(e.target.value)}
                    className="px-3 py-2 rounded-[2px] bg-[#080706] border border-[#efe7d8]/20 focus:border-[#c8a15a] text-[#f2eadc] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-noir">
                <div className="p-4 rounded-[2px] bg-[#080706] border border-[#efe7d8]/12">
                  <div className="text-[10px] text-[#857b6d] uppercase tracking-wider">Cases Solved</div>
                  <div className="text-2xl font-semibold text-[#c8a15a] mt-1">{playerRuns.length}</div>
                </div>
                <div className="p-4 rounded-[2px] bg-[#080706] border border-[#efe7d8]/12">
                  <div className="text-[10px] text-[#857b6d] uppercase tracking-wider">Best Credibility</div>
                  <div className="text-2xl font-semibold text-[#f2eadc] mt-1">{bestCred}%</div>
                </div>
                <div className="p-4 rounded-[2px] bg-[#080706] border border-[#efe7d8]/12">
                  <div className="text-[10px] text-[#857b6d] uppercase tracking-wider">Active Clues</div>
                  <div className="text-2xl font-semibold text-[#f2eadc] mt-1">{clueCount}</div>
                </div>
                <div className="p-4 rounded-[2px] bg-[#080706] border border-[#efe7d8]/12">
                  <div className="text-[10px] text-[#857b6d] uppercase tracking-wider">Case 01 Status</div>
                  <div className="text-2xl font-semibold text-[#c8a15a] mt-1">
                    {caseSolved && finalGrade ? `Grade ${finalGrade}` : 'Active'}
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#948a7b]">
                {playerRuns.length === 0
                  ? 'Complete Case 01 (Carriage No. 4) to submit your verified conviction onto your Service Record & Live Global Standings.'
                  : `Latest verified conviction recorded on ${playerRuns[0].completedAt} (${playerRuns[0].mode.toUpperCase()} Mode, Grade ${playerRuns[0].grade}).`}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
