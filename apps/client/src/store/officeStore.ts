import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  warRoomClient,
  type SquadChatMessage,
  type SquadMember,
  type SquadRole,
  type WarRoomStatus,
} from '../network/warRoomClient';

export type StationId =
  | 'overview'
  | 'dossier'
  | 'corkboard'
  | 'terminal'
  | 'phone'
  | 'window';

export type QualityTier = 'ultra' | 'balanced' | 'efficiency';

export type ExhibitId =
  | 'E-01'
  | 'E-02'
  | 'E-03'
  | 'E-04'
  | 'E-05'
  | 'E-05B'
  | 'E-06'
  | 'E-12'
  | 'E-07'
  | 'E-08'
  | 'E-09'
  | 'E-10'
  | 'E-11'
  | 'E-13'
  | 'E-14'
  | 'E-15'
  | 'E-16'
  | 'E-18'
  | 'E-19'
  | 'E-20'
  | 'E-21'
  | 'E-22'
  | 'E-23'
  | 'E-24'
  | 'E-25'
  | 'E-26'
  | 'E-27'
  | 'E-28'
  | 'INF-01'
  | 'INF-02'
  | 'INT-01'
  | 'INT-02'
  | 'INT-03';

export type DifficultyMode = 'inspector' | 'hardcore';
export type SubpoenaTargetId = 'suresh-upi' | 'khalapur-fastag' | 'nikhil-cash';
export type InformantId = 'railway-union' | 'pharma-reporter';

export interface LeaderboardRun {
  id: string;
  officerName: string;
  rank: string;
  mode: DifficultyMode;
  grade: 'S' | 'A' | 'B';
  credibility: number;
  resourcesSaved: number;
  elapsedSeconds: number;
  firstTry: boolean;
  squadCode?: string;
  completedAt: string;
}

export interface ActBanner {
  act: string;
  title: string;
  subtitle: string;
}

export type ForensicToolId = 'magnifier' | 'uv' | 'fingerprint' | 'darkroom' | 'audio';

export type BoardStringColor = 'red' | 'blue' | 'amber' | 'green';

export interface BoardCard {
  id: string;
  kind: 'polaroid' | 'map' | 'sticky' | 'clue';
  title: string;
  subtitle?: string;
  body?: string;
  scene?: 'victim' | 'karjat' | 'coach' | 'fire' | 'culvert';
  x: number;
  y: number;
  rot: number;
  pinColor: string;
  editable?: boolean;
}

export interface BoardString {
  id: string;
  fromId: string;
  toId: string;
  color: BoardStringColor;
}

export interface DiscoveredClue {
  id: string;
  exhibitId: ExhibitId;
  title: string;
  detail: string;
}

export interface AudioMix {
  master: number;
  rain: number;
  thunder: number;
  clock: number;
  hum: number;
}

export interface TelemetryStats {
  fps: number;
  triangles: number;
  drawCalls: number;
}

interface OfficeState {
  enteredOffice: boolean;
  activeStation: StationId;
  hoveredProp: string | null;
  qualityTier: QualityTier;
  lampOn: boolean;
  phoneRinging: boolean;
  handbookOpen: boolean;
  showTelemetry: boolean;
  audioMuted: boolean;
  audioMix: AudioMix;
  lightningPulseId: number;
  telemetry: TelemetryStats;

  // Interactive camera inspection zoom & pan (reset automatically per station)
  zoomLevel: number;
  panX: number;
  panY: number;

  // Step 2: Tactile Paper & Physical Prop Workbench state
  workbenchOpen: boolean;
  activeExhibitId: ExhibitId;
  discoveredClues: Record<string, DiscoveredClue>;
  diarySolved: boolean;
  notepadRubbed: boolean;

  // Step 3: Forensic Hardware Suite state
  forensicsOpen: boolean;
  activeForensicTool: ForensicToolId;

  // Step 4: Interactive Evidence Corkboard state
  corkboardOpen: boolean;
  boardCards: BoardCard[];
  boardStrings: BoardString[];

  // Step 5: Digital Forensics (Seized Smartphone & Bureau CCTNS Terminal + Reactive World)
  phoneOpen: boolean;
  phoneUnlocked: boolean;
  terminalOpen: boolean;
  subpoenasRemaining: number;
  fslOrdersRemaining: number;
  unlockedSubpoenas: Record<string, boolean>;
  fslAddendumUnlocked: boolean;
  arjunPostSealed: boolean;
  arjunPostDeleted: boolean;
  breakingBanner: string | null;

  // Step 6: Rotary Landline Dispatch & Scarce Informant Calls
  dispatchOpen: boolean;
  informantCallsRemaining: number;
  completedInformantCalls: Record<string, boolean>;

  // Step 7: Structured Charge Sheet, Mock Trial & Save State
  prosecutionOpen: boolean;
  credibilityScore: number;
  caseSolved: boolean;
  finalGrade: 'S' | 'A' | 'B' | null;

  // Phase A & B: Dual Difficulty, Bureau HQ Lobby, Career & Narrative Timing
  difficultyMode: DifficultyMode;
  officerName: string;
  officerNameConfirmed: boolean;
  squadCode: string;
  hintsUsed: number;
  rejectionCount: number;
  caseElapsedSeconds: number;
  briefingSeen: boolean;
  actBanner: ActBanner | null;
  seenActs: Record<number, boolean>;
  playerRuns: LeaderboardRun[];

