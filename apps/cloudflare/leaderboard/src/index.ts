interface LeaderboardRow {
  id: string;
  officer_name: string;
  rank: string;
  mode: string;
  grade: string;
  credibility: number;
  resources_saved: number;
  elapsed_seconds: number;
  first_try: number;
  squad_code: string | null;
  completed_at: string;
}

interface LeaderboardRun {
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

const CACHE_KEY_URL = 'https://cid-internal-cache.local/api/leaderboard';
let schemaEnsured = false;

async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaEnsured) return;
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS leaderboard_runs (
        id TEXT PRIMARY KEY,
        officer_name TEXT NOT NULL,
        rank TEXT NOT NULL,
        mode TEXT NOT NULL,
        grade TEXT NOT NULL,
        credibility INTEGER NOT NULL,
        resources_saved INTEGER NOT NULL,
        elapsed_seconds INTEGER NOT NULL,
        first_try INTEGER NOT NULL,
        squad_code TEXT,
        completed_at TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )`
    ),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_leaderboard_created ON leaderboard_runs(created_at DESC)'
    ),
    db.prepare(
      `INSERT OR IGNORE INTO leaderboard_runs (
        id, officer_name, rank, mode, grade, credibility, resources_saved, elapsed_seconds, first_try, squad_code, completed_at, created_at
      ) VALUES
        ('seed-1', 'DCP R. Sawant', 'DCP Special Crime', 'hardcore', 'S', 100, 5, 3840, 1, 'MUM-0091', '2026-12-06', 1765000001000),
        ('seed-2', 'Meera_Forensics', 'ACP Special Crime', 'hardcore', 'S', 100, 4, 4120, 1, 'BLR-7742', '2026-12-07', 1765000002000),
        ('seed-3', 'Pune_NightWatch', 'Senior PI', 'hardcore', 'S', 95, 4, 3290, 1, 'PUN-2104', '2026-12-07', 1765000003000),
        ('seed-4', 'Vikram_221B', 'Senior PI', 'hardcore', 'A', 85, 3, 4680, 0, 'LDN-3308', '2026-12-05', 1765000004000),
        ('seed-5', 'Ananya_SCB', 'Inspector', 'inspector', 'A', 90, 2, 2910, 1, NULL, '2026-12-08', 1765000005000)`
    ),
  ]);
  schemaEnsured = true;
}

function mapRow(row: LeaderboardRow): LeaderboardRun {
  return {
    id: row.id,
    officerName: row.officer_name,
    rank: row.rank,
    mode: row.mode === 'inspector' ? 'inspector' : 'hardcore',
    grade: row.grade === 'S' || row.grade === 'A' ? row.grade : 'B',
    credibility: row.credibility,
    resourcesSaved: row.resources_saved,
    elapsedSeconds: row.elapsed_seconds,
    firstTry: Boolean(row.first_try),
    ...(row.squad_code ? { squadCode: row.squad_code } : {}),
    completedAt: row.completed_at,
  };
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function withCors(res: Response): Response {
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

function sanitizeSquadCode(raw: unknown): string | undefined {
  let text = String(raw || '').trim();
  const match = text.match(/[?&]squad=([^&#\s]+)/i);
  if (match) text = decodeURIComponent(match[1]);
  const cleaned = text.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^\d{4}$/.test(cleaned)) return `SCB-${cleaned}`;
  const compact = cleaned.match(/^([A-Z]{2,5})(\d{4})$/);
  if (compact) return `${compact[1]}-${compact[2]}`;
  if (!/^[A-Z0-9-]{4,12}$/.test(cleaned)) return undefined;
  return cleaned;
}

function computeRankPosition(runs: LeaderboardRun[], targetId: string): number {
  const sorted = [...runs].sort(
    (a, b) =>
      Number(b.firstTry) - Number(a.firstTry) ||
      b.credibility - a.credibility ||
      b.resourcesSaved - a.resourcesSaved ||
      a.elapsedSeconds - b.elapsedSeconds
  );
  const idx = sorted.findIndex((r) => r.id === targetId);
  return idx >= 0 ? idx + 1 : sorted.length;
}

async function queryRuns(db: D1Database): Promise<LeaderboardRun[]> {
  const result = await db
    .prepare(
      `SELECT id, officer_name, rank, mode, grade, credibility, resources_saved, elapsed_seconds, first_try, squad_code, completed_at
       FROM leaderboard_runs
       ORDER BY created_at DESC
       LIMIT 200`
    )
    .all<LeaderboardRow>();
  return (result.results || []).map(mapRow);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const res = await handleLeaderboardRequest(request, env, ctx);
    return withCors(res);
  },
};

async function handleLeaderboardRequest(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
    const url = new URL(request.url);
    await ensureSchema(env.LEADERBOARD_DB);

    if (request.method === 'GET' && url.pathname === '/api/leaderboard/health') {
      const row = await env.LEADERBOARD_DB.prepare(
        'SELECT COUNT(*) as totalRuns FROM leaderboard_runs'
      ).first<{ totalRuns: number }>();
      return Response.json({ ok: true, totalRuns: row?.totalRuns ?? 0 });
    }

    if (request.method === 'GET' && url.pathname === '/api/leaderboard') {
      const cache = caches.default;
      const cacheReq = new Request(CACHE_KEY_URL);
      const cached = await cache.match(cacheReq);
      if (cached) {
        return cached;
      }

      const runs = await queryRuns(env.LEADERBOARD_DB);
      const response = Response.json(
        { ok: true, runs },
        {
          headers: {
            'Cache-Control': 'public, max-age=15',
          },
        }
      );
      ctx.waitUntil(cache.put(cacheReq, response.clone()));
      return response;
    }

    if (request.method === 'POST' && url.pathname === '/api/leaderboard/submit') {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) {
        return Response.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
      }

      const officerName = String(body.officerName || '').trim().slice(0, 32);
      if (!officerName) {
        return Response.json({ ok: false, error: 'officerName is required.' }, { status: 400 });
      }

      const mode: 'inspector' | 'hardcore' =
        body.mode === 'inspector' ? 'inspector' : 'hardcore';
      const grade: 'S' | 'A' | 'B' =
        body.grade === 'S' || body.grade === 'A' || body.grade === 'B' ? body.grade : 'B';
      const credibility = Math.max(25, Math.min(100, Math.round(Number(body.credibility) || 75)));
      const resourcesSaved = Math.max(0, Math.min(7, Math.round(Number(body.resourcesSaved) || 0)));
      const elapsedSeconds = Math.max(
        0,
        Math.min(86400, Math.round(Number(body.elapsedSeconds) || 0))
      );
      const firstTry = Boolean(body.firstTry) ? 1 : 0;
      const squadCode = sanitizeSquadCode(body.squadCode);
      const rank = String(
        body.rank || (credibility >= 90 ? 'Senior PI' : 'Inspector')
      ).slice(0, 32);
      const id = `run-${crypto.randomUUID().slice(0, 12)}`;
      const completedAt = new Date().toISOString().slice(0, 10);
      const createdAt = Date.now();

      await env.LEADERBOARD_DB.prepare(
        `INSERT INTO leaderboard_runs (
          id, officer_name, rank, mode, grade, credibility, resources_saved, elapsed_seconds, first_try, squad_code, completed_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          officerName,
          rank,
          mode,
          grade,
          credibility,
          resourcesSaved,
          elapsedSeconds,
          firstTry,
          squadCode ?? null,
          completedAt,
          createdAt
        )
        .run();

      // Invalidate edge cache so next read sees the newly persisted submission immediately
      ctx.waitUntil(caches.default.delete(new Request(CACHE_KEY_URL)));

      const runs = await queryRuns(env.LEADERBOARD_DB);
      const savedRun = runs.find((r) => r.id === id) || {
        id,
        officerName,
        rank,
        mode,
        grade,
        credibility,
        resourcesSaved,
        elapsedSeconds,
        firstTry: Boolean(firstTry),
        ...(squadCode ? { squadCode } : {}),
        completedAt,
      };

      return Response.json({
        ok: true,
        run: savedRun,
        rankPosition: computeRankPosition(runs, id),
        runs,
      });
    }

    return Response.json({ ok: false, error: 'Leaderboard endpoint not found.' }, { status: 404 });
}
