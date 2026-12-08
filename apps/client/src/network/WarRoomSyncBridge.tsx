import { useEffect } from 'react';
import {
  checkServerHealth,
  fetchGlobalLeaderboard,
  warRoomClient,
} from '../network/warRoomClient';
import {
  type BoardCard,
  type BoardString,
  type DiscoveredClue,
  useOfficeStore,
} from '../store/officeStore';
import { monsoonAudio } from '../engine/audio/monsoonAudio';

export function connectToSquad(code: string, asHost = false): void {
  const st = useOfficeStore.getState();
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return;

  st.setSquadCode(cleanCode);

  warRoomClient.connect(
    cleanCode,
    {
      playerId: st.playerId,
      officerName: st.officerName || 'Insp. A. Kulkarni',
      role: st.officerRole,
      difficultyMode: st.difficultyMode,
      asHost,
    },
    {
      onStatusChange: (status) => {
        useOfficeStore.getState().setWarRoomConnection(status);
      },
      onSnapshot: (snap) => {
        useOfficeStore.getState().applyRemoteSnapshot({
          squadCode: snap.squadCode,
          difficultyMode: snap.difficultyMode,
          members: snap.members,
          chat: snap.chat,
          sharedState: {
            discoveredClues: snap.sharedState.discoveredClues as Record<string, DiscoveredClue>,
            boardCards: snap.sharedState.boardCards as BoardCard[] | null,
            boardStrings: snap.sharedState.boardStrings as BoardString[] | null,
            crackedSuspects: snap.sharedState.crackedSuspects,
            verifiedDeductions: snap.sharedState.verifiedDeductions,
          },
        });
      },
      onRoster: (members, difficultyMode) => {
        const cur = useOfficeStore.getState();
        cur.setWarRoomConnection('connected', members);
        if (cur.difficultyMode !== difficultyMode) {
          warRoomClient.setApplyingRemoteSync(true);
          try {
            useOfficeStore.setState({ difficultyMode });
          } finally {
            warRoomClient.setApplyingRemoteSync(false);
          }
        }
      },
      onClue: (clue, fromOfficer) => {
        useOfficeStore.getState().applyRemoteClue(clue as DiscoveredClue, fromOfficer);
      },
      onBoardSync: (boardCards, boardStrings) => {
        useOfficeStore
          .getState()
          .applyRemoteBoard(boardCards as BoardCard[], boardStrings as BoardString[]);
      },
      onSuspectCrack: (suspectId, fromOfficer) => {
        useOfficeStore.getState().applyRemoteSuspectCrack(suspectId, fromOfficer);
      },
      onDeduction: (deductionId, fromOfficer) => {
        useOfficeStore.getState().applyRemoteDeduction(deductionId, fromOfficer);
      },
      onDifficulty: (difficultyMode, fromOfficer) => {
        warRoomClient.setApplyingRemoteSync(true);
        try {
          useOfficeStore.setState({
            difficultyMode,
            squadFeedToast: `${fromOfficer} switched protocol to ${difficultyMode.toUpperCase()}`,
          });
        } finally {
          warRoomClient.setApplyingRemoteSync(false);
        }
      },
      onChat: (message) => {
        const cur = useOfficeStore.getState();
        const shouldChime =
          !message.isSystem &&
          message.playerId !== cur.playerId &&
          cur.enteredOffice &&
          !cur.squadDrawerOpen &&
          !cur.warRoomChat.some((m) => m.id === message.id);
        cur.appendWarRoomChat(message);
        if (shouldChime) {
          monsoonAudio.playPinClick();
        }
      },
      onLaunch: (difficultyMode, fromOfficer) => {
        const cur = useOfficeStore.getState();
        warRoomClient.setApplyingRemoteSync(true);
        try {
          useOfficeStore.setState({ difficultyMode });
        } finally {
          warRoomClient.setApplyingRemoteSync(false);
        }
        if (!cur.enteredOffice) {
          monsoonAudio.init(cur.audioMix, cur.audioMuted);
          cur.enterOffice();
          cur.setSquadFeedToast(`${fromOfficer} launched Squad War Room into Case 01`);
        }
      },
      onConviction: (officerName, grade, credibility) => {
        useOfficeStore
          .getState()
          .setSquadFeedToast(
            `${officerName} secured Sessions Court Conviction — Grade ${grade} (${credibility}%)!`
          );
      },
      onError: (msg) => {
        useOfficeStore.getState().setSquadFeedToast(msg);
      },
    }
  );
}

export function disconnectFromSquad(): void {
  warRoomClient.disconnect();
  useOfficeStore.getState().setWarRoomConnection('offline', []);
}

export function WarRoomSyncBridge() {
  const warRoomStatus = useOfficeStore((s) => s.warRoomStatus);
  const enteredOffice = useOfficeStore((s) => s.enteredOffice);
  const activeStation = useOfficeStore((s) => s.activeStation);
  const workbenchOpen = useOfficeStore((s) => s.workbenchOpen);
  const forensicsOpen = useOfficeStore((s) => s.forensicsOpen);
  const corkboardOpen = useOfficeStore((s) => s.corkboardOpen);
  const phoneOpen = useOfficeStore((s) => s.phoneOpen);
  const terminalOpen = useOfficeStore((s) => s.terminalOpen);
  const dispatchOpen = useOfficeStore((s) => s.dispatchOpen);
  const interrogationOpen = useOfficeStore((s) => s.interrogationOpen);
  const journalOpen = useOfficeStore((s) => s.journalOpen);
  const prosecutionOpen = useOfficeStore((s) => s.prosecutionOpen);
  const officerName = useOfficeStore((s) => s.officerName);
  const officerRole = useOfficeStore((s) => s.officerRole);

  // Hydrate server health, global leaderboard, and URL invite ?squad=CODE on initial mount
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const [health, lb] = await Promise.all([checkServerHealth(), fetchGlobalLeaderboard()]);
      if (!active) return;
      useOfficeStore.getState().setGlobalLeaderboard(lb.runs, health.online || lb.online);
    };
    void hydrate();

    const params = new URLSearchParams(window.location.search);
    const invited = params.get('squad');
    if (invited) {
      const cleaned = invited.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
      if (cleaned.length >= 4) {
        useOfficeStore.getState().setPendingInviteCode(cleaned);
      }
    }

    return () => {
      active = false;
    };
  }, []);

  // Broadcast live officer station & identity updates when connected in a squad
  useEffect(() => {
    if (warRoomStatus !== 'connected') return;
    let loc = 'Bureau HQ';
    if (enteredOffice) {
      if (prosecutionOpen) loc = 'Sessions Trial';
      else if (interrogationOpen) loc = 'Interrogation Room 02';
      else if (forensicsOpen) loc = 'Forensics Lab';
      else if (workbenchOpen) loc = 'Physical Dossier';
      else if (corkboardOpen) loc = 'Evidence Corkboard';
      else if (terminalOpen) loc = 'CCTNS Terminal';
      else if (phoneOpen) loc = 'Seized Phone';
      else if (dispatchOpen) loc = 'Rotary Dispatch';
      else if (journalOpen) loc = 'Case Journal';
      else loc = `Desk (${activeStation})`;
    }
    warRoomClient.sendPresence(loc, officerName, officerRole);
  }, [
    warRoomStatus,
    enteredOffice,
    activeStation,
    workbenchOpen,
    forensicsOpen,
    corkboardOpen,
    phoneOpen,
    terminalOpen,
    dispatchOpen,
    interrogationOpen,
    journalOpen,
    prosecutionOpen,
    officerName,
    officerRole,
  ]);

  return null;
}
