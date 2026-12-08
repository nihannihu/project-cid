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

/**
 * Enters standard browser fullscreen on desktop/PC without altering screen orientation.
 * Browser security policies disallow unprompted fullscreen without a user gesture in standard tabs,
 * so DesktopAutoFullscreen attempts on load and seamlessly fulfills on first click/keypress.
 */
export async function requestDesktopFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined' || isFullscreenActive()) {
    return isFullscreenActive();
  }
  const el = document.documentElement as FullscreenEl;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Gracefully ignored if browser requires direct user gesture
  }
  return false;
}

/**
 * Optional desktop browser fullscreen toggle without altering screen orientation.
 * Mobile devices run natively in portrait by default.
 */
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
  return requestDesktopFullscreen();
}

/**
 * PC-only automatic fullscreen controller:
 * - Never triggers on mobile/touch viewports (keeps phones strictly in portrait).
 * - Tries immediately on mount and completes on first pointerdown/keydown if browser blocks load-time fullscreen.
 * - Stops trying if user explicitly exits fullscreen (e.g. Escape key).
 */
export function DesktopAutoFullscreen() {
  useEffect(() => {
    if (isMobileViewport()) return;

    let hasEnteredFullscreen = isFullscreenActive();
    let dismissed = false;

    const cleanupGestureListeners = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };

    const onFullscreenChange = () => {
      const active = isFullscreenActive();
      if (active) {
        hasEnteredFullscreen = true;
        cleanupGestureListeners();
      } else if (hasEnteredFullscreen) {
        dismissed = true;
        cleanupGestureListeners();
      }
    };

    const onFirstGesture = () => {
      if (dismissed || isMobileViewport() || isFullscreenActive()) {
        cleanupGestureListeners();
        return;
      }
      void requestDesktopFullscreen().then((ok) => {
        if (ok) cleanupGestureListeners();
      });
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    if (!hasEnteredFullscreen) {
      void requestDesktopFullscreen().then((ok) => {
        if (ok) cleanupGestureListeners();
      });
      window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
    }

    return () => {
      cleanupGestureListeners();
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, []);

  return null;
}
