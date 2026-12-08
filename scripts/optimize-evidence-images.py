from __future__ import annotations

import base64
import io
import os
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
EVIDENCE_DIR = ROOT / "apps" / "client" / "public" / "evidence"
THUMB_DIR = EVIDENCE_DIR / "thumb"
TS_OUT = ROOT / "apps" / "client" / "src" / "utils" / "evidenceAssets.ts"

EVIDENCE_KEYS = [
    "cctv_e21_csmt",
    "cctv_e23_pantry",
    "e07_karjat_polaroid",
    "e08_door_lock_macro",
    "e09_uv_tray_ambient",
    "e13_monkey_hill_night",
    "phone_csmt_board",
    "phone_ledger_scan",
    "polaroid_2004_fire",
]


def resize_to_max_width(img: Image.Image, max_width: int) -> Image.Image:
    if img.width <= max_width:
        return img.copy()
    ratio = max_width / float(img.width)
    new_height = max(1, round(img.height * ratio))
    return img.resize((max_width, new_height), Image.Resampling.LANCZOS)


def encode_webp_bytes(img: Image.Image, quality: int) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=6)
    return buf.getvalue()


def main() -> None:
    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    TS_OUT.parent.mkdir(parents=True, exist_ok=True)

    total_jpg = 0
    total_full_webp = 0
    total_thumb_webp = 0
    lqip_map: dict[str, str] = {}

    print(f"{'Key':<24} {'JPG':>9} {'Full WebP':>11} {'Thumb WebP':>12} {'Savings':>9}")
    print("-" * 70)

    for key in EVIDENCE_KEYS:
        jpg_path = EVIDENCE_DIR / f"{key}.jpg"
        if not jpg_path.exists():
            raise FileNotFoundError(f"Missing source JPEG: {jpg_path}")

        jpg_bytes = jpg_path.stat().st_size
        total_jpg += jpg_bytes

        with Image.open(jpg_path) as raw:
            rgb = raw.convert("RGB")

            # 1. Full forensic WebP (max width 1152px, quality tuned <= 160 KB)
            full_img = resize_to_max_width(rgb, 1152)
            q_full = 68
            full_bytes = encode_webp_bytes(full_img, q_full)
            while len(full_bytes) >= 160 * 1024 and q_full > 52:
                q_full -= 4
                full_bytes = encode_webp_bytes(full_img, q_full)
            (EVIDENCE_DIR / f"{key}.webp").write_bytes(full_bytes)
            total_full_webp += len(full_bytes)

            # 2. Fast card / 3D texture thumbnail WebP (max width 400px, <= 32 KB)
            thumb_img = resize_to_max_width(rgb, 400)
            q_thumb = 66
            thumb_bytes = encode_webp_bytes(thumb_img, q_thumb)
            while len(thumb_bytes) >= 32 * 1024 and q_thumb > 50:
                q_thumb -= 4
                thumb_bytes = encode_webp_bytes(thumb_img, q_thumb)
            (THUMB_DIR / f"{key}.webp").write_bytes(thumb_bytes)
            total_thumb_webp += len(thumb_bytes)

            # 3. 24px inline LQIP WebP data URI for 0 ms blur-up paint
            lqip_img = resize_to_max_width(rgb, 24)
            lqip_bytes = encode_webp_bytes(lqip_img, 45)
            lqip_b64 = base64.b64encode(lqip_bytes).decode("ascii")
            lqip_map[key] = f"data:image/webp;base64,{lqip_b64}"

        savings_pct = (1.0 - (len(full_bytes) + len(thumb_bytes)) / float(jpg_bytes)) * 100.0
        print(
            f"{key:<24} {jpg_bytes/1024:>7.1f}KB {len(full_bytes)/1024:>9.1f}KB {len(thumb_bytes)/1024:>10.1f}KB {savings_pct:>8.1f}%"
        )

    combined = total_full_webp + total_thumb_webp
    overall_savings = (1.0 - combined / float(total_jpg)) * 100.0
    print("-" * 70)
    print(
        f"{'TOTAL':<24} {total_jpg/1024:>7.1f}KB {total_full_webp/1024:>9.1f}KB {total_thumb_webp/1024:>10.1f}KB {overall_savings:>8.1f}%"
    )

    assert overall_savings > 87.0, f"Expected >87% reduction, got {overall_savings:.1f}%"
    assert combined < 1_500_000, f"Combined WebP budget exceeded: {combined} bytes"

    lqip_lines = ",\n".join(f"  {key}: '{uri}'" for key, uri in lqip_map.items())
    ts_content = f"""export type EvidenceKey =
  | 'cctv_e21_csmt'
  | 'cctv_e23_pantry'
  | 'e07_karjat_polaroid'
  | 'e08_door_lock_macro'
  | 'e09_uv_tray_ambient'
  | 'e13_monkey_hill_night'
  | 'phone_csmt_board'
  | 'phone_ledger_scan'
  | 'polaroid_2004_fire';

export const EVIDENCE_LQIP: Record<EvidenceKey, string> = {{
{lqip_lines},
}};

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

export function evidenceUrl(key: EvidenceKey, variant: 'full' | 'thumb' = 'full'): string {{
  return variant === 'thumb' ? `/evidence/thumb/${{key}}.webp` : `/evidence/${{key}}.webp`;
}}

export function extractEvidenceKey(src: string): EvidenceKey | null {{
  const match = src.match(/\\/evidence\\/(?:thumb\\/)?([a-z0-9_]+)\\.webp(?:\\?.*)?$/i);
  if (!match) return null;
  const candidate = match[1] as EvidenceKey;
  return candidate in EVIDENCE_LQIP ? candidate : null;
}}

export function getLqipForUrl(src: string): string | undefined {{
  const key = extractEvidenceKey(src);
  return key ? EVIDENCE_LQIP[key] : undefined;
}}

/**
 * Loads and decodes an evidence image into browser RAM once, deduplicating parallel callers.
 */
export function loadEvidenceImage(src: string): Promise<HTMLImageElement> {{
  const cached = imagePromiseCache.get(src);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {{
    const img = new Image();
    img.decoding = 'async';

    const finish = async () => {{
      if (typeof img.decode === 'function') {{
        try {{
          await img.decode();
        }} catch {{
          // Some formats/browsers reject decode() right before paint; onload already succeeded.
        }}
      }}
      resolve(img);
    }};

    img.onload = () => {{
      void finish();
    }};
    img.onerror = () => {{
      imagePromiseCache.delete(src);
      reject(new Error(`Failed to load evidence image: ${{src}}`));
    }};
    img.src = src;
  }});

  imagePromiseCache.set(src, promise);
  return promise;
}}

export function isEvidenceCached(src: string): boolean {{
  return imagePromiseCache.has(src);
}}

function scheduleIdle(task: () => void, fallbackDelayMs = 250): void {{
  if (typeof window === 'undefined') return;
  const win = window as Window & {{
    requestIdleCallback?: (cb: () => void, opts?: {{ timeout: number }}) => number;
  }};
  if (typeof win.requestIdleCallback === 'function') {{
    win.requestIdleCallback(task, {{ timeout: 1500 }});
  }} else {{
    window.setTimeout(task, fallbackDelayMs);
  }}
}}

/**
 * Priority-tiered preloader:
 * 1) Immediate lobby cover thumbnails
 * 2) Remaining card/3D texture thumbnails during first idle slice
 * 3) Sequential full-resolution forensic prints in idle slices for 0ms station switches
 */
export function preloadEvidenceAssets(): void {{
  if (preloaderStarted || typeof window === 'undefined') return;
  preloaderStarted = true;

  for (const key of LOBBY_PRIORITY_KEYS) {{
    void loadEvidenceImage(evidenceUrl(key, 'thumb')).catch(() => undefined);
  }}

  scheduleIdle(() => {{
    for (const key of ALL_EVIDENCE_KEYS) {{
      if (!LOBBY_PRIORITY_KEYS.includes(key)) {{
        void loadEvidenceImage(evidenceUrl(key, 'thumb')).catch(() => undefined);
      }}
    }}

    let idx = 0;
    const warmNextFull = () => {{
      if (idx >= ALL_EVIDENCE_KEYS.length) return;
      const key = ALL_EVIDENCE_KEYS[idx++];
      void loadEvidenceImage(evidenceUrl(key, 'full'))
        .catch(() => undefined)
        .finally(() => {{
          scheduleIdle(warmNextFull, 120);
        }});
    }};
    scheduleIdle(warmNextFull, 300);
  }}, 250);
}}
"""
    TS_OUT.write_text(ts_content, encoding="utf-8")
    print(f"Wrote {TS_OUT}")

    # Remove legacy bloated JPEGs after full validation succeeds
    for key in EVIDENCE_KEYS:
        jpg_path = EVIDENCE_DIR / f"{key}.jpg"
        if jpg_path.exists():
            jpg_path.unlink()
    print(f"Removed {len(EVIDENCE_KEYS)} legacy JPEGs from {EVIDENCE_DIR}")


if __name__ == "__main__":
    main()
