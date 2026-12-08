import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = process.env.CID_DATA_DIR ? path.resolve(process.env.CID_DATA_DIR) : path.join(SERVER_ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'cid-db.json');
const DIST_DIR = path.resolve(SERVER_ROOT, '..', 'client', 'dist');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const START_TIME_MS = Date.now();
const MAX_BODY_BYTES = 256 * 1024;
const ROOM_GRACE_MS = 5 * 60 * 1000;

const SEED_LEADERBOARD_RUNS = [
  {
    id: 'seed-1',
    officerName: 'DCP R. Sawant',
    rank: 'DCP Special Crime',
    mode: 'hardcore',
    grade: 'S',
    credibility: 100,
    resourcesSaved: 5,
    elapsedSeconds: 3840,
    firstTry: true,
    squadCode: 'MUM-0091',
    completedAt: '2026-12-06',
  },
  {
    id: 'seed-2',
    officerName: 'Meera_Forensics',
    rank: 'ACP Special Crime',
    mode: 'hardcore',
    grade: 'S',
    credibility: 100,
    resourcesSaved: 4,
    elapsedSeconds: 4120,
    firstTry: true,
    squadCode: 'BLR-7742',
    completedAt: '2026-12-07',
  },
  {
    id: 'seed-3',
    officerName: 'Pune_NightWatch',
    rank: 'Senior PI',
    mode: 'hardcore',
    grade: 'S',
    credibility: 95,
    resourcesSaved: 4,
    elapsedSeconds: 3290,
    firstTry: true,
    squadCode: 'PUN-2104',
    completedAt: '2026-12-07',
  },
  {
    id: 'seed-4',
    officerName: 'Vikram_221B',
    rank: 'Senior PI',
    mode: 'hardcore',
    grade: 'A',
    credibility: 85,
    resourcesSaved: 3,
    elapsedSeconds: 4680,
    firstTry: false,
    squadCode: 'LDN-3308',
    completedAt: '2026-12-05',
  },
  {
    id: 'seed-5',
    officerName: 'Ananya_SCB',
    rank: 'Inspector',
    mode: 'inspector',
    grade: 'A',
    credibility: 90,
    resourcesSaved: 2,
    elapsedSeconds: 2910,
    firstTry: true,
    completedAt: '2026-12-08',
  },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = { runs: SEED_LEADERBOARD_RUNS };
    atomicWriteDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.runs)) {
      return { runs: [...SEED_LEADERBOARD_RUNS] };
    }
    return parsed;
  } catch {
    return { runs: [...SEED_LEADERBOARD_RUNS] };
  }
}