  // Phase C: Suspect Interrogation Room, Case Journal & Deduction Verification
  interrogationOpen: boolean;
  journalOpen: boolean;
  voiceEnabled: boolean;
  suspectComposure: Record<string, number>;
  crackedSuspects: Record<string, boolean>;
  verifiedDeductions: Record<string, boolean>;

  // Phase D: Live Multiplayer Identity, Squad War Room & Server Leaderboard
  playerId: string;
  officerRole: SquadRole;
  warRoomStatus: WarRoomStatus;
  warRoomMembers: SquadMember[];
  warRoomChat: SquadChatMessage[];
  squadFeedToast: string | null;
  squadDrawerOpen: boolean;
  unreadSquadChatCount: number;
  incomingChatPopups: SquadChatMessage[];
  globalLeaderboard: LeaderboardRun[];
  serverOnline: boolean;
  pendingInviteCode: string | null;

  enterOffice: () => void;
  setActiveStation: (station: StationId) => void;
  setHoveredProp: (prop: string | null) => void;
  setQualityTier: (tier: QualityTier) => void;
  toggleLamp: () => void;
  setPhoneRinging: (ringing: boolean) => void;
  setHandbookOpen: (open: boolean) => void;
  setShowTelemetry: (show: boolean) => void;
  toggleMute: () => void;
  setAudioMixChannel: (channel: keyof AudioMix, value: number) => void;
  triggerLightning: () => void;
  setTelemetry: (stats: TelemetryStats) => void;
  setZoomLevel: (zoom: number) => void;
  adjustZoom: (delta: number) => void;
  adjustPan: (dx: number, dy: number) => void;
  resetInspectView: () => void;
  setWorkbenchOpen: (open: boolean) => void;
  setActiveExhibitId: (id: ExhibitId) => void;
  recordClue: (clue: DiscoveredClue) => void;
  setDiarySolved: (solved: boolean) => void;
  setNotepadRubbed: (rubbed: boolean) => void;
  setForensicsOpen: (open: boolean) => void;
  setActiveForensicTool: (tool: ForensicToolId) => void;
  openForensicTool: (tool: ForensicToolId) => void;
  setCorkboardOpen: (open: boolean) => void;
  moveBoardCard: (id: string, x: number, y: number) => void;
  addStickyNote: (x: number, y: number) => string;
  updateStickyText: (id: string, text: string) => void;
  removeBoardCard: (id: string) => void;
  addBoardString: (fromId: string, toId: string, color: BoardStringColor) => void;
  removeBoardString: (id: string) => void;
  setPhoneOpen: (open: boolean) => void;
  setPhoneUnlocked: (unlocked: boolean) => void;
  setTerminalOpen: (open: boolean) => void;
  executeSubpoena: (targetId: SubpoenaTargetId) => boolean;
  sealArjunPost: () => void;
  requestFslAddendum: () => boolean;
  dismissBreakingBanner: () => void;
  setDispatchOpen: (open: boolean) => void;
  callInformant: (id: InformantId) => boolean;
  setProsecutionOpen: (open: boolean) => void;
  penalizeCredibility: (amount: number) => void;
  completeCase: (grade: 'S' | 'A' | 'B') => void;
  resetCaseProgress: () => void;
  returnToLobby: () => void;
  setDifficultyMode: (mode: DifficultyMode) => void;
  setOfficerName: (name: string) => void;
  confirmOfficerName: (name: string) => void;
  setSquadCode: (code: string) => void;
  incrementHintsUsed: () => void;
  recordRejection: () => void;
  tickCaseTimer: () => void;
  dismissBriefing: () => void;
  dismissActBanner: () => void;
  setInterrogationOpen: (open: boolean) => void;
  setJournalOpen: (open: boolean) => void;
  toggleVoiceEnabled: () => void;
  damageSuspectComposure: (suspectId: string, amount: number, crackNow?: boolean) => void;
  verifyBoardDeduction: (deductionId: string) => void;
  setOfficerRole: (role: SquadRole) => void;
  setPendingInviteCode: (code: string | null) => void;
  setWarRoomConnection: (status: WarRoomStatus, members?: SquadMember[]) => void;
  setWarRoomChat: (messages: SquadChatMessage[]) => void;
  appendWarRoomChat: (message: SquadChatMessage) => void;
  setSquadFeedToast: (msg: string | null) => void;
  setSquadDrawerOpen: (open: boolean) => void;
  dismissChatPopup: (id: string) => void;
  clearChatPopups: () => void;
  setGlobalLeaderboard: (runs: LeaderboardRun[], online: boolean) => void;
  applyRemoteSnapshot: (snapshot: {
    squadCode: string;
    difficultyMode: DifficultyMode;
    members: SquadMember[];
    chat: SquadChatMessage[];
    sharedState: {
      discoveredClues: Record<string, DiscoveredClue>;
      boardCards: BoardCard[] | null;
      boardStrings: BoardString[] | null;
      crackedSuspects: Record<string, boolean>;
      verifiedDeductions: Record<string, boolean>;
    };
  }) => void;
  applyRemoteClue: (clue: DiscoveredClue, fromOfficer: string) => void;
  applyRemoteBoard: (boardCards: BoardCard[], boardStrings: BoardString[]) => void;
  applyRemoteSuspectCrack: (suspectId: string, fromOfficer: string) => void;
  applyRemoteDeduction: (deductionId: string, fromOfficer: string) => void;
}

