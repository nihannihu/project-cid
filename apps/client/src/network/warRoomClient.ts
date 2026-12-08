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

export async function checkServerHealth(): Promise<{
  online: boolean;
  activeSquads: number;
  totalRuns: number;
}> {
  try {
    const res = await fetch('/api/health', { method: 'GET' });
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
  try {
    const res = await fetch('/api/leaderboard', { method: 'GET' });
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
  try {
    const res = await fetch('/api/leaderboard/submit', {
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
  try {
    const res = await fetch('/api/squads/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not create squad.' };
    }
    return { ok: true, code: data.squad?.code, squad: data.squad };
  } catch {
    return {
      ok: false,
      error: 'Bureau server unreachable. Start realtime-server or check connection.',
    };
  }
}

export async function lookupSquadRoom(
  code: string
): Promise<{ ok: boolean; squad?: SquadPreview; error?: string }> {
  const clean = code.trim().toUpperCase();
  if (!clean) return { ok: false, error: 'Enter or paste a Squad Code first.' };
  try {
    const res = await fetch(`/api/squads/${encodeURIComponent(clean)}`, { method: 'GET' });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Squad code not found.' };
    }
    return { ok: true, squad: data.squad };
  } catch {
    return {
      ok: false,
      error: 'Bureau server offline — unable to verify Squad Code.',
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

class WarRoomWebSocketClient {
  private ws: WebSocket | null = null;
  private activeCode: string | null = null;
  private applyingRemote = false;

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
    profile: {
      playerId: string;
      officerName: string;
      role: SquadRole;
      difficultyMode: 'inspector' | 'hardcore';
      asHost?: boolean;
    },
    callbacks: WarRoomCallbacks
  ): void {
    this.disconnect();
    const cleanCode = squadCode.trim().toUpperCase();
    if (!cleanCode) return;

    this.activeCode = cleanCode;
    callbacks.onStatusChange('connecting');

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/warroom/${encodeURIComponent(cleanCode)}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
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
      callbacks.onError('Could not connect to Squad War Room WebSocket.');
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.activeCode = null;
      callbacks.onStatusChange('offline');
    };
  }

  public disconnect(): void {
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
