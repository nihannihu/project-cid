export type EvidenceKey =
  | 'cctv_e21_csmt'
  | 'cctv_e23_pantry'
  | 'e07_karjat_polaroid'
  | 'e08_door_lock_macro'
  | 'e09_uv_tray_ambient'
  | 'e13_monkey_hill_night'
  | 'phone_csmt_board'
  | 'phone_ledger_scan'
  | 'polaroid_2004_fire';

export const EVIDENCE_LQIP: Record<EvidenceKey, string> = {
  cctv_e21_csmt: 'data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAABQBACdASoYAA0APt1apkyopSOiMAgBEBuJZwAD5hotQve8zNAGgPZPGd4AAP7BzCSu0t+XZRqr04lKa79X/uVqmnic9BpanbV/ezKgBddzFOlSJx/1HaG+oIIFz9UegShvDiXp2pSXxSY06jbKNSvWzdrXDICFq02jbxOCr8Fyah4SkaJT4bE4zm8gAAAA',
  cctv_e23_pantry: 'data:image/webp;base64,UklGRq4AAABXRUJQVlA4IKIAAABQBACdASoYAA0APt1cpkyopSOiMAgBEBuJaQAD5JoYkgCkunFr0oNy4OgAAP3jquegZDesHTv39u/BvbGwV4nph3Mh6Pxg73hKU4MpJJSaIcmFI2tVj2gHpTsj3kqvF18FOq3qKZon41Zzy1OEO4jx/mf8CPXzLglWv7OfF65Gsuy4qWnNV0paz5AKQoHSiPBR1uWdIPFDYD88D3xGR2gAAAA=',
  e07_karjat_polaroid: 'data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAADwAwCdASoYAA0APt1cpkyopSOiMAgBEBuJQBWEFTwXYTFefbFSOLpwAP7CgCJ/ioWQ5RNhhJ6ZLwq0EJbMug9zsXMyqipxqOZ586W9uA3O3u2aGei9EocF7X+H6cA24Q2o8fv2IgUVAd7opSvQl7TicH0z/3+9w1bAW0Dc/dpmEGM24I+Ow+CgBRH9p2k2Q2IG40mXjEXG613M8Que2yBimiKPRaSBO0rJRtlWAAA=',
  e08_door_lock_macro: 'data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAADQAwCdASoYAA0APt1cpkyopSOiMAgBEBuJQAAKTFsB84RRzaHWWwAA+No+9+GnLPt3M0gEkao+lhWzH/whHdGzvAlVamhvYhGtSc7lqDCjw6x6/waagBQ48dslRctIBbRZ+v8oLN8pWCVny99ma0AA',
  e09_uv_tray_ambient: 'data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAABQBACdASoYAA0APt1cpkyopSOiMAgBEBuJZwC7ACMDaIOdV48uZfz9GGIAAP54Q4JheiV4Hv3NAuSjfReFw9c43HJnz8aKiNR0//lLzmERrp14LRe9Puc5Qj7BJXdQLBQYey9vrQIPFrJHCjYJM6zhNJXPwDjPYmmgAA==',
  e13_monkey_hill_night: 'data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAQBACdASoYAA0APt1cpkyopSOiMAgBEBuJZQAAYXQDUPFssXkHTGctIAD+8wdRDoYgW1BY7BfvXGfYG9a4ewfSUKQ2bIK8bPb1UJGNrInDMiMmhqXoDDfVfhkHgTjAAAA=',
  phone_csmt_board: 'data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAADwBACdASoYABIAPt1iqU+opSOiKAqpEBuJZQC3va+Az5ckv6skdQ7QlHoSM7fg0AAA/u7gN+Oh30p3PKro4lZdRHYw7bWgjE4IAd451IIaqYHL5XqFoWA89MTSHsPtnXqTeG/LleM4qwyHWW6lUnQq9gHscfZUK45KxmuAqHlX2SbcPDDIegJZFfJwA8D3c+TfWqeQPGqXKv44YkDPnI+VSn255YEHPAAAAA==',
  phone_ledger_scan: 'data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAAAwBQCdASoYABIAPt1irE8opaSiKAqpEBuJYwCdABEalrCB9MtS9l7w5EyEpbtoe6t2KAD+7FvH6+7w5hq+wP6Vp3xtJqI3izfjf/hqPOT/kw9L+PJYMWHjUgVvXqhqcXWYcyv8NEPoUUUf0nw60Wfw4et+vbdbClMGg7VHikus0hnJ6yVH88TnqqmxA9s9depmNb9V1Xs/OYmF/5dJz7RDYdtPMjz4Qc7IAA==',
  polaroid_2004_fire: 'data:image/webp;base64,UklGRsYAAABXRUJQVlA4ILoAAABQBQCdASoYABIAPt1kqE+opSOiKAqpEBuJaQAFEp7zCNg4Hskx/LtN8wFtuFqMoNBNN+AA/t1mHBoB50546i6m478rc8WcWGVDkhtPxFRwUOZXo7PkqLt4169Z+V+mAnaqfXFAqWvWyJ/l66WOyZe7xtlUTYQCxKLGptrM2FOoNvm8yYp8vwYkgwRlmJEY0XolV9oZX732KkWXQY/8dDooWJaMepxV7fbAhcJSi0FTdiDGXLB/b8NAAAA=',
};

