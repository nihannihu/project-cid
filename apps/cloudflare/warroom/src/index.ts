import { DurableObject } from 'cloudflare:workers';

interface SquadMemberMeta {
  playerId: string;
  officerName: string;
  role: string;
  station: string;
  isHost: boolean;
  joinedAt: string;
}

interface ChatMessage {
  id: string;
  playerId: string;
  officerName: string;
  text: string;
  time: string;
  isSystem?: boolean;
}

interface RoomStateRecord {
  code: string;
  createdAt: string;
  hostPlayerId: string;
  hostName: string;
  difficultyMode: 'inspector' | 'hardcore';
  discoveredClues: Record<string, unknown>;
  boardCards: unknown[] | null;
  boardStrings: unknown[] | null;
  crackedSuspects: Record<string, boolean>;
  verifiedDeductions: Record<string, boolean>;
  chat: ChatMessage[];
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function withCors(res: Response): Response {
  if (res.status === 101) return res;
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function decodeSegment(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function sanitizeSquadCode(raw: string | null | undefined): string | null {
  let text = String(raw || '').trim();
  const match = text.match(/[?&]squad=([^&#\s]+)/i);
  if (match) text = decodeSegment(match[1]);
  const cleaned = text.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^\d{4}$/.test(cleaned)) return `SCB-${cleaned}`;
  const compact = cleaned.match(/^([A-Z]{2,5})(\d{4})$/);
  if (compact) return `${compact[1]}-${compact[2]}`;
  if (!/^[A-Z0-9-]{4,12}$/.test(cleaned)) return null;
  return cleaned;
}

function generateSecureSquadCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const digits = 1000 + (buf[0] % 9000);
  return `SCB-${digits}`;
}

function computeSquadMicroSeed(squadCode: string): {
  pinDayShift: number;
  fastagSecondOffset: number;
  notchFrequencyHz: number;
} {
  const input = `CID-MH-2026-0418::${squadCode || 'SOLO'}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return {
    pinDayShift: hash % 9,
    fastagSecondOffset: (hash >> 8) % 55,
    notchFrequencyHz: 170 + ((hash >> 16) % 25),
  };
}

function currentIstTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Isolated SQLite-backed Durable Object managing one 2-4 player Squad War Room
 * using Cloudflare WebSocket Hibernation and strong transactional persistence.
 */
export class WarRoomDurableObject extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `);
    });
  }

  private getMeta<T>(key: string, fallback: T): T {
    const rows = this.ctx.storage.sql
      .exec<{ value: string }>('SELECT value FROM room_meta WHERE key = ?', key)
      .toArray();
    if (rows.length === 0) return fallback;
    try {
      return JSON.parse(rows[0].value) as T;
    } catch {
      return fallback;
    }
  }