function atomicWriteDb(data) {
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

const dbState = ensureDb();

function sanitizeSquadCode(raw) {
  let text = String(raw || '').trim();
  const match = text.match(/[?&]squad=([^&#\s]+)/i);
  if (match) {
    try {
      text = decodeURIComponent(match[1]);
    } catch {
      text = match[1];
    }
  }
  const cleaned = text.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^\d{4}$/.test(cleaned)) return `SCB-${cleaned}`;
  const compact = cleaned.match(/^([A-Z]{2,5})(\d{4})$/);
  if (compact) return `${compact[1]}-${compact[2]}`;
  if (!/^[A-Z0-9-]{4,12}$/.test(cleaned)) return null;
  return cleaned;
}

function computeSquadMicroSeed(squadCode) {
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

function computeServerRank(runs, run) {
  const sorted = [...runs].sort(
    (a, b) =>
      Number(b.firstTry) - Number(a.firstTry) ||
      b.credibility - a.credibility ||
      b.resourcesSaved - a.resourcesSaved ||
      a.elapsedSeconds - b.elapsedSeconds
  );
  const idx = sorted.findIndex((r) => r.id === run.id);
  return idx >= 0 ? idx + 1 : sorted.length;
}

function verifyCase0418ChargeSheet(draft) {
  if (
    !draft.count1Accused ||
    !draft.count1Method ||
    !draft.count1Time ||
    !draft.count1Motive ||
    !draft.count2Accused ||
    !draft.count2Action ||
    !draft.count3Accused ||
    !draft.count3Action
  ) {
    return {
      ok: false,
      title: 'INCOMPLETE CHARGE SHEET — PUNE JMFC-04',
      reason:
        'All legal elements across Counts I, II, and III must be specified before submitting under BNSS § 193.',
      hint: 'Verify Principal Killer, Method, True Time of Death, Motive, Locked-Room Staging, and Crime #2 Briefcase Theft.',
    };
  }

  if (draft.count1Accused === 'suresh') {
    return {
      ok: false,
      title: 'MAGISTRATE REJECTION MEMO — PUNE JMFC-04',
      reason:
        'Cognizance refused against Suresh Pawar on Count I (Murder): Pantry Car CCTV (E-23) and Cabin C depositions establish he was serving hot dinner thalis at 21:42 IST.',
      hint: 'Two separate crimes happened 7 minutes apart: charge Suresh for Crime #2 (Briefcase Theft / Count III).',
    };
  }

  if (draft.count1Accused === 'rohan') {
    return {
      ok: false,
      title: 'MAGISTRATE REJECTION MEMO — PUNE JMFC-04',
      reason:
        'Cognizance refused against Rohan Sawant: Pantry slip (E-05) and TTE double-punched sheet (E-04) corroborate Coupé G alibi with Meera Nair from 21:10 to 22:05.',
      hint: 'Dismiss the CSMT shout match as a red herring and re-examine Karjat PF-2 glass reflections (E-07).',
    };
  }

  if (draft.count1Method === 'masala-chai') {
    return {
      ok: false,
      title: 'FORENSIC CONTRADICTION — PUNE JMFC-04',
      reason:
        'Charge Sheet returned: Sassoon FSL Toxicology Addendum (E-28) & 365nm UV scan (E-09) prove ZERO poison inside the IRCTC masala chai thermos.',
      hint: 'Check what held Fluorescein-Tag 4B residue beside the 21:15 beta-blocker alarm.',
    };
  }

  if (draft.count1Time === '22:11-22:18') {
    return {
      ok: false,
      title: 'TIMELINE CONTRADICTION — PUNE JMFC-04',
      reason:
        'Autopsy gastric emptying (E-02), Audio Lab VoiceMemo #44 WAG-9 horn (E-11), and Tunnel #9 cell blackout place death at 21:42—nearly 30 minutes before the smashed 22:11 watch.',
      hint: 'Cite E-11 / E-02 and charge the watch-smasher under Count II.',
    };
  }

  const VALID_MURDER = new Set(['E-07', 'E-09', 'E-11', 'E-12', 'E-15', 'E-27', 'E-28', 'INF-02', 'INT-03']);
  const VALID_CONSPIRACY = new Set(['E-05B', 'E-06', 'E-08', 'E-10', 'E-27', 'INF-01', 'INT-02']);
  const VALID_THEFT = new Set(['E-10', 'E-13', 'E-18', 'E-19', 'E-23', 'E-24', 'E-25', 'E-26', 'INT-01']);

  const c1ValidCount = (draft.count1Exhibits || []).filter((id) => VALID_MURDER.has(id)).length;
  const c2ValidCount = (draft.count2Exhibits || []).filter((id) => VALID_CONSPIRACY.has(id)).length;
  const c3ValidCount = (draft.count3Exhibits || []).filter((id) => VALID_THEFT.has(id)).length;

  if (draft.count1Accused !== 'kavita' || draft.count1Motive !== 'bhiwandi-2004-brother') {
    return {
      ok: false,
      title: 'COUNT I DEFICIENCY — PUNE JMFC-04',
      reason:
        'Evidence does not support this Principal Killer or motive thesis for Coupé F poisoning.',
      hint: 'Check adjacent Coupé E (Berth 17), E-07 window reflection, E-12 reagent watermark, and 19 Nov 2004 Bhiwandi Press Archive.',
    };
  }

  if (c1ValidCount < 2) {
    return {
      ok: false,
      title: 'INSUFFICIENT EXHIBITS (COUNT I)',
      reason: 'Attach at least 2 valid murder-corroborating exhibits to sustain Count I.',
      hint: 'Strong Count I citations: E-07, E-09, E-11, E-12, E-15, E-27, E-28, INT-03.',
    };
  }

  if (draft.count2Accused !== 'devendra' || draft.count2Action !== 'tkey-watch-stage' || c2ValidCount < 2) {
    return {
      ok: false,
      title: 'COUNT II DEFICIENCY — LOCKED ROOM STAGING',
      reason:
        'Verify the railwayman responsible for the exterior T-Key #04 lock tampering and attach at least 2 corroborating exhibits.',
      hint: 'Pair Devendra Kulkarni with E-05B, E-08, E-10, INF-01, or INT-02.',
    };
  }

  if (draft.count3Accused !== 'suresh' || draft.count3Action !== 'culvert-drop-2158' || c3ValidCount < 2) {
    return {
      ok: false,
      title: 'COUNT III DEFICIENCY — SEPARATE CRIME #2',
      reason:
        'Identify the Coach Attendant who stole the briefcase after death (21:49–21:58) and cite at least 2 Panaji / culvert exhibits.',
      hint: 'Pair Suresh Pawar with E-10, E-13, E-18, E-19, E-23, E-25, or INT-01.',
    };
  }

  return { ok: true };
}

/** @type {Map<string, any>} */
const squads = new Map();

function createEmptyRoom(code, hostPlayerId, hostName, difficultyMode = 'hardcore') {
  return {
    code,
    createdAt: new Date().toISOString(),
    hostPlayerId: hostPlayerId || '',
    hostName: hostName || 'Lead Inspector',
    difficultyMode: difficultyMode === 'inspector' ? 'inspector' : 'hardcore',
    members: new Map(),
    chat: [],
    cleanupTimer: null,
    sharedState: {
      discoveredClues: {},
      boardCards: null,
      boardStrings: null,
      crackedSuspects: {},
      verifiedDeductions: {},
    },
  };
}

function serializeMembers(room) {
  return Array.from(room.members.values()).map((m) => ({
    playerId: m.playerId,
    officerName: m.officerName,
    role: m.role,
    station: m.station,
    isHost: m.isHost,
    joinedAt: m.joinedAt,
  }));
}

function serializeSquadSummary(room) {
  const members = serializeMembers(room);
  const host = members.find((m) => m.isHost) || members[0];
  return {
    code: room.code,
    hostName: host?.officerName || room.hostName || 'Lead Inspector',
    difficultyMode: room.difficultyMode,
    memberCount: members.length,
    maxMembers: 4,
    members,
    microSeed: computeSquadMicroSeed(room.code),
    createdAt: room.createdAt,
  };
}

function broadcastRoom(room, payload, excludeWs = null) {
  const raw = JSON.stringify(payload);
  for (const member of room.members.values()) {
    if (member.ws && member.ws !== excludeWs && member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(raw);
    }
  }
}

function generateUniqueSquadCode() {
  for (let i = 0; i < 40; i++) {
    const code = `SCB-${Math.floor(1000 + Math.random() * 8999)}`;
    if (!squads.has(code)) return code;
  }
  return `SCB-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function scheduleCleanupIfEmpty(room) {
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = null;
  }
  if (room.members.size === 0) {
    room.cleanupTimer = setTimeout(() => {
      if (room.members.size === 0) {
        squads.delete(room.code);
      }
    }, ROOM_GRACE_MS);
  }
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, status, data) {
  setCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticSpa(reqPath, res) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 200, {
      ok: true,
      service: 'Project CID Realtime & Leaderboard Server',
      hint: 'Build apps/client or run Vite dev proxy at http://localhost:5173/',
    });
    return;
  }

  const safePath = decodeURIComponent(reqPath.split('?')[0]);
  const relPath = safePath === '/' ? 'index.html' : safePath.replace(/^\/+/, '');
  const candidate = path.resolve(DIST_DIR, relPath);

  if (candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase();
    const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
    if (relPath.startsWith('evidence/') || relPath.startsWith('assets/') || relPath.startsWith('wasm/')) {
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    }
    res.writeHead(200, headers);
    fs.createReadStream(candidate).pipe(res);
    return;
  }

  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtml)) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(indexHtml).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
}

const server = http.createServer(async (req, res) => {
  const method = req.method || 'GET';
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  if (method === 'OPTIONS') {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (method === 'GET' && (pathname === '/api/health' || pathname === '/health')) {
    sendJson(res, 200, {
      ok: true,
      activeSquads: squads.size,
      totalRuns: dbState.runs.length,
      uptimeSec: Math.round((Date.now() - START_TIME_MS) / 1000),
    });
    return;
  }

  if (method === 'GET' && pathname === '/api/leaderboard') {
    sendJson(res, 200, { ok: true, runs: dbState.runs });
    return;
  }

  if (method === 'POST' && pathname === '/api/leaderboard/submit') {
    try {
      const body = await readJsonBody(req);
      const officerName = String(body.officerName || '').trim().slice(0, 32);
      const mode = body.mode === 'inspector' ? 'inspector' : 'hardcore';
      const grade = body.grade === 'S' || body.grade === 'A' || body.grade === 'B' ? body.grade : 'B';
      const credibility = Math.max(25, Math.min(100, Number(body.credibility) || 75));
      const resourcesSaved = Math.max(0, Math.min(7, Number(body.resourcesSaved) || 0));
      const elapsedSeconds = Math.max(0, Math.min(86400, Math.round(Number(body.elapsedSeconds) || 0)));
      const firstTry = Boolean(body.firstTry);
      const squadCode = sanitizeSquadCode(body.squadCode || '') || undefined;
      const rank = String(body.rank || (credibility >= 90 ? 'Senior PI' : 'Inspector')).slice(0, 32);

      if (!officerName) {
        sendJson(res, 400, { ok: false, error: 'officerName is required.' });
        return;
      }

      const run = {
        id: `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        officerName,
        rank,
        mode,
        grade,
        credibility,
        resourcesSaved,
        elapsedSeconds,
        firstTry,
        ...(squadCode ? { squadCode } : {}),
        completedAt: new Date().toISOString().slice(0, 10),
      };

      dbState.runs = [run, ...dbState.runs].slice(0, 200);
      atomicWriteDb(dbState);

      sendJson(res, 200, {
        ok: true,
        run,
        rankPosition: computeServerRank(dbState.runs, run),
        runs: dbState.runs,
      });
      return;
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err?.message || 'Invalid submission.' });
      return;
    }
  }

  if (method === 'POST' && pathname === '/api/squads/create') {
    try {
      const body = await readJsonBody(req);
      const playerId = String(body.playerId || `CID-${Date.now().toString(36)}`).slice(0, 32);
      const officerName = String(body.officerName || 'Insp. A. Kulkarni').trim().slice(0, 32) || 'Insp. A. Kulkarni';
      const difficultyMode = body.difficultyMode === 'inspector' ? 'inspector' : 'hardcore';
      const requested = sanitizeSquadCode(body.requestedCode || '');

      let code = requested || generateUniqueSquadCode();
      if (squads.has(code)) {
        const existing = squads.get(code);
        if (existing.members.size > 0 && existing.hostPlayerId !== playerId) {
          code = generateUniqueSquadCode();
        }
      }

      if (!squads.has(code)) {
        squads.set(code, createEmptyRoom(code, playerId, officerName, difficultyMode));
      } else {
        const existing = squads.get(code);
        existing.hostPlayerId = playerId;
        existing.hostName = officerName;
        existing.difficultyMode = difficultyMode;
      }

      const room = squads.get(code);
      scheduleCleanupIfEmpty(room);

      sendJson(res, 200, { ok: true, squad: serializeSquadSummary(room) });
      return;
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err?.message || 'Could not create squad.' });
      return;
    }
  }

  const squadLookupMatch = pathname.match(/^\/api\/squads\/([^/]+)$/);
  if (method === 'GET' && squadLookupMatch) {
    let rawSeg = squadLookupMatch[1];
    try {
      rawSeg = decodeURIComponent(rawSeg);
    } catch {
      // Keep raw segment
    }
    const code = sanitizeSquadCode(rawSeg);
    if (!code || !squads.has(code)) {
      sendJson(res, 404, {
        ok: false,
        error: 'Squad code not found or room expired. Ask your partner to open Squad War Room first.',
      });
      return;
    }
    const room = squads.get(code);
    sendJson(res, 200, { ok: true, squad: serializeSquadSummary(room) });
    return;
  }

  if (method === 'POST' && pathname === '/api/cases/0418/verify-chargesheet') {
    try {
      const draft = await readJsonBody(req);
      sendJson(res, 200, verifyCase0418ChargeSheet(draft));
      return;
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err?.message || 'Invalid draft payload.' });
      return;
    }
  }

  if (method === 'GET' && !pathname.startsWith('/api/') && !pathname.startsWith('/ws/')) {
    serveStaticSpa(pathname, res);
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint not found.' });
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
  const match = reqUrl.pathname.match(/^\/ws\/warroom\/([^/]+)$/);
  if (!match) {
    socket.destroy();
    return;
  }

  let rawSeg = match[1];
  try {
    rawSeg = decodeURIComponent(rawSeg);
  } catch {
    // Keep raw segment
  }
  const code = sanitizeSquadCode(rawSeg);
  if (!code) {
    socket.destroy();
    return;
  }

  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request, code);
  });
});

