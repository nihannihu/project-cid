import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  CloudLightning,
  FileText,
  LampDesk,
  LayoutGrid,
  Maximize2,
  MessageSquare,
  Microscope,
  Minimize2,
  Monitor,
  NotebookPen,
  Phone,
  PhoneCall,
  RotateCcw,
  Scale,
  Send,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { type StationId, useOfficeStore } from '../store/officeStore';
import { monsoonAudio } from '../engine/audio/monsoonAudio';
import { warRoomClient } from '../network/warRoomClient';
import { PHYSICAL_EXHIBITS } from '../stations/desk/exhibitsData';
import { FORENSIC_CLUES } from '../stations/forensics/forensicData';
import { formatDuration } from './lobbyData';
import { isFullscreenActive, toggleFullscreen } from './MobileOrientationGate';

const STATIONS: { id: StationId; label: string; key: string }[] = [
  { id: 'overview', label: 'Desk', key: '1' },
  { id: 'dossier', label: 'File', key: '2' },
  { id: 'corkboard', label: 'Board', key: '3' },
  { id: 'terminal', label: 'Terminal', key: '4' },
  { id: 'phone', label: 'Phone', key: '5' },
  { id: 'window', label: 'Window', key: '6' },
];

export function DiegeticHUD() {
  const enteredOffice = useOfficeStore((s) => s.enteredOffice);
  const activeStation = useOfficeStore((s) => s.activeStation);
  const setActiveStation = useOfficeStore((s) => s.setActiveStation);
  const hoveredProp = useOfficeStore((s) => s.hoveredProp);
  const lampOn = useOfficeStore((s) => s.lampOn);
  const toggleLamp = useOfficeStore((s) => s.toggleLamp);
  const phoneRinging = useOfficeStore((s) => s.phoneRinging);
  const setPhoneRinging = useOfficeStore((s) => s.setPhoneRinging);
  const triggerLightning = useOfficeStore((s) => s.triggerLightning);
  const handbookOpen = useOfficeStore((s) => s.handbookOpen);
  const setHandbookOpen = useOfficeStore((s) => s.setHandbookOpen);
  const showTelemetry = useOfficeStore((s) => s.showTelemetry);
  const telemetry = useOfficeStore((s) => s.telemetry);
  const qualityTier = useOfficeStore((s) => s.qualityTier);
  const audioMuted = useOfficeStore((s) => s.audioMuted);
  const toggleMute = useOfficeStore((s) => s.toggleMute);
  const audioMix = useOfficeStore((s) => s.audioMix);
  const zoomLevel = useOfficeStore((s) => s.zoomLevel);
  const adjustZoom = useOfficeStore((s) => s.adjustZoom);
  const resetInspectView = useOfficeStore((s) => s.resetInspectView);
  const workbenchOpen = useOfficeStore((s) => s.workbenchOpen);
  const setWorkbenchOpen = useOfficeStore((s) => s.setWorkbenchOpen);
  const forensicsOpen = useOfficeStore((s) => s.forensicsOpen);
  const setForensicsOpen = useOfficeStore((s) => s.setForensicsOpen);
  const corkboardOpen = useOfficeStore((s) => s.corkboardOpen);
  const setCorkboardOpen = useOfficeStore((s) => s.setCorkboardOpen);
  const phoneOpen = useOfficeStore((s) => s.phoneOpen);
  const setPhoneOpen = useOfficeStore((s) => s.setPhoneOpen);
  const terminalOpen = useOfficeStore((s) => s.terminalOpen);
  const setTerminalOpen = useOfficeStore((s) => s.setTerminalOpen);
  const dispatchOpen = useOfficeStore((s) => s.dispatchOpen);
  const setDispatchOpen = useOfficeStore((s) => s.setDispatchOpen);
  const interrogationOpen = useOfficeStore((s) => s.interrogationOpen);
  const setInterrogationOpen = useOfficeStore((s) => s.setInterrogationOpen);
  const journalOpen = useOfficeStore((s) => s.journalOpen);
  const setJournalOpen = useOfficeStore((s) => s.setJournalOpen);
  const crackedSuspects = useOfficeStore((s) => s.crackedSuspects);
  const prosecutionOpen = useOfficeStore((s) => s.prosecutionOpen);
  const setProsecutionOpen = useOfficeStore((s) => s.setProsecutionOpen);
  const caseSolved = useOfficeStore((s) => s.caseSolved);
  const breakingBanner = useOfficeStore((s) => s.breakingBanner);
  const dismissBreakingBanner = useOfficeStore((s) => s.dismissBreakingBanner);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const officerName = useOfficeStore((s) => s.officerName);
  const caseElapsedSeconds = useOfficeStore((s) => s.caseElapsedSeconds);
  const tickCaseTimer = useOfficeStore((s) => s.tickCaseTimer);
  const returnToLobby = useOfficeStore((s) => s.returnToLobby);
  const briefingSeen = useOfficeStore((s) => s.briefingSeen);
  const dismissBriefing = useOfficeStore((s) => s.dismissBriefing);
  const actBanner = useOfficeStore((s) => s.actBanner);
  const dismissActBanner = useOfficeStore((s) => s.dismissActBanner);
  const squadCode = useOfficeStore((s) => s.squadCode);
  const warRoomStatus = useOfficeStore((s) => s.warRoomStatus);
  const warRoomMembers = useOfficeStore((s) => s.warRoomMembers);
  const warRoomChat = useOfficeStore((s) => s.warRoomChat);
  const squadFeedToast = useOfficeStore((s) => s.squadFeedToast);
  const setSquadFeedToast = useOfficeStore((s) => s.setSquadFeedToast);
  const squadDrawerOpen = useOfficeStore((s) => s.squadDrawerOpen);
  const setSquadDrawerOpen = useOfficeStore((s) => s.setSquadDrawerOpen);
  const unreadSquadChatCount = useOfficeStore((s) => s.unreadSquadChatCount);
  const incomingChatPopups = useOfficeStore((s) => s.incomingChatPopups);
  const dismissChatPopup = useOfficeStore((s) => s.dismissChatPopup);

  const [squadChatText, setSquadChatText] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(isFullscreenActive);
  const chatListRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const popupTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const dossierCount = PHYSICAL_EXHIBITS.filter((ex) => Boolean(discoveredClues[ex.clue.id])).length;
  const totalDossier = PHYSICAL_EXHIBITS.length;
  const forensicCount = Object.keys(FORENSIC_CLUES).filter((id) => Boolean(discoveredClues[id])).length;
  const crackedCount = Object.keys(crackedSuspects).filter((id) => Boolean(crackedSuspects[id])).length;
  const anyOverlayOpen =
    workbenchOpen ||
    forensicsOpen ||
    corkboardOpen ||
    phoneOpen ||
    terminalOpen ||
    dispatchOpen ||
    interrogationOpen ||
    journalOpen ||
    prosecutionOpen;

  useEffect(() => {
    if (!enteredOffice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        const st = useOfficeStore.getState();
        if (st.squadDrawerOpen) {
          monsoonAudio.playPaperPickup();
          setSquadDrawerOpen(false);
          return;
        }
        if (st.prosecutionOpen) {
          monsoonAudio.playPaperPickup();
          setProsecutionOpen(false);
          return;
        }
        if (st.interrogationOpen) {
          monsoonAudio.playPaperPickup();
          setInterrogationOpen(false);
          return;
        }
        if (st.journalOpen) {
          monsoonAudio.playPaperPickup();
          setJournalOpen(false);
          return;
        }
        if (st.dispatchOpen) {
          monsoonAudio.playPaperPickup();
          setDispatchOpen(false);
          return;
        }
        if (st.corkboardOpen) {
          monsoonAudio.playPinClick();
          setCorkboardOpen(false);
          return;
        }
        if (st.terminalOpen) {
          monsoonAudio.playLampSwitch(false);
          setTerminalOpen(false);
          return;
        }
        if (st.phoneOpen) {
          monsoonAudio.playPaperPickup();
          setPhoneOpen(false);
          return;
        }
        if (st.forensicsOpen) {
          monsoonAudio.playPaperPickup();
          setForensicsOpen(false);
          return;
        }
        if (st.workbenchOpen) {
          monsoonAudio.playPaperPickup();
          setWorkbenchOpen(false);
          return;
        }
        setHandbookOpen(!st.handbookOpen);
        return;
      }

      const st = useOfficeStore.getState();
      if (
        st.workbenchOpen ||
        st.forensicsOpen ||
        st.corkboardOpen ||
        st.phoneOpen ||
        st.terminalOpen ||
        st.dispatchOpen ||
        st.interrogationOpen ||
        st.journalOpen ||
        st.prosecutionOpen
      )
        return;

      const stationMatch = STATIONS.find((s) => s.key === e.key);
      if (stationMatch) {
        monsoonAudio.playStationShift();
        setActiveStation(stationMatch.id);
        return;
      }
      if (e.key.toLowerCase() === 'l') {
        const next = !st.lampOn;
        toggleLamp();
        monsoonAudio.playLampSwitch(next);
      } else if (e.key.toLowerCase() === 't') {
        triggerLightning();
      } else if (e.key.toLowerCase() === 'r') {
        const next = !st.phoneRinging;
        setPhoneRinging(next);
        monsoonAudio.setPhoneRing(next);
      } else if (e.key.toLowerCase() === 'f') {
        monsoonAudio.playPaperPickup();
        setForensicsOpen(true);
      } else if (e.key.toLowerCase() === 'b') {
        monsoonAudio.playPinClick();
        setCorkboardOpen(true);
      } else if (e.key.toLowerCase() === 'p') {
        monsoonAudio.playPaperPickup();
        setPhoneOpen(true);
      } else if (e.key.toLowerCase() === 'c') {
        monsoonAudio.playLampSwitch(true);
        setTerminalOpen(true);
      } else if (e.key.toLowerCase() === 'g') {
        monsoonAudio.playPaperPickup();
        setProsecutionOpen(true);
      } else if (e.key.toLowerCase() === 'i') {
        monsoonAudio.playPaperPickup();
        setInterrogationOpen(true);
      } else if (e.key.toLowerCase() === 'j') {
        monsoonAudio.playPaperPickup();
        setJournalOpen(true);
      } else if (e.key.toLowerCase() === 'h') {
        setHandbookOpen(!st.handbookOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    enteredOffice,
    setActiveStation,
    toggleLamp,
    triggerLightning,
    setPhoneRinging,
    setHandbookOpen,
    setWorkbenchOpen,
    setForensicsOpen,
    setCorkboardOpen,
    setPhoneOpen,
    setTerminalOpen,
    setDispatchOpen,
    setInterrogationOpen,
    setJournalOpen,
    setProsecutionOpen,
  ]);

  useEffect(() => {
    if (enteredOffice) {
      monsoonAudio.updateMix(audioMix, audioMuted);
    }
  }, [audioMix, audioMuted, enteredOffice]);

  // 1-second active case investigation timer (paused when solved or in lobby)
  useEffect(() => {
    if (!enteredOffice || caseSolved) return;
    const id = window.setInterval(() => tickCaseTimer(), 1000);
    return () => window.clearInterval(id);
  }, [enteredOffice, caseSolved, tickCaseTimer]);

  // Auto-dismiss Act twist lower-third after 5.5s
  useEffect(() => {
    if (!actBanner) return;
    const t = window.setTimeout(() => dismissActBanner(), 5500);
    return () => window.clearTimeout(t);
  }, [actBanner, dismissActBanner]);

  // Auto-dismiss partner activity toast after 4.2s
  useEffect(() => {
    if (!squadFeedToast) return;
    const t = window.setTimeout(() => setSquadFeedToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [squadFeedToast, setSquadFeedToast]);

  // Auto-dismiss incoming team chat popups after 6.5s each
  useEffect(() => {
    const activeIds = new Set(incomingChatPopups.map((m) => m.id));
    for (const [id, timer] of popupTimersRef.current.entries()) {
      if (!activeIds.has(id)) {
        window.clearTimeout(timer);
        popupTimersRef.current.delete(id);
      }
    }
    for (const msg of incomingChatPopups) {
      if (!popupTimersRef.current.has(msg.id)) {
        const timer = window.setTimeout(() => {
          popupTimersRef.current.delete(msg.id);
          dismissChatPopup(msg.id);
        }, 6500);
        popupTimersRef.current.set(msg.id, timer);
      }
    }
  }, [incomingChatPopups, dismissChatPopup]);

  useEffect(() => {
    const timers = popupTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  // Keep Squad Comms scrolled to latest message and focus input on open
  useEffect(() => {
    if (!squadDrawerOpen) return;
    if (chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
    const t = window.setTimeout(() => chatInputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [squadDrawerOpen, warRoomChat.length]);

  if (!enteredOffice) return null;

  const handleStationClick = (id: StationId) => {
    if (activeStation !== id) {
      monsoonAudio.playStationShift();
      setActiveStation(id);
    }
  };

  const handleLamp = () => {
    const next = !lampOn;
    toggleLamp();
    monsoonAudio.playLampSwitch(next);
  };

  const handlePhone = () => {
    if (phoneRinging) {
      setPhoneRinging(false);
      monsoonAudio.setPhoneRing(false);
    }
    monsoonAudio.playPaperPickup();
    setDispatchOpen(true);
  };

  return (
    <>
      {/* LIVE REACTIVE WORLD TICKER (Positioned cleanly below top HUD bar so it never occludes Interrogate/Journal/Charge) */}
      {breakingBanner && (
        <div className="pointer-events-auto fixed top-16 sm:top-16 right-3 sm:right-6 z-[60] max-w-md w-[90vw] px-4 py-2.5 rounded-lg bg-red-950/95 backdrop-blur-md border border-red-400/70 shadow-[0_12px_40px_rgba(0,0,0,0.9)] flex items-center justify-between gap-3">
          <span className="font-mono-noir text-[11px] text-amber-100 leading-snug">
            {breakingBanner}
          </span>
          <button
            onClick={dismissBreakingBanner}
            title="Dismiss Alert"
            className="shrink-0 p-1 text-red-200 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ACT TRANSITION LOWER-THIRD BANNER */}
      {actBanner && briefingSeen && (
        <button
          onClick={dismissActBanner}
          className="pointer-events-auto fixed bottom-20 left-1/2 -translate-x-1/2 z-[55] max-w-xl w-[92vw] text-left px-5 py-3.5 rounded-lg bg-[#0d0b09]/92 backdrop-blur-md border-l-4 border-amber-400 border border-amber-600/35 shadow-[0_18px_50px_rgba(0,0,0,0.92)] cursor-pointer"
        >
          <div className="font-mono-noir text-[10px] tracking-[0.26em] uppercase text-amber-400">
            {actBanner.act} · CASE BREAKTHROUGH
          </div>
          <div className="font-serif-noir text-lg text-[#f5ecdc] font-semibold leading-tight mt-0.5">
            {actBanner.title}
          </div>
          <div className="text-xs text-stone-300 mt-0.5">{actBanner.subtitle}</div>
        </button>
      )}

      {/* SQUAD PARTNER ACTIVITY TOAST */}
      {squadFeedToast && (
        <button
          onClick={() => setSquadFeedToast(null)}
          className="pointer-events-auto fixed top-16 left-4 sm:left-7 z-[58] max-w-sm px-3.5 py-2 rounded-lg bg-[#0d1418]/92 backdrop-blur-md border border-sky-400/60 shadow-2xl text-left cursor-pointer"
        >
          <div className="font-mono-noir text-[9px] uppercase tracking-[0.2em] text-sky-300">
            Squad {squadCode} · Live Sync
          </div>
          <div className="text-xs text-sky-50 mt-0.5 leading-snug">{squadFeedToast}</div>
        </button>
      )}

      {/* INCOMING TEAM CHAT POPUPS (Auto-pop over Desk and all fullscreen stations) */}
      {incomingChatPopups.length > 0 && !squadDrawerOpen && warRoomStatus === 'connected' && (
        <div className="pointer-events-none fixed bottom-20 sm:bottom-6 right-3 sm:right-6 z-[65] w-[min(22rem,calc(100vw-1.5rem))] flex flex-col gap-2">
          {incomingChatPopups.map((msg) => (
            <div
              key={msg.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                monsoonAudio.playPaperPickup();
                setSquadDrawerOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  monsoonAudio.playPaperPickup();
                  setSquadDrawerOpen(true);
                }
              }}
              className="pointer-events-auto text-left rounded-xl bg-[#0e1217]/95 hover:bg-[#141a21]/98 backdrop-blur-md border border-emerald-400/70 shadow-[0_18px_50px_rgba(0,0,0,0.92)] px-3.5 py-2.5 cursor-pointer transition"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                  <span className="font-mono-noir text-[10px] font-bold uppercase tracking-wider text-emerald-300 truncate">
                    {msg.officerName}
                  </span>
                  <span className="font-mono-noir text-[9px] text-stone-400 shrink-0">
                    Squad {squadCode} · {msg.time}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissChatPopup(msg.id);
                  }}
                  title="Dismiss message popup"
                  className="p-0.5 text-stone-400 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs sm:text-[13px] text-stone-100 mt-1 leading-snug break-words">
                {msg.text}
              </div>
              <div className="font-mono-noir text-[9px] uppercase tracking-[0.16em] text-amber-300/85 mt-1.5">
                Tap to reply in Squad Comms
              </div>
            </div>
          ))}
        </div>
      )}

      {/* UNREAD SQUAD CHAT PILL WHEN INSIDE FULLSCREEN STATIONS */}
      {anyOverlayOpen &&
        warRoomStatus === 'connected' &&
        !squadDrawerOpen &&
        unreadSquadChatCount > 0 &&
        incomingChatPopups.length === 0 && (
          <button
            type="button"
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setSquadDrawerOpen(true);
            }}
            className="pointer-events-auto fixed bottom-5 right-3 sm:right-6 z-[63] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/90 hover:bg-emerald-900/95 backdrop-blur-md border border-emerald-400/70 text-emerald-100 font-mono-noir text-[10px] uppercase tracking-wider shadow-[0_12px_36px_rgba(0,0,0,0.85)] cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
            <span>{unreadSquadChatCount} New Squad Msg · Reply</span>
          </button>
        )}

      {/* IN-GAME SQUAD PRESENCE & COMMS DRAWER */}
      {squadDrawerOpen && warRoomStatus === 'connected' && (
        <div className="pointer-events-auto fixed top-16 left-4 sm:left-7 z-[64] w-80 max-w-[92vw] rounded-xl bg-[#0e0c0a]/95 backdrop-blur-md border border-amber-500/45 shadow-[0_24px_70px_rgba(0,0,0,0.94)] overflow-hidden">
          <div className="px-3.5 py-2.5 bg-black/50 border-b border-stone-800 flex items-center justify-between">
            <span className="font-mono-noir text-[10px] uppercase tracking-wider text-amber-300 font-bold">
              Squad {squadCode} · {warRoomMembers.length}/4 Online
            </span>
            <button
              onClick={() => setSquadDrawerOpen(false)}
              className="text-stone-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-2.5 border-b border-stone-800 space-y-1.5 max-h-36 overflow-y-auto">
            {warRoomMembers.map((m) => (
              <div
                key={m.playerId}
                className="flex items-center justify-between gap-2 font-mono-noir text-[10px] bg-black/40 px-2 py-1 rounded"
              >
                <span className="text-emerald-200 truncate">{m.officerName}</span>
                <span className="text-stone-400 shrink-0">{m.station}</span>
              </div>
            ))}
          </div>
          <div ref={chatListRef} className="h-36 overflow-y-auto p-2.5 space-y-1.5 text-[11px]">
            {warRoomChat.map((m) => (
              <div key={m.id} className={m.isSystem ? 'text-amber-300/85 font-mono-noir text-[10px]' : 'text-stone-200'}>
                {!m.isSystem && (
                  <span className="font-mono-noir text-[10px] font-bold text-sky-300 mr-1">
                    {m.officerName}:
                  </span>
                )}
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const txt = squadChatText.trim();
              if (!txt) return;
              warRoomClient.sendChat(txt);
              setSquadChatText('');
            }}
            className="p-2 border-t border-stone-800 flex gap-1.5"
          >
            <input
              ref={chatInputRef}
              type="text"
              value={squadChatText}
              onChange={(e) => setSquadChatText(e.target.value)}
              placeholder="Message squad..."
              className="flex-1 px-2 py-1 rounded bg-black/60 border border-stone-700 text-[11px] text-stone-100 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!squadChatText.trim()}
              className="px-2.5 py-1 rounded bg-amber-600/30 border border-amber-400/50 text-amber-100 cursor-pointer disabled:opacity-40"
            >
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      )}

      {/* MIDNIGHT OPENING DISPATCH BRIEFING (Shown cleanly once on fresh Case 01 entry) */}
      {!briefingSeen && Object.keys(discoveredClues).length === 0 && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#060504]/86 backdrop-blur-sm p-4">
          <div className="max-w-lg w-full rounded-[2px] bg-[#0e0c0a]/98 border border-[#c8a15a]/45 p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.96)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-noir text-[10px] tracking-[0.22em] uppercase text-[#c8a15a]">
              <span>PUNE SPECIAL CRIME BRANCH · 01:40 IST</span>
              <span className="text-[#e7dfd2]">
                OFFICER: {(officerName || 'Insp. A. Kulkarni').toUpperCase()}
              </span>
            </div>
            <h2 className="font-serif-noir text-3xl text-[#f5eee2] leading-tight">
              Carriage No. 4 — Locked From Inside
            </h2>
            <p className="text-sm text-[#c8bfb0] leading-relaxed">
              Four hours ago inside Bhor Ghat’s monsoon cloudburst, VayuGen Pharma’s Chief Compliance Officer was found dead inside First AC Coupé F on Train <span className="font-mono-noir text-[#f2eadc]">11301-S</span>—with the brass bolt locked from within and his watch shattered at <span className="font-mono-noir text-[#f2eadc]">22:11</span>.
            </p>
            <p className="text-xs text-[#948a7b] leading-relaxed">
              Your subpoenas and informant calls are strictly rationed. Examine the physical dossier, dust latent ridges, lift surveillance out of darkness, and build an airtight <span className="text-[#c8a15a]">BNSS § 193</span> Charge Sheet.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono-noir text-[10px] uppercase tracking-wider">
              <div className="px-3 py-2 rounded-[2px] bg-[#14110e] border border-[#efe7d8]/12 text-[#ded4c3]">
                1. Inspect Dossier &amp; Forensics
              </div>
              <div className="px-3 py-2 rounded-[2px] bg-[#14110e] border border-[#efe7d8]/12 text-[#ded4c3]">
                2. Query CCTNS &amp; Interrogate
              </div>
              <div className="px-3 py-2 rounded-[2px] bg-[#14110e] border border-[#efe7d8]/12 text-[#c8a15a]">
                3. File BNSS § 193 Charge
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#efe7d8]/12">
              <span className="font-mono-noir text-[10px] uppercase tracking-[0.18em] text-[#857b6d]">
                Protocol: <strong className="text-[#c8a15a]">{difficultyMode.toUpperCase()}</strong>
              </span>
              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  dismissBriefing();
                }}
                className="px-6 py-2.5 rounded-[2px] bg-[#c8a15a] hover:bg-[#d8b572] text-[#090806] font-mono-noir text-xs font-semibold tracking-[0.2em] uppercase cursor-pointer transition"
              >
                Begin Investigation
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-inset">
      {/* TOP BAR — Pure Frameless Cinema Header (Zero Clipping on Portrait & Landscape) */}
      <div className="flex flex-col gap-1.5 px-3 sm:px-6 pt-2.5 sm:pt-4 bg-gradient-to-b from-black/60 via-black/25 to-transparent pb-4 sm:pb-7">
        <div className="flex items-center justify-between gap-2">
          {/* Left Identity & Timer */}
          <div className="pointer-events-auto flex items-center gap-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] min-w-0">
            <button
              onClick={() => {
                monsoonAudio.playPaperPickup();
                returnToLobby();
              }}
              title="Return to Bureau HQ Lobby"
              className="p-1.5 rounded border border-stone-700/60 bg-black/45 text-stone-300 hover:text-amber-200 hover:border-amber-500/50 transition cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <div className="min-w-0">
              <div className="font-mono-noir text-[9.5px] sm:text-[10px] tracking-[0.18em] sm:tracking-[0.24em] uppercase text-amber-300/85 whitespace-nowrap">
                CID · {difficultyMode.toUpperCase()} · {formatDuration(caseElapsedSeconds)}
              </div>
              <div className="font-serif-noir text-sm sm:text-xl text-[#f3ead8]/95 tracking-wide leading-tight whitespace-nowrap">
                Carriage No. 4
              </div>
            </div>

            {warRoomStatus === 'connected' && (
              <button
                onClick={() => setSquadDrawerOpen(!squadDrawerOpen)}
                title="Toggle Squad Presence & Comms"
                className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-950/65 hover:bg-emerald-900/70 border border-emerald-400/55 font-mono-noir text-[9px] uppercase tracking-wider text-emerald-200 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <MessageSquare className="w-3 h-3 text-emerald-300" />
                <span>
                  {squadCode} · {warRoomMembers.length}
                </span>
                {unreadSquadChatCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-400 text-black font-bold text-[9px] leading-tight">
                    {unreadSquadChatCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Right Tools & Utilities (>= 640px single-row; on < 640px utilities stay right while 8 tools appear cleanly on Row 2) */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
            {showTelemetry && (
              <div className="hidden xl:flex items-center gap-2 font-mono-noir text-[10px] tracking-wider text-stone-300/80 mr-1 drop-shadow">
                <span className="text-emerald-400">{telemetry.fps} FPS</span>
                <span>·</span>
                <span>{telemetry.triangles.toLocaleString()}</span>
                <span>·</span>
                <span className="uppercase">{qualityTier}</span>
              </div>
            )}

            {/* Desktop & Mobile Landscape Investigation Tools Inline */}
            <div className="hidden sm:flex items-center gap-1 sm:gap-1.5">
              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setWorkbenchOpen(true);
                }}
                title={`Physical Case File (${dossierCount}/${totalDossier} clues)`}
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <FileText className="w-4 h-4 text-amber-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  File{dossierCount > 0 ? ` · ${dossierCount}/${totalDossier}` : ''}
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setForensicsOpen(true);
                }}
                title={`Forensic Suite (${forensicCount}/6 clues)`}
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <Microscope className="w-4 h-4 text-amber-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  Forensics{forensicCount > 0 ? ` · ${forensicCount}/6` : ''}
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playPinClick();
                  setCorkboardOpen(true);
                }}
                title="Evidence Corkboard (B)"
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <LayoutGrid className="w-4 h-4 text-amber-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  Board
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setPhoneOpen(true);
                }}
                title="Seized Smartphone (P)"
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-sky-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <Smartphone className="w-4 h-4 text-sky-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  Phone
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playLampSwitch(true);
                  setTerminalOpen(true);
                }}
                title="Bureau CCTNS Terminal (C)"
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-emerald-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <Monitor className="w-4 h-4 text-emerald-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  CCTNS
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setInterrogationOpen(true);
                }}
                title={`Suspect Interrogation Room 02 (${crackedCount}/5 cracked) (I)`}
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-red-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <Users className="w-4 h-4 text-red-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  Interrogate{crackedCount > 0 ? ` · ${crackedCount}/5` : ''}
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setJournalOpen(true);
                }}
                title="Case Mysteries & Timeline Journal (J)"
                className="flex items-center gap-1 px-2 py-1.5 text-stone-200/90 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              >
                <NotebookPen className="w-4 h-4 text-amber-300/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  Journal
                </span>
              </button>

              <button
                onClick={() => {
                  monsoonAudio.playPaperPickup();
                  setProsecutionOpen(true);
                }}
                title="Prosecution Charge Sheet & Mock Trial (G)"
                className={`flex items-center gap-1 px-2 py-1.5 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
                  caseSolved ? 'text-emerald-300' : 'text-stone-200/90 hover:text-amber-200'
                }`}
              >
                <Scale className="w-4 h-4 text-amber-400/90" />
                <span className="hidden xl:inline font-mono-noir text-[10px] tracking-[0.14em] uppercase">
                  {caseSolved ? 'Convicted' : 'Charge'}
                </span>
              </button>

              <span className="h-3.5 w-[1px] bg-stone-500/35 mx-0.5" />
            </div>

            {warRoomStatus === 'connected' && (
              <button
                onClick={() => setSquadDrawerOpen(!squadDrawerOpen)}
                title={`Squad ${squadCode} (${warRoomMembers.length} live)`}
                className="sm:hidden flex items-center gap-1 px-1.5 py-1 rounded-full bg-emerald-950/75 border border-emerald-400/55 font-mono-noir text-[9px] text-emerald-200 cursor-pointer"
              >
                <MessageSquare className="w-3 h-3 text-emerald-300" />
                <span>{warRoomMembers.length}</span>
                {unreadSquadChatCount > 0 && (
                  <span className="px-1 rounded-full bg-amber-400 text-black font-bold text-[8.5px] leading-tight">
                    {unreadSquadChatCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="hidden sm:inline-flex p-1.5 text-stone-300/85 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              onClick={toggleMute}
              title={audioMuted ? 'Unmute Ambience' : 'Mute Ambience'}
              className="p-1.5 text-stone-300/85 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            >
              {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setHandbookOpen(!handbookOpen)}
              title="Standing Orders & Calibration (H)"
              className="p-1.5 text-stone-300/85 hover:text-amber-200 transition cursor-pointer drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Portrait Mobile (< 640px) Compact 8-Icon Tool Row — Zero Overflow, Zero Clipping */}
        <div className="pointer-events-auto grid grid-cols-8 sm:hidden gap-1 pt-0.5 border-t border-amber-500/15">
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setWorkbenchOpen(true);
            }}
            title="Physical Case File"
            className="flex flex-col items-center justify-center py-1 text-amber-300 active:scale-95"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setForensicsOpen(true);
            }}
            title="Forensics Lab"
            className="flex flex-col items-center justify-center py-1 text-amber-300 active:scale-95"
          >
            <Microscope className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPinClick();
              setCorkboardOpen(true);
            }}
            title="Evidence Corkboard"
            className="flex flex-col items-center justify-center py-1 text-amber-300 active:scale-95"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setPhoneOpen(true);
            }}
            title="Seized Smartphone"
            className="flex flex-col items-center justify-center py-1 text-sky-400 active:scale-95"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playLampSwitch(true);
              setTerminalOpen(true);
            }}
            title="Bureau CCTNS"
            className="flex flex-col items-center justify-center py-1 text-emerald-400 active:scale-95"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setInterrogationOpen(true);
            }}
            title="Interrogation Room"
            className="flex flex-col items-center justify-center py-1 text-red-400 active:scale-95"
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setJournalOpen(true);
            }}
            title="Case Journal"
            className="flex flex-col items-center justify-center py-1 text-amber-200 active:scale-95"
          >
            <NotebookPen className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setProsecutionOpen(true);
            }}
            title="Charge Sheet"
            className={`flex flex-col items-center justify-center py-1 active:scale-95 ${
              caseSolved ? 'text-emerald-300' : 'text-amber-400'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BOTTOM REGION — Whispered Prompts & Feather-Soft Cinema Station Rail */}
      {!anyOverlayOpen && (
        <div className="flex flex-col items-center gap-1.5 sm:gap-2 pb-2.5 sm:pb-4 pt-6 sm:pt-10 px-3 bg-gradient-to-t from-black/75 via-black/30 to-transparent">
          {/* Contextual Action Prompt */}
          {activeStation === 'dossier' && (
            <button
              onClick={() => {
                monsoonAudio.playPaperPickup();
                setWorkbenchOpen(true);
              }}
              className="pointer-events-auto px-5 py-2 rounded-full bg-black/55 hover:bg-amber-950/75 backdrop-blur-md border border-amber-400/45 text-amber-100 font-mono-noir text-[11px] tracking-[0.18em] uppercase shadow-[0_6px_28px_rgba(0,0,0,0.75)] transition cursor-pointer"
            >
              Open Physical File
            </button>
          )}

          {activeStation === 'corkboard' && (
            <button
              onClick={() => {
                monsoonAudio.playPinClick();
                setCorkboardOpen(true);
              }}
              className="pointer-events-auto px-5 py-2 rounded-full bg-black/55 hover:bg-amber-950/75 backdrop-blur-md border border-amber-400/45 text-amber-100 font-mono-noir text-[11px] tracking-[0.18em] uppercase shadow-[0_6px_28px_rgba(0,0,0,0.75)] transition cursor-pointer"
            >
              Step Up To Evidence Board
            </button>
          )}

          {activeStation === 'terminal' && (
            <button
              onClick={() => {
                monsoonAudio.playLampSwitch(true);
                setTerminalOpen(true);
              }}
              className="pointer-events-auto px-5 py-2 rounded-full bg-black/55 hover:bg-emerald-950/80 backdrop-blur-md border border-emerald-400/45 text-emerald-100 font-mono-noir text-[11px] tracking-[0.18em] uppercase shadow-[0_6px_28px_rgba(0,0,0,0.75)] transition cursor-pointer"
            >
              Access Bureau CCTNS Terminal
            </button>
          )}

          {activeStation === 'phone' && (
            <button
              onClick={() => {
                monsoonAudio.playPaperPickup();
                setPhoneOpen(true);
              }}
              className="pointer-events-auto px-5 py-2 rounded-full bg-black/55 hover:bg-sky-950/80 backdrop-blur-md border border-sky-400/45 text-sky-100 font-mono-noir text-[11px] tracking-[0.18em] uppercase shadow-[0_6px_28px_rgba(0,0,0,0.75)] transition cursor-pointer"
            >
              Pick Up Seized Smartphone
            </button>
          )}

          {/* Minimal Optical Zoom Micro-Strip when inspecting a close-up */}
          {activeStation !== 'overview' && (
            <div className="pointer-events-auto flex items-center gap-2 text-stone-300/80 drop-shadow">
              <button
                onClick={() => adjustZoom(-0.35)}
                title="Zoom Out"
                className="p-1 hover:text-amber-200 transition cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-noir text-[10px] tracking-widest text-amber-200/85 w-10 text-center">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                onClick={() => adjustZoom(0.35)}
                title="Zoom In"
                className="p-1 hover:text-amber-200 transition cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {zoomLevel > 1.04 && (
                <button
                  onClick={resetInspectView}
                  title="Reset View"
                  className="p-1 hover:text-amber-200 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Subtle Prop Hover Whisper */}
          {hoveredProp && (
            <div className="font-mono-noir text-[10px] tracking-[0.16em] uppercase text-amber-200/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] text-center">
              {hoveredProp}
            </div>
          )}

          {/* Clean Borderless Cinema Navigation Rail (Fits all 6 stations + 3 desk props inside 390px portrait with zero clipping) */}
          <div className="pointer-events-auto flex items-center justify-center gap-2 sm:gap-5 max-w-full overflow-x-auto no-scrollbar px-1.5 sm:px-2 py-0.5">
            {STATIONS.map((st) => {
              const active = activeStation === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => handleStationClick(st.id)}
                  className={`relative py-1 font-mono-noir text-[8.5px] sm:text-[11px] tracking-[0.06em] sm:tracking-[0.18em] uppercase transition cursor-pointer whitespace-nowrap shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                    active ? 'text-amber-200' : 'text-stone-400/80 hover:text-stone-100'
                  }`}
                >
                  {st.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-amber-400/85 shadow-[0_0_8px_rgba(251,191,36,0.65)]" />
                  )}
                </button>
              );
            })}

            <span className="h-3 w-[1px] bg-stone-500/35 shrink-0" />

            <button
              onClick={handleLamp}
              title="Toggle Desk Lamp (L)"
              className={`p-0.5 sm:p-1 shrink-0 transition cursor-pointer drop-shadow ${
                lampOn ? 'text-amber-300/90' : 'text-stone-500 hover:text-stone-300'
              }`}
            >
              <LampDesk className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={triggerLightning}
              title="Monsoon Lightning (T)"
              className="p-0.5 sm:p-1 shrink-0 text-stone-400/80 hover:text-sky-300 transition cursor-pointer drop-shadow"
            >
              <CloudLightning className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handlePhone}
              title="Bureau Rotary Dispatch & Informants"
              className={`p-0.5 sm:p-1 shrink-0 transition cursor-pointer drop-shadow ${
                phoneRinging ? 'text-red-400 animate-pulse' : 'text-stone-400/80 hover:text-amber-200'
              }`}
            >
              {phoneRinging ? <PhoneCall className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
