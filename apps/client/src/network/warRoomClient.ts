export type SquadRole =
  | 'Lead Inspector'
  | 'Digital Forensics'
  | 'Physical Lab'
  | 'Prosecution Counsel';

export type WarRoomStatus = 'offline' | 'connecting' | 'connected';

export interface SquadMember {
  playerId: string;
  officerName: string;
  role: string;
  station: string;
  isHost: boolean;
  joinedAt: string;
}

export interface SquadChatMessage {
  id: string;
  playerId: string;
  officerName: string;
  text: string;
  time: string;
  isSystem?: boolean;
}

export interface SquadPreview {
  code: string;
  hostName: string;
  difficultyMode: 'inspector' | 'hardcore';
  memberCount: number;
  maxMembers: number;
  members: SquadMember[];
  microSeed: {
    pinDayShift: number;
    fastagSecondOffset: number;
    notchFrequencyHz: number;
  };
}

export interface RemoteRunRecord {
  id: string;
  officerName: string;
  rank: string;
  mode: 'inspector' | 'hardcore';
  grade: 'S' | 'A' | 'B';
  credibility: number;
  resourcesSaved: number;
  elapsedSeconds: number;
  firstTry: boolean;
  squadCode?: string;
  completedAt: string;
}

export interface WarRoomCallbacks {
  onStatusChange: (status: WarRoomStatus) => void;
  onSnapshot: (data: {
    squadCode: string;
    difficultyMode: 'inspector' | 'hardcore';
    members: SquadMember[];
    chat: SquadChatMessage[];
    sharedState: {
      discoveredClues: Record<string, unknown>;
      boardCards: unknown[] | null;
      boardStrings: unknown[] | null;
      crackedSuspects: Record<string, boolean>;
      verifiedDeductions: Record<string, boolean>;
    };
  }) => void;
  onRoster: (members: SquadMember[], difficultyMode: 'inspector' | 'hardcore') => void;
  onClue: (clue: unknown, fromOfficer: string) => void;
  onBoardSync: (boardCards: unknown[], boardStrings: unknown[], fromOfficer: string) => void;
  onSuspectCrack: (suspectId: string, fromOfficer: string) => void;
  onDeduction: (deductionId: string, fromOfficer: string) => void;
  onDifficulty: (difficultyMode: 'inspector' | 'hardcore', fromOfficer: string) => void;
  onChat: (message: SquadChatMessage) => void;
  onLaunch: (difficultyMode: 'inspector' | 'hardcore', fromOfficer: string) => void;
  onConviction: (officerName: string, grade: string, credibility: number) => void;
  onError: (message: string) => void;
}

const DEFAULT_CF_WARROOM = 'https://cid-warroom-worker.nihanmohammed95.workers.dev';
const DEFAULT_CF_LEADERBOARD = 'https://cid-leaderboard-worker.nihanmohammed95.workers.dev';

/**
 * Resolves global multiplayer & leaderboard endpoints:
 * - Same-origin on *.workers.dev (gateway Service Bindings), CI test ports (18080/18787), or ?backend=local
 * - Global 24/7 Cloudflare Workers everywhere else (Vite dev, LAN phone, Vercel, GitHub Pages, etc.)
 *   so friends across different networks and devices ALWAYS land on the exact same room registry.
 */
export function getBackendOrigins(): {
  sameOrigin: boolean;
  warroomHttp: string;
  warroomWs: string;
  leaderboardHttp: string;
} {
  if (typeof window === 'undefined') {
    return {
      sameOrigin: true,
      warroomHttp: '',
      warroomWs: '',
      leaderboardHttp: '',
    };
  }

  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const overrideWarroom = env.VITE_WARROOM_ORIGIN?.replace(/\/+$/, '');
  const overrideLeaderboard = env.VITE_LEADERBOARD_ORIGIN?.replace(/\/+$/, '');

  const host = window.location.hostname.toLowerCase();
  const port = window.location.port;
  const forceLocal = new URLSearchParams(window.location.search).get('backend') === 'local';
  const useSameOrigin =
    !forceLocal &&
    (host === 'cid.nihu.in' ||
      host.endsWith('.workers.dev') ||
      port === '18080' ||
      port === '18787');

  if (forceLocal || useSameOrigin) {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return {
      sameOrigin: true,
      warroomHttp: '',
      warroomWs: `${wsProto}//${window.location.host}`,
      leaderboardHttp: '',
    };
  }

  const warroomHttp = overrideWarroom || DEFAULT_CF_WARROOM;
  const leaderboardHttp = overrideLeaderboard || DEFAULT_CF_LEADERBOARD;
  const warroomWs = warroomHttp.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');

  return {
    sameOrigin: false,
    warroomHttp,
    warroomWs,
    leaderboardHttp,
  };
}