wss.on('connection', (ws, _request, code) => {
  let boundRoom = null;
  let boundPlayerId = null;

  ws.on('message', (rawBuf) => {
    let msg;
    try {
      msg = JSON.parse(rawBuf.toString('utf8'));
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'join') {
      const playerId = String(msg.playerId || `CID-${Date.now().toString(36)}`).slice(0, 32);
      const officerName = String(msg.officerName || 'Inspector').trim().slice(0, 32) || 'Inspector';
      const role = String(msg.role || 'Lead Inspector').slice(0, 32);
      const requestedMode = msg.difficultyMode === 'inspector' ? 'inspector' : 'hardcore';

      if (!squads.has(code)) {
        squads.set(code, createEmptyRoom(code, playerId, officerName, requestedMode));
      }
      const room = squads.get(code);
      if (room.cleanupTimer) {
        clearTimeout(room.cleanupTimer);
        room.cleanupTimer = null;
      }

      if (!room.members.has(playerId) && room.members.size >= 4) {
        ws.send(JSON.stringify({ type: 'error', message: `Squad ${code} is full (4/4 officers).` }));
        ws.close(4001, 'SQUAD_FULL');
        return;
      }

      const prevMember = room.members.get(playerId);
      if (prevMember?.ws && prevMember.ws !== ws && prevMember.ws.readyState === WebSocket.OPEN) {
        prevMember.ws.close(4002, 'REPLACED_BY_RECONNECT');
      }

      const isHost = room.members.size === 0 || room.hostPlayerId === playerId || Boolean(msg.asHost && !room.hostPlayerId);
      if (isHost && !room.hostPlayerId) {
        room.hostPlayerId = playerId;
        room.hostName = officerName;
      }

      boundRoom = room;
      boundPlayerId = playerId;

      room.members.set(playerId, {
        playerId,
        officerName,
        role,
        station: 'Bureau HQ',
        isHost: room.hostPlayerId === playerId,
        joinedAt: prevMember?.joinedAt || new Date().toISOString(),
        ws,
      });

      ws.send(
        JSON.stringify({
          type: 'snapshot',
          squadCode: room.code,
          difficultyMode: room.difficultyMode,
          members: serializeMembers(room),
          chat: room.chat,
          sharedState: room.sharedState,
        })
      );

      const sysMsg = {
        id: `sys-${Date.now().toString(36)}`,
        playerId: 'SYSTEM',
        officerName: 'Bureau Dispatch',
        text: `${officerName} (${role}) connected to Squad ${room.code}.`,
        time: new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
      };
      room.chat = [...room.chat, sysMsg].slice(-50);

      broadcastRoom(room, {
        type: 'roster',
        members: serializeMembers(room),
        difficultyMode: room.difficultyMode,
      });
      broadcastRoom(room, { type: 'chat', message: sysMsg });
      return;
    }

    if (!boundRoom || !boundPlayerId) return;
    const sender = boundRoom.members.get(boundPlayerId);
    if (!sender) return;

    if (msg.type === 'presence') {
      if (typeof msg.station === 'string') sender.station = msg.station.slice(0, 32);
      if (typeof msg.officerName === 'string' && msg.officerName.trim()) {
        sender.officerName = msg.officerName.trim().slice(0, 32);
      }
      if (typeof msg.role === 'string' && msg.role.trim()) {
        sender.role = msg.role.trim().slice(0, 32);
      }
      broadcastRoom(boundRoom, {
        type: 'roster',
        members: serializeMembers(boundRoom),
        difficultyMode: boundRoom.difficultyMode,
      });
      return;
    }

    if (msg.type === 'difficulty') {
      boundRoom.difficultyMode = msg.difficultyMode === 'inspector' ? 'inspector' : 'hardcore';
      broadcastRoom(boundRoom, {
        type: 'difficulty',
        difficultyMode: boundRoom.difficultyMode,
        fromOfficer: sender.officerName,
      });
      return;
    }

    if (msg.type === 'clue' && msg.clue && typeof msg.clue.id === 'string') {
      boundRoom.sharedState.discoveredClues[msg.clue.id] = msg.clue;
      broadcastRoom(
        boundRoom,
        { type: 'clue', clue: msg.clue, fromOfficer: sender.officerName },
        ws
      );
      return;
    }

    if (msg.type === 'board_sync' && Array.isArray(msg.boardCards) && Array.isArray(msg.boardStrings)) {
      boundRoom.sharedState.boardCards = msg.boardCards;
      boundRoom.sharedState.boardStrings = msg.boardStrings;
      broadcastRoom(
        boundRoom,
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
      boundRoom.sharedState.crackedSuspects[msg.suspectId] = true;
      broadcastRoom(
        boundRoom,
        { type: 'suspect_crack', suspectId: msg.suspectId, fromOfficer: sender.officerName },
        ws
      );
      return;
    }

    if (msg.type === 'deduction' && typeof msg.deductionId === 'string') {
      boundRoom.sharedState.verifiedDeductions[msg.deductionId] = true;
      broadcastRoom(
        boundRoom,
        { type: 'deduction', deductionId: msg.deductionId, fromOfficer: sender.officerName },
        ws
      );
      return;
    }

    if (msg.type === 'chat') {
      const text = String(msg.text || '').trim().slice(0, 280);
      if (!text) return;
      const chatEntry = {
        id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        playerId: sender.playerId,
        officerName: sender.officerName,
        text,
        time: new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        isSystem: false,
      };
      boundRoom.chat = [...boundRoom.chat, chatEntry].slice(-50);
      broadcastRoom(boundRoom, { type: 'chat', message: chatEntry });
      return;
    }

    if (msg.type === 'launch') {
      broadcastRoom(boundRoom, {
        type: 'launch',
        difficultyMode: boundRoom.difficultyMode,
        fromOfficer: sender.officerName,
      });
      return;
    }

    if (msg.type === 'conviction') {
      const sysMsg = {
        id: `conv-${Date.now().toString(36)}`,
        playerId: 'SYSTEM',
        officerName: 'Sessions Court No. 4',
        text: `SQUAD CONVICTION SECURED by ${sender.officerName} — Grade ${msg.grade || 'A'} (${msg.credibility || 100}% Credibility)!`,
        time: new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
      };
      boundRoom.chat = [...boundRoom.chat, sysMsg].slice(-50);
      broadcastRoom(boundRoom, { type: 'chat', message: sysMsg });
      broadcastRoom(
        boundRoom,
        {
          type: 'conviction',
          officerName: sender.officerName,
          grade: msg.grade,
          credibility: msg.credibility,
        },
        ws
      );
    }
  });

  ws.on('close', () => {
    if (!boundRoom || !boundPlayerId) return;
    const member = boundRoom.members.get(boundPlayerId);
    if (!member || member.ws !== ws) return;

    boundRoom.members.delete(boundPlayerId);
    const sysMsg = {
      id: `leave-${Date.now().toString(36)}`,
      playerId: 'SYSTEM',
      officerName: 'Bureau Dispatch',
      text: `${member.officerName} stepped offline.`,
      time: new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      isSystem: true,
    };
    boundRoom.chat = [...boundRoom.chat, sysMsg].slice(-50);

    broadcastRoom(boundRoom, {
      type: 'roster',
      members: serializeMembers(boundRoom),
      difficultyMode: boundRoom.difficultyMode,
    });
    broadcastRoom(boundRoom, { type: 'chat', message: sysMsg });
    scheduleCleanupIfEmpty(boundRoom);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[PROJECT CID] Realtime Multiplayer & Leaderboard Server listening on http://${HOST}:${PORT}`);
  console.log(`[PROJECT CID] Persisted Runs: ${dbState.runs.length} (${DB_FILE})`);
});
