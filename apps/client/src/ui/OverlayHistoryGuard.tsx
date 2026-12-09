import { useEffect, useRef } from 'react';
import { useOfficeStore } from '../store/officeStore';
import { monsoonAudio } from '../engine/audio/monsoonAudio';
import { voiceDrama } from '../engine/audio/voiceDramaEngine';

function hasAnyOverlayOpen(): boolean {
  const s = useOfficeStore.getState();
  return (
    s.workbenchOpen ||
    s.forensicsOpen ||
    s.corkboardOpen ||
    s.phoneOpen ||
    s.terminalOpen ||
    s.dispatchOpen ||
    s.interrogationOpen ||
    s.prosecutionOpen ||
    s.journalOpen ||
    s.handbookOpen
  );
}

function closeAllOverlays(): void {
  const s = useOfficeStore.getState();
  voiceDrama.stop();
  monsoonAudio.playPaperPickup();
  if (s.workbenchOpen) s.setWorkbenchOpen(false);
  if (s.forensicsOpen) s.setForensicsOpen(false);
  if (s.corkboardOpen) s.setCorkboardOpen(false);
  if (s.phoneOpen) s.setPhoneOpen(false);
  if (s.terminalOpen) s.setTerminalOpen(false);
  if (s.dispatchOpen) s.setDispatchOpen(false);
  if (s.interrogationOpen) s.setInterrogationOpen(false);
  if (s.prosecutionOpen) s.setProsecutionOpen(false);
  if (s.journalOpen) s.setJournalOpen(false);
  if (s.handbookOpen) s.setHandbookOpen(false);
}

/**
 * Intercepts browser/phone hardware Back navigation and Escape while any desk overlay is open,
 * returning players cleanly to the 3D desk instead of exiting the game.
 */
export function OverlayHistoryGuard() {
  const workbenchOpen = useOfficeStore((s) => s.workbenchOpen);
  const forensicsOpen = useOfficeStore((s) => s.forensicsOpen);
  const corkboardOpen = useOfficeStore((s) => s.corkboardOpen);
  const phoneOpen = useOfficeStore((s) => s.phoneOpen);
  const terminalOpen = useOfficeStore((s) => s.terminalOpen);
  const dispatchOpen = useOfficeStore((s) => s.dispatchOpen);
  const interrogationOpen = useOfficeStore((s) => s.interrogationOpen);
  const prosecutionOpen = useOfficeStore((s) => s.prosecutionOpen);
  const journalOpen = useOfficeStore((s) => s.journalOpen);
  const handbookOpen = useOfficeStore((s) => s.handbookOpen);

  const anyOverlayOpen =
    workbenchOpen ||
    forensicsOpen ||
    corkboardOpen ||
    phoneOpen ||
    terminalOpen ||
    dispatchOpen ||
    interrogationOpen ||
    prosecutionOpen ||
    journalOpen ||
    handbookOpen;

  const wasOpenRef = useRef(false);
  const closedByPopRef = useRef(false);
  const suppressPopRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (anyOverlayOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      try {
        const state = window.history.state as { cidOverlay?: boolean } | null;
        if (!state?.cidOverlay) {
          window.history.pushState({ cidOverlay: true }, '');
        }
      } catch {
        // Ignore history restrictions in sandboxed embeds.
      }
      return;
    }

    if (!anyOverlayOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const popped = closedByPopRef.current;
      closedByPopRef.current = false;
      if (!popped) {
        try {
          const state = window.history.state as { cidOverlay?: boolean } | null;
          if (state?.cidOverlay) {
            suppressPopRef.current = true;
            window.history.back();
          }
        } catch {
          // Ignore history restrictions in sandboxed embeds.
        }
      }
    }
  }, [anyOverlayOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPopState = () => {
      if (suppressPopRef.current) {
        suppressPopRef.current = false;
        return;
      }
      if (!hasAnyOverlayOpen()) return;
      closedByPopRef.current = true;
      closeAllOverlays();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!hasAnyOverlayOpen()) return;
      closeAllOverlays();
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return null;
}