  private setMeta(key: string, value: unknown): void {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO room_meta (key, value) VALUES (?, ?)',
      key,
      JSON.stringify(value)
    );
  }

  private loadRoomState(fallbackCode = ''): RoomStateRecord {
    return {
      code: this.getMeta<string>('code', fallbackCode),
      createdAt: this.getMeta<string>('createdAt', ''),
      hostPlayerId: this.getMeta<string>('hostPlayerId', ''),
      hostName: this.getMeta<string>('hostName', 'Lead Inspector'),
      difficultyMode: this.getMeta<'inspector' | 'hardcore'>('difficultyMode', 'hardcore'),
      discoveredClues: this.getMeta<Record<string, unknown>>('discoveredClues', {}),
      boardCards: this.getMeta<unknown[] | null>('boardCards', null),
      boardStrings: this.getMeta<unknown[] | null>('boardStrings', null),
      crackedSuspects: this.getMeta<Record<string, boolean>>('crackedSuspects', {}),
      verifiedDeductions: this.getMeta<Record<string, boolean>>('verifiedDeductions', {}),
      chat: this.getMeta<ChatMessage[]>('chat', []),
    };
  }

  private getActiveMembers(): SquadMemberMeta[] {
    const map = new Map<string, SquadMemberMeta>();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() as SquadMemberMeta | null;
      if (att && att.playerId) {
        map.set(att.playerId, att);
      }
    }
    return Array.from(map.values());
  }

  private broadcast(payload: unknown, excludeWs: WebSocket | null = null): void {
    const raw = JSON.stringify(payload);
    for (const peer of this.ctx.getWebSockets()) {
      if (peer !== excludeWs) {
        try {
          peer.send(raw);
        } catch {
          // Stale socket cleanup happens on close/error
        }
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Internal Squad Creation Initialization
    if (request.method === 'POST' && url.pathname === '/api/squads/create') {
      const body = (await request.json().catch(() => ({}))) as {
        code?: string;
        playerId?: string;
        officerName?: string;
        difficultyMode?: string;
      };
      const code = sanitizeSquadCode(body.code) || 'SCB-4819';
      const existingCode = this.getMeta<string>('code', '');
      const members = this.getActiveMembers();
      const playerId = String(body.playerId || crypto.randomUUID()).slice(0, 32);
      const officerName =
        String(body.officerName || 'Insp. A. Kulkarni').trim().slice(0, 32) || 'Insp. A. Kulkarni';
      const difficultyMode: 'inspector' | 'hardcore' =
        body.difficultyMode === 'inspector' ? 'inspector' : 'hardcore';

      if (
        existingCode &&
        members.length > 0 &&
        this.getMeta<string>('hostPlayerId', '') !== playerId
      ) {
        return Response.json(
          { ok: false, error: 'Room code is already active with another host.' },
          { status: 409 }
        );
      }

      if (!existingCode) {
        this.setMeta('createdAt', new Date().toISOString());
        this.setMeta('discoveredClues', {});
        this.setMeta('boardCards', null);
        this.setMeta('boardStrings', null);
        this.setMeta('crackedSuspects', {});
        this.setMeta('verifiedDeductions', {});
        this.setMeta('chat', []);
      }

      this.setMeta('code', code);
      this.setMeta('hostPlayerId', playerId);
      this.setMeta('hostName', officerName);
      this.setMeta('difficultyMode', difficultyMode);

      const state = this.loadRoomState(code);
      return Response.json({
        ok: true,
        squad: {
          code,
          hostName: state.hostName,
          difficultyMode: state.difficultyMode,
          memberCount: members.length,
          maxMembers: 4,
          members,
          microSeed: computeSquadMicroSeed(code),
          createdAt: state.createdAt,
        },
      });
    }

    // Squad Room Lookup / Check Code Before Joining
    if (request.method === 'GET' && url.pathname.startsWith('/api/squads/')) {
      const reqCode = sanitizeSquadCode(decodeSegment(url.pathname.slice('/api/squads/'.length)));
      const storedCode = this.getMeta<string>('code', '');
      if (!reqCode || !storedCode || storedCode !== reqCode) {
        return Response.json(
          {
            ok: false,
            error: 'Squad code not found or room expired. Ask your partner to click Create Live Squad first.',
          },
          { status: 404 }
        );
      }

      const state = this.loadRoomState(storedCode);
      const members = this.getActiveMembers();
      const host = members.find((m) => m.isHost) || members[0];
      return Response.json({
        ok: true,
        squad: {
          code: state.code,
          hostName: host?.officerName || state.hostName,
          difficultyMode: state.difficultyMode,
          memberCount: members.length,
          maxMembers: 4,
          members,
          microSeed: computeSquadMicroSeed(state.code),
          createdAt: state.createdAt,
        },
      });
    }

    // Live WebSocket Upgrade for /ws/warroom/:code
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      const codeMatch = url.pathname.match(/^\/ws\/warroom\/([^/]+)$/);
      const roomCode = sanitizeSquadCode(decodeSegment(codeMatch?.[1] || '')) || 'SCB-4819';
      if (!this.getMeta<string>('code', '')) {
        this.setMeta('code', roomCode);
        this.setMeta('createdAt', new Date().toISOString());
      }

      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Project CID War Room Durable Object Ready', { status: 200 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(message);
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    const state = this.loadRoomState('SCB-4819');

    if (msg.type === 'join') {
      const playerId = String(msg.playerId || crypto.randomUUID()).slice(0, 32);
      const officerName =
        String(msg.officerName || 'Inspector').trim().slice(0, 32) || 'Inspector';
      const role = String(msg.role || 'Lead Inspector').slice(0, 32);
      const requestedMode: 'inspector' | 'hardcore' =
        msg.difficultyMode === 'inspector' ? 'inspector' : 'hardcore';

      const activeMembers = this.getActiveMembers();
      const alreadyPresent = activeMembers.find((m) => m.playerId === playerId);
      if (!alreadyPresent && activeMembers.length >= 4) {
        ws.send(
          JSON.stringify({
            type: 'error',
            message: `Squad ${state.code} is full (4/4 officers).`,
          })
        );
        ws.close(4001, 'SQUAD_FULL');
        return;
      }

      // Close previous connection from same playerId cleanly
      for (const peer of this.ctx.getWebSockets()) {
        if (peer !== ws) {
          const att = peer.deserializeAttachment() as SquadMemberMeta | null;
          if (att?.playerId === playerId) {
            try {
              peer.close(4002, 'REPLACED_BY_RECONNECT');
            } catch {
              // ignore
            }
          }
        }
      }

      if (!state.hostPlayerId || (activeMembers.length === 0 && Boolean(msg.asHost))) {
        this.setMeta('hostPlayerId', playerId);
        this.setMeta('hostName', officerName);
        this.setMeta('difficultyMode', requestedMode);
        state.hostPlayerId = playerId;
        state.difficultyMode = requestedMode;
      }

      const memberMeta: SquadMemberMeta = {
        playerId,
        officerName,
        role,
        station: 'Bureau HQ',
        isHost: state.hostPlayerId === playerId,
        joinedAt: alreadyPresent?.joinedAt || new Date().toISOString(),
      };
      ws.serializeAttachment(memberMeta);

      const sysMsg: ChatMessage = {
        id: `sys-${crypto.randomUUID().slice(0, 8)}`,
        playerId: 'SYSTEM',
        officerName: 'Bureau Dispatch',
        text: `${officerName} (${role}) connected to Squad ${state.code}.`,
        time: currentIstTime(),
        isSystem: true,
      };
      const nextChat = [...state.chat, sysMsg].slice(-50);
      this.setMeta('chat', nextChat);

      const members = this.getActiveMembers();
      ws.send(
        JSON.stringify({
          type: 'snapshot',
          squadCode: state.code,
          difficultyMode: state.difficultyMode,
          members,
          chat: nextChat,
          sharedState: {
            discoveredClues: state.discoveredClues,
            boardCards: state.boardCards,
            boardStrings: state.boardStrings,
            crackedSuspects: state.crackedSuspects,
            verifiedDeductions: state.verifiedDeductions,
          },
        })
      );

      this.broadcast(
        { type: 'roster', members, difficultyMode: state.difficultyMode },
        ws
      );
      this.broadcast({ type: 'chat', message: sysMsg });
      return;
    }

    const sender = ws.deserializeAttachment() as SquadMemberMeta | null;
    if (!sender) return;

    if (msg.type === 'presence') {
      const updated: SquadMemberMeta = {
        ...sender,
        station: typeof msg.station === 'string' ? msg.station.slice(0, 32) : sender.station,
        officerName:
          typeof msg.officerName === 'string' && msg.officerName.trim()
            ? msg.officerName.trim().slice(0, 32)
            : sender.officerName,
        role:
          typeof msg.role === 'string' && msg.role.trim()
            ? msg.role.trim().slice(0, 32)
            : sender.role,
      };
      ws.serializeAttachment(updated);
      this.broadcast({
        type: 'roster',
        members: this.getActiveMembers(),
        difficultyMode: state.difficultyMode,
      });
      return;
    }

    if (msg.type === 'difficulty') {
      const mode: 'inspector' | 'hardcore' =
        msg.difficultyMode === 'inspector' ? 'inspector' : 'hardcore';
      this.setMeta('difficultyMode', mode);
      this.broadcast(
        { type: 'difficulty', difficultyMode: mode, fromOfficer: sender.officerName },
        ws
      );
      return;
    }

    if (msg.type === 'clue' && msg.clue && typeof (msg.clue as { id?: unknown }).id === 'string') {
      const clue = msg.clue as { id: string };
      const nextClues = { ...state.discoveredClues, [clue.id]: msg.clue };
      this.setMeta('discoveredClues', nextClues);
      this.broadcast({ type: 'clue', clue: msg.clue, fromOfficer: sender.officerName }, ws);
      return;
    }

    if (msg.type === 'board_sync' && Array.isArray(msg.boardCards) && Array.isArray(msg.boardStrings)) {
      this.setMeta('boardCards', msg.boardCards);
      this.setMeta('boardStrings', msg.boardStrings);
      this.broadcast(
        {
          type: 'board_sync',
          boardCards: msg.boardCards,
          boardStrings: msg.boardStrings,
          fromOfficer: sender.officerName,
        },
        ws
      );
      return;
    }

    if (msg.type === 'suspect_crack' && typeof msg.suspectId === 'string') {
      const nextCracks = { ...state.crackedSuspects, [msg.suspectId]: true };
      this.setMeta('crackedSuspects', nextCracks);
      this.broadcast(
        { type: 'suspect_crack', suspectId: msg.suspectId, fromOfficer: sender.officerName },
        ws
      );
      return;
    }

    if (msg.type === 'deduction' && typeof msg.deductionId === 'string') {
      const nextDeductions = { ...state.verifiedDeductions, [msg.deductionId]: true };
      this.setMeta('verifiedDeductions', nextDeductions);
      this.broadcast(
        { type: 'deduction', deductionId: msg.deductionId, fromOfficer: sender.officerName },
        ws
      );
      return;
    }

    if (msg.type === 'chat') {
      const text = String(msg.text || '').trim().slice(0, 280);
      if (!text) return;
      const entry: ChatMessage = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        playerId: sender.playerId,
        officerName: sender.officerName,
        text,
        time: currentIstTime(),
        isSystem: false,
      };
      const nextChat = [...state.chat, entry].slice(-50);
      this.setMeta('chat', nextChat);
      this.broadcast({ type: 'chat', message: entry });
      return;
    }

    if (msg.type === 'launch') {
      this.broadcast({
        type: 'launch',
        difficultyMode: state.difficultyMode,
        fromOfficer: sender.officerName,
      });
      return;
    }

    if (msg.type === 'conviction') {
      const sysMsg: ChatMessage = {
        id: `conv-${crypto.randomUUID().slice(0, 8)}`,
        playerId: 'SYSTEM',
        officerName: 'Sessions Court No. 4',
        text: `SQUAD CONVICTION SECURED by ${sender.officerName} — Grade ${String(msg.grade || 'A')} (${Number(msg.credibility) || 100}% Credibility)!`,
        time: currentIstTime(),
        isSystem: true,
      };
      const nextChat = [...state.chat, sysMsg].slice(-50);
      this.setMeta('chat', nextChat);
      this.broadcast({ type: 'chat', message: sysMsg });
      this.broadcast(
        {
          type: 'conviction',
          officerName: sender.officerName,
          grade: msg.grade,
          credibility: msg.credibility,
        },
        ws
      );
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const sender = ws.deserializeAttachment() as SquadMemberMeta | null;
    if (!sender) return;

    const state = this.loadRoomState('SCB-4819');
    const remaining: SquadMemberMeta[] = [];
    for (const peer of this.ctx.getWebSockets()) {
      if (peer === ws) continue;
      const att = peer.deserializeAttachment() as SquadMemberMeta | null;
      if (att && att.playerId !== sender.playerId) {
        remaining.push(att);
      }
    }

    const sysMsg: ChatMessage = {
      id: `leave-${crypto.randomUUID().slice(0, 8)}`,
      playerId: 'SYSTEM',
      officerName: 'Bureau Dispatch',
      text: `${sender.officerName} stepped offline.`,
      time: currentIstTime(),
      isSystem: true,
    };
    const nextChat = [...state.chat, sysMsg].slice(-50);
    this.setMeta('chat', nextChat);

    this.broadcast({ type: 'roster', members: remaining, difficultyMode: state.difficultyMode }, ws);
    this.broadcast({ type: 'chat', message: sysMsg }, ws);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);

    if (request.method === 'POST' && url.pathname === '/api/squads/create') {
      const rawBody = (await request.json().catch(() => ({}))) as {
        requestedCode?: string;
        playerId?: string;
        officerName?: string;
        difficultyMode?: string;
      };
      const code = sanitizeSquadCode(rawBody.requestedCode) || generateSecureSquadCode();
      const stub = env.WAR_ROOM.getByName(code);
      const initReq = new Request(url.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          playerId: rawBody.playerId,
          officerName: rawBody.officerName,
          difficultyMode: rawBody.difficultyMode,
        }),
      });
      const res = await stub.fetch(initReq);
      if (res.status === 409) {
        const retryCode = generateSecureSquadCode();
        const retryStub = env.WAR_ROOM.getByName(retryCode);
        const retryRes = await retryStub.fetch(
          new Request(url.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: retryCode,
              playerId: rawBody.playerId,
              officerName: rawBody.officerName,
              difficultyMode: rawBody.difficultyMode,
            }),
          })
        );
        return withCors(retryRes);
      }
      return withCors(res);
    }

    const lookupMatch = url.pathname.match(/^\/api\/squads\/([^/]+)$/);
    if (request.method === 'GET' && lookupMatch) {
      const code = sanitizeSquadCode(decodeSegment(lookupMatch[1]));
      if (!code) {
        return withCors(
          Response.json({ ok: false, error: 'Invalid Squad Code format.' }, { status: 400 })
        );
      }
      const stub = env.WAR_ROOM.getByName(code);
      const res = await stub.fetch(request);
      return withCors(res);
    }

    const wsMatch = url.pathname.match(/^\/ws\/warroom\/([^/]+)$/);
    if (wsMatch) {
      const code = sanitizeSquadCode(decodeSegment(wsMatch[1]));
      if (!code) {
        return withCors(new Response('Invalid Squad Code', { status: 400 }));
      }
      const stub = env.WAR_ROOM.getByName(code);
      return stub.fetch(request);
    }

    return withCors(Response.json({ ok: true, service: 'cid-warroom-worker' }));
  },
};
