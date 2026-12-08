import { useEffect } from 'react';

interface FullscreenDoc extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void>;
}

interface FullscreenEl extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void>;
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920;
}

export async function requestFullscreenLandscape(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as FullscreenEl;
  let entered = false;
  try {
    if (!isFullscreenActive()) {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        entered = true;
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        entered = true;
      }
    } else {
      entered = true;
    }
  } catch {
    // Graceful fallback if browser requires direct gesture or disallows fullscreen
  }

  try {
    const orientation = (
      window.screen as unknown as { orientation?: { lock?: (mode: string) => Promise<void> } }
    ).orientation;
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Desktop / iOS Safari browsers silently ignore orientation lock
  }

  return entered;
}

export async function toggleFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  if (isFullscreenActive()) {
    try {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
      return false;
    } catch {
      return isFullscreenActive();
    }
  }
  return requestFullscreenLandscape();
}

/**
 * Silent auto-fullscreen controller for mobile players (zero nag/permission popup):
 * triggers browser Fullscreen + Landscape orientation seamlessly on the player's first tap.
 */
export function MobileOrientationGate() {
  useEffect(() => {
    if (!isMobileViewport()) return;

    const onFirstTap = () => {
      if (!isFullscreenActive() && isMobileViewport()) {
        void requestFullscreenLandscape();
      }
    };

    window.addEventListener('pointerdown', onFirstTap, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstTap);
    };
  }, []);

  return null;
}
