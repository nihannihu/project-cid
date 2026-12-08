interface ChargeSheetDraft {
  count1Accused?: string;
  count1Method?: string;
  count1Time?: string;
  count1Motive?: string;
  count1Exhibits?: string[];
  count2Accused?: string;
  count2Action?: string;
  count2Exhibits?: string[];
  count3Accused?: string;
  count3Action?: string;
  count3Exhibits?: string[];
}

function verifyCase0418ChargeSheet(draft: ChargeSheetDraft) {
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

  const VALID_MURDER = new Set([
    'E-07',
    'E-09',
    'E-11',
    'E-12',
    'E-15',
    'E-27',
    'E-28',
    'INF-02',
    'INT-03',
  ]);
  const VALID_CONSPIRACY = new Set(['E-05B', 'E-06', 'E-08', 'E-10', 'E-27', 'INF-01', 'INT-02']);
  const VALID_THEFT = new Set([
    'E-10',
    'E-13',
    'E-18',
    'E-19',
    'E-23',
    'E-24',
    'E-25',
    'E-26',
    'INT-01',
  ]);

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

  if (
    draft.count2Accused !== 'devendra' ||
    draft.count2Action !== 'tkey-watch-stage' ||
    c2ValidCount < 2
  ) {
    return {
      ok: false,
      title: 'COUNT II DEFICIENCY — LOCKED ROOM STAGING',
      reason:
        'Verify the railwayman responsible for the exterior T-Key #04 lock tampering and attach at least 2 corroborating exhibits.',
      hint: 'Pair Devendra Kulkarni with E-05B, E-08, E-10, INF-01, or INT-02.',
    };
  }

  if (
    draft.count3Accused !== 'suresh' ||
    draft.count3Action !== 'culvert-drop-2158' ||
    c3ValidCount < 2
  ) {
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Live Squads & WebSocket War Room (Service Binding -> cid-warroom-worker + Durable Objects)
    if (pathname.startsWith('/api/squads/') || pathname.startsWith('/ws/warroom/')) {
      return env.WARROOM_SERVICE.fetch(request);
    }

    // 2. Persistent Leaderboard (Service Binding -> cid-leaderboard-worker + D1 + Edge Cache)
    if (pathname === '/api/leaderboard' || pathname === '/api/leaderboard/submit') {
      return env.LEADERBOARD_SERVICE.fetch(request);
    }

    // 3. Gateway & Downstream Health Check
    if (request.method === 'GET' && (pathname === '/api/health' || pathname === '/health')) {
      let totalRuns = 0;
      try {
        const lbRes = await env.LEADERBOARD_SERVICE.fetch(
          new Request('https://cid-internal.local/api/leaderboard/health')
        );
        if (lbRes.ok) {
          const lbData = (await lbRes.json()) as { totalRuns?: number };
          totalRuns = lbData.totalRuns ?? 0;
        }
      } catch {
        // Fallback smoothly if D1 health probe fails
      }
      return Response.json({
        ok: true,
        architecture: 'cloudflare-3-worker',
        totalRuns,
        services: {
          gateway: 'cid-gateway',
          warroom: 'cid-warroom-worker (Durable Objects)',
          leaderboard: 'cid-leaderboard-worker (D1 + Cache)',
        },
      });
    }

    // 4. Server-Side Case 0418 Legal Truth-Graph Validation
    if (request.method === 'POST' && pathname === '/api/cases/0418/verify-chargesheet') {
      const draft = (await request.json().catch(() => null)) as ChargeSheetDraft | null;
      if (!draft) {
        return Response.json({ ok: false, error: 'Invalid Charge Sheet JSON.' }, { status: 400 });
      }
      return Response.json(verifyCase0418ChargeSheet(draft));
    }

    // 5. Built Vite SPA & Photorealistic Evidence Assets via Workers Static Assets
    const assetRes = await env.ASSETS.fetch(request);
    if (
      assetRes.ok &&
      (pathname.startsWith('/evidence/') || pathname.startsWith('/assets/') || pathname.startsWith('/wasm/'))
    ) {
      const headers = new Headers(assetRes.headers);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }
    return assetRes;
  },
};