const ALL_EVIDENCE_KEYS: EvidenceKey[] = [
  'e07_karjat_polaroid',
  'e09_uv_tray_ambient',
  'e08_door_lock_macro',
  'e13_monkey_hill_night',
  'phone_csmt_board',
  'phone_ledger_scan',
  'cctv_e21_csmt',
  'cctv_e23_pantry',
  'polaroid_2004_fire',
];

const LOBBY_PRIORITY_KEYS: EvidenceKey[] = [
  'e07_karjat_polaroid',
  'phone_ledger_scan',
  'cctv_e21_csmt',
  'polaroid_2004_fire',
];

const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();
let preloaderStarted = false;

/**
 * Resolves a root-relative public asset path against Vite's BASE_URL so builds work at both '/' and './'.
 */
export function resolveAssetUrl(path: string): string {
  if (/^(https?:|data:|blob:|\.?\.\/)/i.test(path)) return path;
  const clean = path.replace(/^\/+/, '');
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  if (base === './' || base === '.') return `./${clean}`;
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

export function evidenceUrl(key: EvidenceKey, variant: 'full' | 'thumb' = 'full'): string {
  const path = variant === 'thumb' ? `/evidence/thumb/${key}.webp` : `/evidence/${key}.webp`;
  return resolveAssetUrl(path);
}

export function extractEvidenceKey(src: string): EvidenceKey | null {
  const match = src.match(/\/evidence\/(?:thumb\/)?([a-z0-9_]+)\.webp(?:\?.*)?$/i);
  if (!match) return null;
  const candidate = match[1] as EvidenceKey;
  return candidate in EVIDENCE_LQIP ? candidate : null;
}

export function getLqipForUrl(src: string): string | undefined {
  const key = extractEvidenceKey(src);
  return key ? EVIDENCE_LQIP[key] : undefined;
}

/**
 * Loads and decodes an evidence image into browser RAM once, deduplicating parallel callers.
 */
export function loadEvidenceImage(src: string): Promise<HTMLImageElement> {
  const resolvedSrc = resolveAssetUrl(src);
  const cached = imagePromiseCache.get(resolvedSrc);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';

    const finish = async () => {
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Some formats/browsers reject decode() right before paint; onload already succeeded.
        }
      }
      resolve(img);
    };

    img.onload = () => {
      void finish();
    };
    img.onerror = () => {
      imagePromiseCache.delete(resolvedSrc);
      reject(new Error(`Failed to load evidence image: ${resolvedSrc}`));
    };
    img.src = resolvedSrc;
  });

  imagePromiseCache.set(resolvedSrc, promise);
  return promise;
}

export function isEvidenceCached(src: string): boolean {
  return imagePromiseCache.has(resolveAssetUrl(src));
}

function scheduleIdle(task: () => void, fallbackDelayMs = 250): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(task, { timeout: 1500 });
  } else {
    window.setTimeout(task, fallbackDelayMs);
  }
}

/**
 * Priority-tiered preloader:
 * 1) Immediate lobby cover thumbnails
 * 2) Remaining card/3D texture thumbnails during first idle slice
 * 3) Sequential full-resolution forensic prints in idle slices for 0ms station switches
 */
export function preloadEvidenceAssets(): void {
  if (preloaderStarted || typeof window === 'undefined') return;
  preloaderStarted = true;

  for (const key of LOBBY_PRIORITY_KEYS) {
    void loadEvidenceImage(evidenceUrl(key, 'thumb')).catch(() => undefined);
  }

  scheduleIdle(() => {
    for (const key of ALL_EVIDENCE_KEYS) {
      if (!LOBBY_PRIORITY_KEYS.includes(key)) {
        void loadEvidenceImage(evidenceUrl(key, 'thumb')).catch(() => undefined);
      }
    }

    let idx = 0;
    const warmNextFull = () => {
      if (idx >= ALL_EVIDENCE_KEYS.length) return;
      const key = ALL_EVIDENCE_KEYS[idx++];
      void loadEvidenceImage(evidenceUrl(key, 'full'))
        .catch(() => undefined)
        .finally(() => {
          scheduleIdle(warmNextFull, 120);
        });
    };
    scheduleIdle(warmNextFull, 300);
  }, 250);
}
