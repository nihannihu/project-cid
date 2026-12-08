import { useState } from 'react';
import { CheckCircle2, FileText, NotebookText, X } from 'lucide-react';
import { useOfficeStore, type ExhibitId } from '../../store/officeStore';
import { EXHIBIT_MAP, PHYSICAL_EXHIBITS } from './exhibitsData';
import { FlipTiltPaperCard } from './FlipTiltPaperCard';
import { GraphiteRubNotepad } from './GraphiteRubNotepad';
import { TornDiaryPuzzle } from './TornDiaryPuzzle';
import { CaseDossierPackets } from './CaseDossierPackets';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

export function TactileDossierWorkbench() {
  const workbenchOpen = useOfficeStore((s) => s.workbenchOpen);
  const setWorkbenchOpen = useOfficeStore((s) => s.setWorkbenchOpen);
  const activeExhibitId = useOfficeStore((s) => s.activeExhibitId);
  const setActiveExhibitId = useOfficeStore((s) => s.setActiveExhibitId);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const recordClue = useOfficeStore((s) => s.recordClue);
  const diarySolved = useOfficeStore((s) => s.diarySolved);
  const setDiarySolved = useOfficeStore((s) => s.setDiarySolved);
  const notepadRubbed = useOfficeStore((s) => s.notepadRubbed);
  const setNotepadRubbed = useOfficeStore((s) => s.setNotepadRubbed);
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);

  if (!workbenchOpen) return null;

  const activeMeta = EXHIBIT_MAP[activeExhibitId] || PHYSICAL_EXHIBITS[0];
  const discoveredList = Object.values(discoveredClues);
  const physicalFoundCount = PHYSICAL_EXHIBITS.filter((ex) =>
    Boolean(discoveredClues[ex.clue.id])
  ).length;
  const totalPhysical = PHYSICAL_EXHIBITS.length;

  const handleSelectExhibit = (id: ExhibitId) => {
    if (id !== activeExhibitId) {
      monsoonAudio.playPaperPickup();
      setActiveExhibitId(id);
    }
  };

  const handleDiscoverActive = () => {
    const meta = EXHIBIT_MAP[activeExhibitId];
    const already = Boolean(discoveredClues[meta.clue.id]);
    recordClue(meta.clue);
    if (!already) {
      monsoonAudio.playClueDiscovered();
    }
  };

  const handleClose = () => {
    monsoonAudio.playPaperPickup();
    setWorkbenchOpen(false);
  };

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex flex-col bg-[#070605]/90 backdrop-blur-md text-[#ebe2d2] safe-inset">
      {/* TOP BAR: Exhibit Folder Tabs + Clue Counter + Close */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-1.5 sm:py-2.5 bg-[#0e0c0a]/95 border-b border-amber-600/30 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-mono-noir text-[9px] sm:text-[10px] tracking-[0.18em] uppercase text-amber-400/90">
              Case File 0418/2026 · Dossier
            </div>
            <div className="font-serif-noir text-sm sm:text-lg text-[#f5ecdc] leading-tight truncate max-w-[180px] sm:max-w-[340px]">
              {activeMeta.id} — {activeMeta.title}
            </div>
          </div>
        </div>

        {/* Exhibit Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full py-0.5">
          {PHYSICAL_EXHIBITS.map((ex) => {
            const active = ex.id === activeExhibitId;
            const found = Boolean(discoveredClues[ex.clue.id]);
            return (
              <button
                key={ex.id}
                onClick={() => handleSelectExhibit(ex.id)}
                className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 border font-mono-noir text-[10px] tracking-wider uppercase transition cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                    : 'bg-[#14110e] border-stone-800 hover:border-stone-600 text-stone-400 hover:text-amber-100'
                }`}
              >
                <span className="font-bold">{ex.id}</span>
                <span className="hidden xl:inline text-stone-300">{ex.shortLabel}</span>
                {found && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Counter & Return */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setNotesDrawerOpen((v) => !v)}
            className={`lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 border font-mono-noir text-[10px] tracking-wider uppercase cursor-pointer ${
              notesDrawerOpen
                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                : 'bg-[#16120e] border-amber-600/30 text-amber-200'
            }`}
          >
            <NotebookText className="w-3.5 h-3.5 text-amber-400" />
            <span>Notes ({discoveredList.length})</span>
          </button>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#16120e] border border-amber-600/30 font-mono-noir text-[10px] tracking-wider uppercase text-amber-200">
            <NotebookText className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Dossier: {physicalFoundCount} / {totalPhysical}
            </span>
          </div>

          <button
            onClick={handleClose}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-[#1b1510] hover:bg-[#2a2017] border border-amber-500/45 text-amber-100 font-mono-noir text-[10px] tracking-[0.14em] uppercase transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desk View</span>
          </button>
        </div>
      </div>

      {/* BODY: Main Tactile Stage + Collapsible Field Notes Log */}
      <div className="relative flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Center Interactive Prop Workspace */}
        <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-5 overflow-y-auto no-scrollbar">
          <div className="flex items-center justify-between mb-2 px-1 shrink-0">
            <span className="font-mono-noir text-[10px] text-stone-400 uppercase tracking-wider">
              {activeMeta.subtitle}
            </span>
            <span className="hidden md:inline font-mono-noir text-[10px] text-amber-300/85 uppercase tracking-wider border border-amber-500/30 px-2 py-0.5 bg-amber-500/10">
              {activeMeta.mechanicBadge}
            </span>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-start sm:justify-center">
            {(activeExhibitId === 'E-02' ||
              activeExhibitId === 'E-03' ||
              activeExhibitId === 'E-04') && (
              <CaseDossierPackets
                exhibitId={activeExhibitId}
                isDiscovered={Boolean(discoveredClues[activeMeta.clue.id])}
                onDiscoverClue={handleDiscoverActive}
              />
            )}

            {(activeExhibitId === 'E-01' ||
              activeExhibitId === 'E-05' ||
              activeExhibitId === 'E-12') && (
              <FlipTiltPaperCard
                exhibitId={activeExhibitId}
                isDiscovered={Boolean(discoveredClues[activeMeta.clue.id])}
                onDiscoverClue={handleDiscoverActive}
              />
            )}

            {activeExhibitId === 'E-05B' && (
              <GraphiteRubNotepad
                isSolved={notepadRubbed || Boolean(discoveredClues['clue-e05b-indent'])}
                onDiscoverClue={() => {
                  setNotepadRubbed(true);
                  const meta = EXHIBIT_MAP['E-05B'];
                  const already = Boolean(discoveredClues[meta.clue.id]);
                  recordClue(meta.clue);
                  if (!already) monsoonAudio.playClueDiscovered();
                }}
              />
            )}

            {activeExhibitId === 'E-06' && (
              <TornDiaryPuzzle
                isSolved={diarySolved || Boolean(discoveredClues['clue-e06-diary'])}
                onSolve={() => {
                  setDiarySolved(true);
                  const meta = EXHIBIT_MAP['E-06'];
                  const already = Boolean(discoveredClues[meta.clue.id]);
                  recordClue(meta.clue);
                  if (!already) monsoonAudio.playClueDiscovered();
                }}
              />
            )}
          </div>
        </div>

        {/* Right Side: Live Field Evidence Notes Panel (Collapsible Drawer on Mobile/Landscape) */}
        <aside
          className={`${
            notesDrawerOpen
              ? 'flex absolute inset-y-0 right-0 z-30 w-80 max-w-[88vw] shadow-2xl'
              : 'hidden lg:flex lg:w-80 xl:w-96'
          } flex-col shrink-0 border-l border-amber-700/25 bg-[#0b0908]/96 p-4 overflow-y-auto`}
        >
          <div className="flex items-center justify-between border-b border-stone-800 pb-2.5 mb-3">
            <span className="font-mono-noir text-[11px] tracking-[0.2em] uppercase text-amber-300">
              All Case Evidence Notes
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono-noir text-[10px] text-stone-400">
                {discoveredList.length} Total
              </span>
              <button
                onClick={() => setNotesDrawerOpen(false)}
                className="lg:hidden p-1 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {discoveredList.length === 0 ? (
            <div className="p-3.5 border border-dashed border-stone-800 bg-[#110e0b]/60 text-xs text-stone-400 leading-relaxed font-mono-noir">
              No hidden physical clues logged yet. Flip pages, shade the blank hotel notepad with 2B
              graphite, assemble the 6 torn diary pieces, or hold the GSTIN invoice against the
              tungsten lamp.
            </div>
          ) : (
            <div className="space-y-2.5">
              {discoveredList.map((clue) => (
                <button
                  key={clue.id}
                  onClick={() => {
                    if (PHYSICAL_EXHIBITS.some((ex) => ex.id === clue.exhibitId)) {
                      handleSelectExhibit(clue.exhibitId);
                    }
                  }}
                  className="w-full text-left p-3 bg-[#15110d] hover:bg-[#1e1812] border border-amber-600/35 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-noir text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                      {clue.exhibitId}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  </div>
                  <div className="font-serif-noir text-base font-semibold text-[#f3ead8] mt-1">
                    {clue.title}
                  </div>
                  <p className="text-[11px] text-stone-300/90 mt-1 leading-relaxed">
                    {clue.detail}
                  </p>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
