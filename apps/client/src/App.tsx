import { useEffect } from 'react';
import { NoirOfficeScene } from './engine/scene/NoirOfficeScene';
import { EntranceOverlay } from './ui/EntranceOverlay';
import { DiegeticHUD } from './ui/DiegeticHUD';
import { BureauHandbookModal } from './ui/BureauHandbookModal';
import { TactileDossierWorkbench } from './stations/desk/TactileDossierWorkbench';
import { ForensicLabWorkbench } from './stations/forensics/ForensicLabWorkbench';
import { EvidenceCorkboard } from './stations/corkboard/EvidenceCorkboard';
import { SeizedPhoneOS } from './stations/phone/SeizedPhoneOS';
import { BureauTerminalOS } from './stations/terminal/BureauTerminalOS';
import { RotaryDispatchModal } from './stations/dispatch/RotaryDispatchModal';
import { InterrogationRoom } from './stations/interrogation/InterrogationRoom';
import { ProsecutionWorkbench } from './stations/prosecution/ProsecutionWorkbench';
import { CaseJournalModal } from './ui/CaseJournalModal';
import { WarRoomSyncBridge } from './network/WarRoomSyncBridge';
import { DesktopAutoFullscreen } from './ui/MobileOrientationGate';
import { OverlayHistoryGuard } from './ui/OverlayHistoryGuard';
import { preloadEvidenceAssets } from './utils/evidenceAssets';
import { warmForensicsWasm } from './engine/wasm/forensicsWasm';

export function App() {
  useEffect(() => {
    preloadEvidenceAssets();
    warmForensicsWasm();
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#060608]">
      <WarRoomSyncBridge />
      <DesktopAutoFullscreen />
      <OverlayHistoryGuard />
      <NoirOfficeScene />
      <EntranceOverlay />
      <DiegeticHUD />
      <TactileDossierWorkbench />
      <ForensicLabWorkbench />
      <EvidenceCorkboard />
      <SeizedPhoneOS />
      <BureauTerminalOS />
      <RotaryDispatchModal />
      <InterrogationRoom />
      <ProsecutionWorkbench />
      <CaseJournalModal />
      <BureauHandbookModal />
    </main>
  );
}

export default App;