const INITIAL_BOARD_CARDS: BoardCard[] = [
  {
    id: 'card-map',
    kind: 'map',
    title: 'CENTRAL RAILWAY · BHOR GHAT SECTION',
    subtitle: '11301-S MONSOON EXP  vs.  MUMBAI–PUNE EXPWY',
    x: 485,
    y: 165,
    rot: -0.8,
    pinColor: '#c92a2a',
  },
  {
    id: 'card-victim',
    kind: 'polaroid',
    title: 'VICTIM: V. DESHMUKH',
    subtitle: 'Coupé F · Watch Stopped 22:11?',
    scene: 'victim',
    x: 75,
    y: 55,
    rot: -3.2,
    pinColor: '#c92a2a',
  },
  {
    id: 'card-karjat',
    kind: 'polaroid',
    title: 'KARJAT PF-2 CANDID',
    subtitle: 'Window Reflection @ 20:57',
    scene: 'karjat',
    x: 75,
    y: 350,
    rot: 2.6,
    pinColor: '#c92a2a',
  },
  {
    id: 'card-coach',
    kind: 'polaroid',
    title: 'COACH H1 SCHEMATIC',
    subtitle: '15 Occupants · Exterior T-Key Cam',
    scene: 'coach',
    x: 1235,
    y: 50,
    rot: 2.2,
    pinColor: '#2563eb',
  },
  {
    id: 'card-fire',
    kind: 'polaroid',
    title: '2004 BHIWANDI FIRE',
    subtitle: 'Deccan Mirror · 19 Nov 2004',
    scene: 'fire',
    x: 1245,
    y: 345,
    rot: -2.4,
    pinColor: '#d97706',
  },
  {
    id: 'card-culvert',
    kind: 'polaroid',
    title: 'MONKEY HILL CULVERT',
    subtitle: '21:58 Drop · MH-12-TR-4489',
    scene: 'culvert',
    x: 965,
    y: 345,
    rot: 1.8,
    pinColor: '#16a34a',
  },
  {
    id: 'sticky-1',
    kind: 'sticky',
    title: 'WHY BOLTED FROM INSIDE?!',
    body: 'WHY BOLTED FROM INSIDE?!',
    x: 345,
    y: 50,
    rot: 3.1,
    pinColor: '#ca8a04',
    editable: true,
  },
  {
    id: 'sticky-2',
    kind: 'sticky',
    title: 'ZERO TOXIN IN MASALA CHAI',
    body: 'ZERO TOXIN IN MASALA CHAI',
    x: 985,
    y: 95,
    rot: -2.8,
    pinColor: '#ca8a04',
    editable: true,
  },
];

const INITIAL_BOARD_STRINGS: BoardString[] = [
  { id: 'str-1', fromId: 'card-victim', toId: 'card-map', color: 'red' },
  { id: 'str-2', fromId: 'card-karjat', toId: 'card-map', color: 'red' },
  { id: 'str-3', fromId: 'card-coach', toId: 'card-map', color: 'blue' },
  { id: 'str-4', fromId: 'card-fire', toId: 'card-victim', color: 'amber' },
];

function detectInitialQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'balanced';
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
  if (isMobile) return 'efficiency';
  const cores = navigator.hardwareConcurrency || 4;
  return cores >= 8 ? 'ultra' : 'balanced';
}

function generateStablePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `CID-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  }
  return `CID-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function generateFreshSquadCode(): string {
  let digits = 4819;
  for (let i = 0; i < 8 && digits === 4819; i++) {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      digits = 1000 + (buf[0] % 9000);
    } else {
      digits = Math.floor(1000 + Math.random() * 9000);
    }
  }
  return `SCB-${digits}`;
}

let boardSyncDebounceTimer: number | null = null;
function scheduleBoardSyncBroadcast(cards: BoardCard[], strings: BoardString[]): void {
  if (!warRoomClient.isConnected() || warRoomClient.isApplyingRemoteSync()) return;
  if (boardSyncDebounceTimer !== null) {
    window.clearTimeout(boardSyncDebounceTimer);
  }
  boardSyncDebounceTimer = window.setTimeout(() => {
    boardSyncDebounceTimer = null;
    warRoomClient.sendBoardSync(cards, strings);
  }, 120);
}

const PERSIST_STORAGE_KEY = 'project-cid-case-0418-v1';