/**
 * Normalizes any pasted code or full invite link into canonical `SCB-XXXX` form.
 * Handles: full URL `https://.../?squad=SCB-4819`, `SCB4819`, `scb 4819`, `4819`.
 */
export function normalizeSquadCodeInput(raw: string): string {
  let text = String(raw || '').trim();
  const urlMatch = text.match(/[?&]squad=([^&#\s]+)/i);
  if (urlMatch) {
    try {
      text = decodeURIComponent(urlMatch[1]);
    } catch {
      text = urlMatch[1];
    }
  }
  const cleaned = text.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^\d{4}$/.test(cleaned)) {
    return `SCB-${cleaned}`;
  }
  const compact = cleaned.match(/^([A-Z]{2,5})(\d{4})$/);
  if (compact) {
    return `${compact[1]}-${compact[2]}`;
  }
  return cleaned;
}

export async function checkServerHealth(): Promise<{
  online: boolean;
  activeSquads: number;
  totalRuns: number;
}> {
  const { sameOrigin, leaderboardHttp } = getBackendOrigins();
  const healthUrl = sameOrigin
    ? `/api/health?t=${Date.now()}`
    : `${leaderboardHttp}/api/leaderboard/health?t=${Date.now()}`;
  try {
    const res = await fetch(healthUrl, { method: 'GET', cache: 'no-store' });
    if (!res.ok) return { online: false, activeSquads: 0, totalRuns: 0 };
    const data = await res.json();
    return {
      online: Boolean(data.ok),
      activeSquads: Number(data.activeSquads) || 0,
      totalRuns: Number(data.totalRuns) || 0,
    };
  } catch {
    return { online: false, activeSquads: 0, totalRuns: 0 };
  }
}

export async function fetchGlobalLeaderboard(): Promise<{
  online: boolean;
  runs: RemoteRunRecord[];
}> {
  const { leaderboardHttp } = getBackendOrigins();
  try {
    const res = await fetch(`${leaderboardHttp}/api/leaderboard?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { online: false, runs: [] };
    const data = await res.json();
    return {
      online: Boolean(data.ok),
      runs: Array.isArray(data.runs) ? data.runs : [],
    };
  } catch {
    return { online: false, runs: [] };
  }
}

export async function submitLeaderboardRun(
  run: Omit<RemoteRunRecord, 'id' | 'completedAt'> & { playerId: string }
): Promise<{
  ok: boolean;
  runs?: RemoteRunRecord[];
  rankPosition?: number;
}> {
  const { leaderboardHttp } = getBackendOrigins();
  try {
    const res = await fetch(`${leaderboardHttp}/api/leaderboard/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(run),
    });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return {
      ok: Boolean(data.ok),
      runs: Array.isArray(data.runs) ? data.runs : undefined,
      rankPosition: typeof data.rankPosition === 'number' ? data.rankPosition : undefined,
    };
  } catch {
    return { ok: false };
  }
}

export async function createSquadRoom(payload: {
  playerId: string;
  officerName: string;
  role: SquadRole;
  difficultyMode: 'inspector' | 'hardcore';
  requestedCode?: string;
}): Promise<{ ok: boolean; code?: string; squad?: SquadPreview; error?: string }> {
  const { warroomHttp } = getBackendOrigins();
  const normalizedRequest = {
    ...payload,
    requestedCode: payload.requestedCode
      ? normalizeSquadCodeInput(payload.requestedCode)
      : undefined,
  };
  try {
    const res = await fetch(`${warroomHttp}/api/squads/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normalizedRequest),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not create squad.' };
    }
    return { ok: true, code: data.squad?.code, squad: data.squad };
  } catch {
    return {
      ok: false,
      error: 'Cloudflare Bureau server unreachable. Check your internet connection.',
    };
  }
}

export async function lookupSquadRoom(
  code: string
): Promise<{ ok: boolean; squad?: SquadPreview; error?: string }> {
  const clean = normalizeSquadCodeInput(code);
  if (!clean || clean.length < 4) {
    return { ok: false, error: 'Enter or paste a valid Squad Code (e.g. SCB-4819) first.' };
  }
  const { warroomHttp } = getBackendOrigins();
  try {
    const res = await fetch(`${warroomHttp}/api/squads/${encodeURIComponent(clean)}`, {
      method: 'GET',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Squad code not found.' };
    }
    return { ok: true, squad: data.squad };
  } catch {
    return {
      ok: false,
      error: 'Cloudflare Bureau server offline — unable to verify Squad Code.',
    };
  }
}

export async function verifyChargeSheetRemote(draft: Record<string, unknown>): Promise<{
  online: boolean;
  result?: { ok: true } | { ok: false; title: string; reason: string; hint: string };
}> {
  try {
    const res = await fetch('/api/cases/0418/verify-chargesheet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    if (!res.ok) return { online: false };
    const data = await res.json();
    return { online: true, result: data };
  } catch {
    return { online: false };
  }
}

interface JoinProfile {
  playerId: string;
  officerName: string;
  role: SquadRole;
  difficultyMode: 'inspector' | 'hardcore';
  asHost?: boolean;
}

class WarRoomWebSocketClient {
  private ws: WebSocket | null = null;
  private activeCode: string | null = null;
  private applyingRemote = false;
  private intentionalDisconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private lastProfile: JoinProfile | null = null;
  private lastCallbacks: WarRoomCallbacks | null = null;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (
          document.visibilityState === 'visible' &&
          !this.intentionalDisconnect &&
          this.activeCode &&
          this.lastProfile &&
          this.lastCallbacks &&
          (!this.ws || this.ws.readyState === WebSocket.CLOSED)
        ) {
          this.reconnectAttempts = 0;
          this.openSocket(this.activeCode, this.lastProfile, this.lastCallbacks);
        }
      });
    }
  }

  public isApplyingRemoteSync(): boolean {
    return this.applyingRemote;
  }

  public setApplyingRemoteSync(val: boolean): void {
    this.applyingRemote = val;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public getActiveCode(): string | null {
    return this.activeCode;
  }

  public connect(
    squadCode: string,
    profile: JoinProfile,
    callbacks: WarRoomCallbacks
  ): void {
    this.disconnect();
    const cleanCode = normalizeSquadCodeInput(squadCode);
    if (!cleanCode) return;

    this.intentionalDisconnect = false;
    this.reconnectAttempts = 0;
    this.activeCode = cleanCode;
    this.lastProfile = profile;
    this.lastCallbacks = callbacks;
    this.openSocket(cleanCode, profile, callbacks);
  }

  private openSocket(
    cleanCode: string,
    profile: JoinProfile,
    callbacks: WarRoomCallbacks
  ): void {
    this.clearReconnectTimer();
    callbacks.onStatusChange('connecting');

    const { warroomWs } = getBackendOrigins();
    const url = `${warroomWs}/ws/warroom/${encodeURIComponent(cleanCode)}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.reconnectAttempts = 0;
      callbacks.onStatusChange('connected');
      ws.send(
        JSON.stringify({
          type: 'join',
          playerId: profile.playerId,
          officerName: profile.officerName,
          role: profile.role,
          difficultyMode: profile.difficultyMode,
          asHost: Boolean(profile.asHost),
        })
      );
    };

    ws.onmessage = (event) => {
      if (this.ws !== ws) return;
      let msg;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'snapshot') {
        callbacks.onSnapshot(msg);
      } else if (msg.type === 'roster') {
        callbacks.onRoster(msg.members || [], msg.difficultyMode || 'hardcore');
      } else if (msg.type === 'clue') {
        callbacks.onClue(msg.clue, msg.fromOfficer || 'Partner');
      } else if (msg.type === 'board_sync') {
        callbacks.onBoardSync(msg.boardCards || [], msg.boardStrings || [], msg.fromOfficer || 'Partner');
      } else if (msg.type === 'suspect_crack') {
        callbacks.onSuspectCrack(msg.suspectId, msg.fromOfficer || 'Partner');
      } else if (msg.type === 'deduction') {
        callbacks.onDeduction(msg.deductionId, msg.fromOfficer || 'Partner');
      } else if (msg.type === 'difficulty') {
        callbacks.onDifficulty(msg.difficultyMode, msg.fromOfficer || 'Partner');
      } else if (msg.type === 'chat' && msg.message) {
        callbacks.onChat(msg.message);
      } else if (msg.type === 'launch') {
        callbacks.onLaunch(msg.difficultyMode || 'hardcore', msg.fromOfficer || 'Host');
      } else if (msg.type === 'conviction') {
        callbacks.onConviction(msg.officerName || 'Partner', msg.grade || 'A', Number(msg.credibility) || 90);
      } else if (msg.type === 'error') {
        callbacks.onError(msg.message || 'War Room error.');
      }
    };

    ws.onerror = () => {
      if (this.ws !== ws) return;
      callbacks.onError('Squad War Room WebSocket interrupted — retrying...');
    };

    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.ws = null;

      // Do not loop-reconnect if intentionally disconnected, squad full (4001), or replaced (4002)
      if (this.intentionalDisconnect || ev.code === 4001 || ev.code === 4002) {
        this.activeCode = null;
        callbacks.onStatusChange('offline');
        return;
      }

      if (this.reconnectAttempts < 6 && this.activeCode && this.lastProfile && this.lastCallbacks) {
        this.reconnectAttempts += 1;
        const delayMs = Math.min(8000, 1000 * Math.pow(1.6, this.reconnectAttempts - 1));
        callbacks.onStatusChange('connecting');
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionalDisconnect && this.activeCode && this.lastProfile && this.lastCallbacks) {
            this.openSocket(this.activeCode, this.lastProfile, this.lastCallbacks);
          }
        }, delayMs);
      } else {
        this.activeCode = null;
        callbacks.onStatusChange('offline');
      }
    };
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public disconnect(): void {
    this.intentionalDisconnect = true;
    this.clearReconnectTimer();
    const old = this.ws;
    this.ws = null;
    this.activeCode = null;
    if (old) {
      old.onclose = null;
      old.onmessage = null;
      old.onerror = null;
      if (old.readyState === WebSocket.OPEN || old.readyState === WebSocket.CONNECTING) {
        old.close();
      }
    }
  }

  private sendRaw(payload: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (this.applyingRemote) return;
    this.ws.send(JSON.stringify(payload));
  }

  public sendPresence(station: string, officerName?: string, role?: string): void {
    this.sendRaw({ type: 'presence', station, officerName, role });
  }

  public sendClue(clue: unknown): void {
    this.sendRaw({ type: 'clue', clue });
  }

  public sendBoardSync(boardCards: unknown[], boardStrings: unknown[]): void {
    this.sendRaw({ type: 'board_sync', boardCards, boardStrings });
  }

  public sendSuspectCrack(suspectId: string): void {
    this.sendRaw({ type: 'suspect_crack', suspectId });
  }

  public sendDeduction(deductionId: string): void {
    this.sendRaw({ type: 'deduction', deductionId });
  }

  public sendDifficulty(difficultyMode: 'inspector' | 'hardcore'): void {
    this.sendRaw({ type: 'difficulty', difficultyMode });
  }

  public sendChat(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat', text }));
  }

  public sendLaunch(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'launch' }));
  }

  public sendConviction(officerName: string, grade: string, credibility: number): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'conviction', officerName, grade, credibility }));
  }
}

export const warRoomClient = new WarRoomWebSocketClient();