export const useOfficeStore = create<OfficeState>()(
  persist(
    (set) => ({
  enteredOffice: false,
  activeStation: 'overview',
  hoveredProp: null,
  qualityTier: detectInitialQualityTier(),
  lampOn: true,
  phoneRinging: false,
  handbookOpen: false,
  showTelemetry: false,
  audioMuted: false,
  audioMix: {
    master: 0.72,
    rain: 0.78,
    thunder: 0.75,
    clock: 0.42,
    hum: 0.35,
  },
  lightningPulseId: 0,
  telemetry: {
    fps: 60,
    triangles: 0,
    drawCalls: 0,
  },
  zoomLevel: 1.0,
  panX: 0,
  panY: 0,
  workbenchOpen: false,
  activeExhibitId: 'E-01',
  discoveredClues: {},
  diarySolved: false,
  notepadRubbed: false,
  forensicsOpen: false,
  activeForensicTool: 'magnifier',
  corkboardOpen: false,
  boardCards: INITIAL_BOARD_CARDS,
  boardStrings: INITIAL_BOARD_STRINGS,
  phoneOpen: false,
  phoneUnlocked: false,
  terminalOpen: false,
  subpoenasRemaining: 3,
  fslOrdersRemaining: 2,
  unlockedSubpoenas: {},
  fslAddendumUnlocked: false,
  arjunPostSealed: false,
  arjunPostDeleted: false,
  breakingBanner: null,
  dispatchOpen: false,
  informantCallsRemaining: 2,
  completedInformantCalls: {},
  prosecutionOpen: false,
  credibilityScore: 100,
  caseSolved: false,
  finalGrade: null,
  difficultyMode: 'hardcore',
  officerName: 'Insp. A. Kulkarni',
  officerNameConfirmed: false,
  squadCode: generateFreshSquadCode(),
  hintsUsed: 0,
  rejectionCount: 0,
  caseElapsedSeconds: 0,
  briefingSeen: false,
  actBanner: null,
  seenActs: {},
  playerRuns: [],
  interrogationOpen: false,
  journalOpen: false,
  voiceEnabled: true,
  suspectComposure: {
    rohan: 100,
    suresh: 100,
    devendra: 100,
    kavita: 100,
    nikhil: 100,
  },
  crackedSuspects: {},
  verifiedDeductions: {},
  playerId: generateStablePlayerId(),
  officerRole: 'Lead Inspector',
  warRoomStatus: 'offline',
  warRoomMembers: [],
  warRoomChat: [],
  squadFeedToast: null,
  squadDrawerOpen: false,
  unreadSquadChatCount: 0,
  incomingChatPopups: [],
  globalLeaderboard: [],
  serverOnline: false,
  pendingInviteCode: null,

  enterOffice: () => set({ enteredOffice: true }),
  setActiveStation: (station) => set({ activeStation: station, zoomLevel: 1.0, panX: 0, panY: 0 }),
  setHoveredProp: (prop) => set({ hoveredProp: prop }),
  setQualityTier: (tier) => set({ qualityTier: tier }),
  toggleLamp: () => set((s) => ({ lampOn: !s.lampOn })),
  setPhoneRinging: (ringing) => set({ phoneRinging: ringing }),
  setHandbookOpen: (open) => set({ handbookOpen: open }),
  setShowTelemetry: (show) => set({ showTelemetry: show }),
  toggleMute: () => set((s) => ({ audioMuted: !s.audioMuted })),
  setAudioMixChannel: (channel, value) =>
    set((s) => ({
      audioMix: { ...s.audioMix, [channel]: Math.max(0, Math.min(1, value)) },
    })),
  triggerLightning: () => set((s) => ({ lightningPulseId: s.lightningPulseId + 1 })),
  setTelemetry: (stats) => set({ telemetry: stats }),
  setZoomLevel: (zoom) =>
    set((s) => {
      const clamped = Math.max(1.0, Math.min(3.2, zoom));
      return {
        zoomLevel: clamped,
        panX: clamped <= 1.02 ? 0 : s.panX,
        panY: clamped <= 1.02 ? 0 : s.panY,
      };
    }),
  adjustZoom: (delta) =>
    set((s) => {
      const clamped = Math.max(1.0, Math.min(3.2, s.zoomLevel + delta));
      return {
        zoomLevel: clamped,
        panX: clamped <= 1.02 ? 0 : s.panX,
        panY: clamped <= 1.02 ? 0 : s.panY,
      };
    }),
  adjustPan: (dx, dy) =>
    set((s) => {
      const maxPan = 0.42 * (s.zoomLevel - 0.65);
      return {
        panX: Math.max(-maxPan, Math.min(maxPan, s.panX + dx)),
        panY: Math.max(-maxPan, Math.min(maxPan, s.panY + dy)),
      };
    }),
  resetInspectView: () => set({ zoomLevel: 1.0, panX: 0, panY: 0 }),
  setWorkbenchOpen: (open) =>
    set((s) => ({
      workbenchOpen: open,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  setActiveExhibitId: (id) => set({ activeExhibitId: id }),
  recordClue: (clue) =>
    set((s) => {
      if (s.discoveredClues[clue.id]) return s;
      const clueIdx = Object.keys(s.discoveredClues).length;
      const autoCardId = `card-${clue.id}`;
      const alreadyPinned = s.boardCards.some((c) => c.id === autoCardId);
      const col = clueIdx % 6;
      const row = Math.floor(clueIdx / 6);
      const nextCards = alreadyPinned
        ? s.boardCards
        : [
            ...s.boardCards,
            {
              id: autoCardId,
              kind: 'clue' as const,
              title: `${clue.exhibitId} · ${clue.title}`,
              body: clue.detail,
              x: 42 + col * 255 + (row % 2) * 18,
              y: 642 + row * 155,
              rot: (clueIdx % 2 === 0 ? -1 : 1) * 1.4,
              pinColor: '#dc2626',
            },
          ];

      let nextActBanner = s.actBanner;
      const nextSeenActs = { ...s.seenActs };
      if ((clue.id === 'clue-e04-tte' || clue.id === 'clue-e05-back') && !nextSeenActs[2]) {
        nextSeenActs[2] = true;
        nextActBanner = {
          act: 'ACT II',
          title: 'THE CORPORATE HIT TRAP',
          subtitle: 'Rohan Sawant’s alibi holds — follow the Monkey Hill culvert drop.',
        };
      } else if (
        (clue.id === 'clue-e11-spectrogram' || clue.id === 'clue-e23-pantry-alibi') &&
        !nextSeenActs[3]
      ) {
        nextSeenActs[3] = true;
        nextActBanner = {
          act: 'ACT III',
          title: 'THE IMPOSSIBLE TIMELINE',
          subtitle: 'Death struck at 21:42 — while Suresh Pawar was on Pantry CCTV.',
        };
      } else if (clue.id === 'clue-e27-2004-fire' && !nextSeenActs[4]) {
        nextSeenActs[4] = true;
        nextActBanner = {
          act: 'ACT IV',
          title: 'THE GHOST OF BHIWANDI',
          subtitle: 'Eight lives lost on 18 November 2004 return aboard Carriage No. 4.',
        };
      }

      warRoomClient.sendClue(clue);

      return {
        discoveredClues: { ...s.discoveredClues, [clue.id]: clue },
        boardCards: nextCards,
        actBanner: nextActBanner,
        seenActs: nextSeenActs,
      };
    }),
  setDiarySolved: (solved) => set({ diarySolved: solved }),
  setNotepadRubbed: (rubbed) => set({ notepadRubbed: rubbed }),
  setForensicsOpen: (open) =>
    set((s) => ({
      forensicsOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  setActiveForensicTool: (tool) => set({ activeForensicTool: tool }),
  openForensicTool: (tool) =>
    set({
      forensicsOpen: true,
      activeForensicTool: tool,
      workbenchOpen: false,
      corkboardOpen: false,
      phoneOpen: false,
      terminalOpen: false,
      dispatchOpen: false,
      prosecutionOpen: false,
      interrogationOpen: false,
      journalOpen: false,
    }),
  setCorkboardOpen: (open) =>
    set((s) => ({
      corkboardOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  moveBoardCard: (id, x, y) =>
    set((s) => {
      const nextCards = s.boardCards.map((c) => (c.id === id ? { ...c, x, y } : c));
      scheduleBoardSyncBroadcast(nextCards, s.boardStrings);
      return { boardCards: nextCards };
    }),
  addStickyNote: (x, y) => {
    const id = `sticky-${Date.now().toString(36)}`;
    set((s) => {
      const nextCards = [
        ...s.boardCards,
        {
          id,
          kind: 'sticky' as const,
          title: 'NEW LEAD NOTE',
          body: 'Write theory or alibi note...',
          x,
          y,
          rot: (Math.random() - 0.5) * 6,
          pinColor: '#ca8a04',
          editable: true,
        },
      ];
      warRoomClient.sendBoardSync(nextCards, s.boardStrings);
      return { boardCards: nextCards };
    });
    return id;
  },
  updateStickyText: (id, text) =>
    set((s) => {
      const nextCards = s.boardCards.map((c) => (c.id === id ? { ...c, body: text, title: text } : c));
      scheduleBoardSyncBroadcast(nextCards, s.boardStrings);
      return { boardCards: nextCards };
    }),
  removeBoardCard: (id) =>
    set((s) => {
      const nextCards = s.boardCards.filter((c) => c.id !== id);
      const nextStrings = s.boardStrings.filter((st) => st.fromId !== id && st.toId !== id);
      warRoomClient.sendBoardSync(nextCards, nextStrings);
      return { boardCards: nextCards, boardStrings: nextStrings };
    }),
  addBoardString: (fromId, toId, color) =>
    set((s) => {
      if (fromId === toId) return s;
      const dup = s.boardStrings.some(
        (st) =>
          (st.fromId === fromId && st.toId === toId) ||
          (st.fromId === toId && st.toId === fromId)
      );
      if (dup) return s;
      const nextStrings = [
        ...s.boardStrings,
        { id: `str-${Date.now().toString(36)}`, fromId, toId, color },
      ];
      warRoomClient.sendBoardSync(s.boardCards, nextStrings);
      return { boardStrings: nextStrings };
    }),
  removeBoardString: (id) =>
    set((s) => {
      const nextStrings = s.boardStrings.filter((st) => st.id !== id);
      warRoomClient.sendBoardSync(s.boardCards, nextStrings);
      return { boardStrings: nextStrings };
    }),
  setPhoneOpen: (open) =>
    set((s) => ({
      phoneOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  setPhoneUnlocked: (unlocked) => set({ phoneUnlocked: unlocked }),
  setTerminalOpen: (open) =>
    set((s) => ({
      terminalOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  executeSubpoena: (targetId) => {
    let ok = false;
    set((s) => {
      if (s.unlockedSubpoenas[targetId]) {
        ok = true;
        return s;
      }
      if (s.subpoenasRemaining <= 0) {
        ok = false;
        return s;
      }
      ok = true;
      const shouldLeak =
        (targetId === 'suresh-upi' || targetId === 'khalapur-fastag') && !s.arjunPostDeleted;
      const leakMsg = s.arjunPostSealed
        ? 'BUREAU TV BREAKING: Subpoena leak hits VayuGen stock (-11%) — Journalist Arjun Malhotra deletes Monsoon Express thread (YOUR PRINTED EVIDENCE COPY IS SAFELY SEALED).'
        : 'BUREAU TV BREAKING: Subpoena leak hits VayuGen stock (-11%) — Journalist Arjun Malhotra has deleted his live Monsoon Express thread!';
      return {
        subpoenasRemaining: s.subpoenasRemaining - 1,
        unlockedSubpoenas: { ...s.unlockedSubpoenas, [targetId]: true },
        arjunPostDeleted: shouldLeak ? true : s.arjunPostDeleted,
        breakingBanner: shouldLeak ? leakMsg : s.breakingBanner,
      };
    });
    return ok;
  },
  sealArjunPost: () => set({ arjunPostSealed: true }),
  requestFslAddendum: () => {
    let ok = false;
    set((s) => {
      if (s.fslAddendumUnlocked) {
        ok = true;
        return s;
      }
      if (s.fslOrdersRemaining <= 0) {
        ok = false;
        return s;
      }
      ok = true;
      return {
        fslOrdersRemaining: s.fslOrdersRemaining - 1,
        fslAddendumUnlocked: true,
        phoneRinging: true,
        breakingBanner:
          'INCOMING DISPATCH (SASSOON FSL · DR. NAIR): Final toxicology addendum uploaded to Bureau Terminal — ZERO toxin in masala chai.',
      };
    });
    return ok;
  },
  dismissBreakingBanner: () => set({ breakingBanner: null }),
  setDispatchOpen: (open) =>
    set((s) => ({
      dispatchOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  callInformant: (id) => {
    let ok = false;
    set((s) => {
      if (s.completedInformantCalls[id]) {
        ok = true;
        return s;
      }
      if (s.informantCallsRemaining <= 0) {
        ok = false;
        return s;
      }
      ok = true;
      return {
        informantCallsRemaining: s.informantCallsRemaining - 1,
        completedInformantCalls: { ...s.completedInformantCalls, [id]: true },
      };
    });
    return ok;
  },
  setProsecutionOpen: (open) =>
    set((s) => ({
      prosecutionOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  penalizeCredibility: (amount) =>
    set((s) => ({ credibilityScore: Math.max(25, s.credibilityScore - amount) })),
  completeCase: (grade) =>
    set((s) => {
      const rank =
        s.playerRuns.length >= 2
          ? 'ACP Special Crime'
          : s.credibilityScore >= 90
          ? 'Senior PI'
          : 'Inspector';
      const newRun: LeaderboardRun = {
        id: `run-${Date.now().toString(36)}`,
        officerName: s.officerName || 'Insp. A. Kulkarni',
        rank,
        mode: s.difficultyMode,
        grade,
        credibility: s.credibilityScore,
        resourcesSaved:
          s.subpoenasRemaining + s.fslOrdersRemaining + s.informantCallsRemaining,
        elapsedSeconds: s.caseElapsedSeconds,
        firstTry: s.rejectionCount === 0,
        squadCode: s.squadCode,
        completedAt: new Date().toISOString().slice(0, 10),
      };
      return {
        caseSolved: true,
        finalGrade: grade,
        playerRuns: [newRun, ...s.playerRuns.slice(0, 9)],
      };
    }),
  returnToLobby: () =>
    set({
      enteredOffice: false,
      workbenchOpen: false,
      forensicsOpen: false,
      corkboardOpen: false,
      phoneOpen: false,
      terminalOpen: false,
      dispatchOpen: false,
      prosecutionOpen: false,
      handbookOpen: false,
      interrogationOpen: false,
      journalOpen: false,
    }),
  setDifficultyMode: (mode) => {
    warRoomClient.sendDifficulty(mode);
    set({ difficultyMode: mode });
  },
  setOfficerName: (name) =>
    set((s) => ({
      officerName: name,
      officerNameConfirmed:
        s.officerNameConfirmed || (Boolean(name.trim()) && name.trim() !== 'Insp. A. Kulkarni'),
    })),
  confirmOfficerName: (name) =>
    set({
      officerName: name.trim().slice(0, 28) || 'Insp. A. Kulkarni',
      officerNameConfirmed: true,
    }),
  setSquadCode: (code) => set({ squadCode: code.toUpperCase().slice(0, 10) }),
  incrementHintsUsed: () =>
    set((s) => ({
      hintsUsed: s.hintsUsed + 1,
      credibilityScore:
        s.difficultyMode === 'hardcore'
          ? Math.max(25, s.credibilityScore - 5)
          : s.credibilityScore,
    })),
  recordRejection: () =>
    set((s) => ({
      rejectionCount: s.rejectionCount + 1,
      credibilityScore: Math.max(25, s.credibilityScore - 15),
    })),
  tickCaseTimer: () =>
    set((s) =>
      s.enteredOffice && !s.caseSolved
        ? { caseElapsedSeconds: s.caseElapsedSeconds + 1 }
        : s
    ),
  dismissBriefing: () => set({ briefingSeen: true }),
  dismissActBanner: () => set({ actBanner: null }),
  setInterrogationOpen: (open) =>
    set((s) => ({
      interrogationOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      journalOpen: open ? false : s.journalOpen,
    })),
  setJournalOpen: (open) =>
    set((s) => ({
      journalOpen: open,
      workbenchOpen: open ? false : s.workbenchOpen,
      forensicsOpen: open ? false : s.forensicsOpen,
      corkboardOpen: open ? false : s.corkboardOpen,
      phoneOpen: open ? false : s.phoneOpen,
      terminalOpen: open ? false : s.terminalOpen,
      dispatchOpen: open ? false : s.dispatchOpen,
      prosecutionOpen: open ? false : s.prosecutionOpen,
      interrogationOpen: open ? false : s.interrogationOpen,
    })),
  toggleVoiceEnabled: () => set((s) => ({ voiceEnabled: !s.voiceEnabled })),
  damageSuspectComposure: (suspectId, amount, crackNow) =>
    set((s) => {
      const current = s.suspectComposure[suspectId] ?? 100;
      const nextVal = crackNow ? 0 : Math.max(0, Math.min(100, current - amount));
      const crackedNow = crackNow || nextVal === 0;
      if (crackedNow && !s.crackedSuspects[suspectId]) {
        warRoomClient.sendSuspectCrack(suspectId);
      }
      return {
        suspectComposure: { ...s.suspectComposure, [suspectId]: nextVal },
        crackedSuspects: crackedNow
          ? { ...s.crackedSuspects, [suspectId]: true }
          : s.crackedSuspects,
      };
    }),
  verifyBoardDeduction: (deductionId) => {
    warRoomClient.sendDeduction(deductionId);
    set((s) => ({
      verifiedDeductions: { ...s.verifiedDeductions, [deductionId]: true },
    }));
  },
  setOfficerRole: (role) => set({ officerRole: role }),
  setPendingInviteCode: (code) => set({ pendingInviteCode: code }),
  setWarRoomConnection: (status, members) =>
    set((s) => ({
      warRoomStatus: status,
      warRoomMembers: members !== undefined ? members : status === 'offline' ? [] : s.warRoomMembers,
      ...(status === 'offline'
        ? { squadDrawerOpen: false, unreadSquadChatCount: 0, incomingChatPopups: [] }
        : {}),
    })),
  setWarRoomChat: (messages) => set({ warRoomChat: messages }),
  appendWarRoomChat: (message) =>
    set((s) => {
      if (s.warRoomChat.some((m) => m.id === message.id)) return s;
      const isTeammateMessage = !message.isSystem && message.playerId !== s.playerId;
      const nextChat = [...s.warRoomChat.slice(-49), message];
      if (isTeammateMessage && !s.squadDrawerOpen && s.enteredOffice) {
        return {
          warRoomChat: nextChat,
          unreadSquadChatCount: s.unreadSquadChatCount + 1,
          incomingChatPopups: [...s.incomingChatPopups.slice(-2), message],
        };
      }
      if (isTeammateMessage && !s.squadDrawerOpen) {
        return {
          warRoomChat: nextChat,
          unreadSquadChatCount: s.unreadSquadChatCount + 1,
        };
      }
      return { warRoomChat: nextChat };
    }),
  setSquadFeedToast: (msg) => set({ squadFeedToast: msg }),
  setSquadDrawerOpen: (open) =>
    set((s) => ({
      squadDrawerOpen: open,
      unreadSquadChatCount: open ? 0 : s.unreadSquadChatCount,
      incomingChatPopups: open ? [] : s.incomingChatPopups,
    })),
  dismissChatPopup: (id) =>
    set((s) => ({
      incomingChatPopups: s.incomingChatPopups.filter((m) => m.id !== id),
    })),
  clearChatPopups: () => set({ incomingChatPopups: [] }),
  setGlobalLeaderboard: (runs, online) => set({ globalLeaderboard: runs, serverOnline: online }),
  applyRemoteSnapshot: (snapshot) =>
    set((s) => {
      warRoomClient.setApplyingRemoteSync(true);
      try {
        const mergedClues = { ...s.discoveredClues, ...(snapshot.sharedState?.discoveredClues || {}) };
        const mergedCracked = { ...s.crackedSuspects, ...(snapshot.sharedState?.crackedSuspects || {}) };
        const nextComposure = { ...s.suspectComposure };
        Object.keys(mergedCracked).forEach((k) => {
          if (mergedCracked[k]) nextComposure[k] = 0;
        });
        const mergedDeductions = {
          ...s.verifiedDeductions,
          ...(snapshot.sharedState?.verifiedDeductions || {}),
        };
        return {
          squadCode: snapshot.squadCode,
          difficultyMode: snapshot.difficultyMode,
          warRoomMembers: snapshot.members,
          warRoomChat: snapshot.chat,
          discoveredClues: mergedClues,
          boardCards: snapshot.sharedState?.boardCards || s.boardCards,
          boardStrings: snapshot.sharedState?.boardStrings || s.boardStrings,
          crackedSuspects: mergedCracked,
          suspectComposure: nextComposure,
          verifiedDeductions: mergedDeductions,
        };
      } finally {
        warRoomClient.setApplyingRemoteSync(false);
      }
    }),
  applyRemoteClue: (clue, fromOfficer) =>
    set((s) => {
      if (!clue || s.discoveredClues[clue.id]) return s;
      warRoomClient.setApplyingRemoteSync(true);
      try {
        const clueIdx = Object.keys(s.discoveredClues).length;
        const autoCardId = `card-${clue.id}`;
        const alreadyPinned = s.boardCards.some((c) => c.id === autoCardId);
        const col = clueIdx % 6;
        const row = Math.floor(clueIdx / 6);
        const nextCards = alreadyPinned
          ? s.boardCards
          : [
              ...s.boardCards,
              {
                id: autoCardId,
                kind: 'clue' as const,
                title: `${clue.exhibitId} · ${clue.title}`,
                body: clue.detail,
                x: 42 + col * 255 + (row % 2) * 18,
                y: 642 + row * 155,
                rot: (clueIdx % 2 === 0 ? -1 : 1) * 1.4,
                pinColor: '#dc2626',
              },
            ];
        return {
          discoveredClues: { ...s.discoveredClues, [clue.id]: clue },
          boardCards: nextCards,
          squadFeedToast: `${fromOfficer} logged ${clue.exhibitId} · ${clue.title}`,
        };
      } finally {
        warRoomClient.setApplyingRemoteSync(false);
      }
    }),
  applyRemoteBoard: (boardCards, boardStrings) =>
    set(() => {
      warRoomClient.setApplyingRemoteSync(true);
      try {
        return { boardCards, boardStrings };
      } finally {
        warRoomClient.setApplyingRemoteSync(false);
      }
    }),
  applyRemoteSuspectCrack: (suspectId, fromOfficer) =>
    set((s) => {
      warRoomClient.setApplyingRemoteSync(true);
      try {
        return {
          crackedSuspects: { ...s.crackedSuspects, [suspectId]: true },
          suspectComposure: { ...s.suspectComposure, [suspectId]: 0 },
          squadFeedToast: `${fromOfficer} cracked suspect ${suspectId.toUpperCase()} in Room 02!`,
        };
      } finally {
        warRoomClient.setApplyingRemoteSync(false);
      }
    }),
  applyRemoteDeduction: (deductionId, fromOfficer) =>
    set((s) => {
      warRoomClient.setApplyingRemoteSync(true);
      try {
        return {
          verifiedDeductions: { ...s.verifiedDeductions, [deductionId]: true },
          squadFeedToast: `${fromOfficer} verified a Red-String Board Deduction!`,
        };
      } finally {
        warRoomClient.setApplyingRemoteSync(false);
      }
    }),
  resetCaseProgress: () => {
    set((s) => ({
      discoveredClues: {},
      diarySolved: false,
      notepadRubbed: false,
      phoneUnlocked: false,
      subpoenasRemaining: 3,
      fslOrdersRemaining: 2,
      informantCallsRemaining: 2,
      unlockedSubpoenas: {},
      fslAddendumUnlocked: false,
      arjunPostSealed: false,
      arjunPostDeleted: false,
      breakingBanner: null,
      phoneRinging: false,
      completedInformantCalls: {},
      boardCards: INITIAL_BOARD_CARDS,
      boardStrings: INITIAL_BOARD_STRINGS,
      credibilityScore: 100,
      caseSolved: false,
      finalGrade: null,
      hintsUsed: 0,
      rejectionCount: 0,
      caseElapsedSeconds: 0,
      briefingSeen: false,
      actBanner: null,
      seenActs: {},
      officerName: s.officerName,
      difficultyMode: s.difficultyMode,
      squadCode: s.squadCode,
      playerRuns: s.playerRuns,
      suspectComposure: {
        rohan: 100,
        suresh: 100,
        devendra: 100,
        kavita: 100,
        nikhil: 100,
      },
      crackedSuspects: {},
      verifiedDeductions: {},
    }));
  },
}),
{
  name: PERSIST_STORAGE_KEY,
  merge: (persistedState, currentState) => {
    const incoming = (persistedState as Partial<OfficeState> | undefined) || {};
    const savedCode = typeof incoming.squadCode === 'string' ? incoming.squadCode.trim().toUpperCase() : '';
    const savedName = typeof incoming.officerName === 'string' ? incoming.officerName.trim() : '';
    return {
      ...currentState,
      ...incoming,
      squadCode: !savedCode || savedCode === 'SCB-4819' ? generateFreshSquadCode() : savedCode,
      officerNameConfirmed:
        typeof incoming.officerNameConfirmed === 'boolean'
          ? incoming.officerNameConfirmed
          : Boolean(savedName && savedName !== 'Insp. A. Kulkarni'),
    };
  },
  partialize: (state) => ({
    discoveredClues: state.discoveredClues,
    diarySolved: state.diarySolved,
    notepadRubbed: state.notepadRubbed,
    phoneUnlocked: state.phoneUnlocked,
    subpoenasRemaining: state.subpoenasRemaining,
    fslOrdersRemaining: state.fslOrdersRemaining,
    informantCallsRemaining: state.informantCallsRemaining,
    unlockedSubpoenas: state.unlockedSubpoenas,
    fslAddendumUnlocked: state.fslAddendumUnlocked,
    arjunPostSealed: state.arjunPostSealed,
    arjunPostDeleted: state.arjunPostDeleted,
    completedInformantCalls: state.completedInformantCalls,
    boardCards: state.boardCards,
    boardStrings: state.boardStrings,
    credibilityScore: state.credibilityScore,
    caseSolved: state.caseSolved,
    finalGrade: state.finalGrade,
    difficultyMode: state.difficultyMode,
    officerName: state.officerName,
    officerNameConfirmed: state.officerNameConfirmed,
    squadCode: state.squadCode,
    hintsUsed: state.hintsUsed,
    rejectionCount: state.rejectionCount,
    caseElapsedSeconds: state.caseElapsedSeconds,
    briefingSeen: state.briefingSeen,
    seenActs: state.seenActs,
    playerRuns: state.playerRuns,
    suspectComposure: state.suspectComposure,
    crackedSuspects: state.crackedSuspects,
    verifiedDeductions: state.verifiedDeductions,
    voiceEnabled: state.voiceEnabled,
    playerId: state.playerId,
    officerRole: state.officerRole,
  }),
}
)
);
