import { useState } from 'react';
import { CheckCircle2, Microscope, NotebookText, X } from 'lucide-react';
import { useOfficeStore, type ForensicToolId } from '../../store/officeStore';
import { FORENSIC_CLUES, FORENSIC_INSTRUMENTS } from './forensicData';
import { MagnifierStation } from './MagnifierStation';
import { UVScannerStation } from './UVScannerStation';
import { FingerprintStation } from './FingerprintStation';
import { DarkroomStation } from './DarkroomStation';
import { AudioLabStation } from './AudioLabStation';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';

export function ForensicLabWorkbench() {
  const forensicsOpen = useOfficeStore((s) => s.forensicsOpen);
  const setForensicsOpen = useOfficeStore((s) => s.setForensicsOpen);
  const activeForensicTool = useOfficeStore((s) => s.activeForensicTool);
  const setActiveForensicTool = useOfficeStore((s) => s.setActiveForensicTool);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const recordClue = useOfficeStore((s) => s.recordClue);
  const [labDrawerOpen, setLabDrawerOpen] = useState(false);

  if (!forensicsOpen) return null;

  const activeMeta = FORENSIC_INSTRUMENTS.find((t) => t.id === activeForensicTool)!;
  const forensicClueList = Object.keys(FORENSIC_CLUES)
    .map((id) => discoveredClues[id])
    .filter(Boolean);
  const totalForensicClues = Object.keys(FORENSIC_CLUES).length;

  const handleSelectTool = (tool: ForensicToolId) => {
    if (tool !== activeForensicTool) {
      monsoonAudio.playPaperPickup();
      setActiveForensicTool(tool);
    }
  };

  const handleClose = () => {
    monsoonAudio.playPaperPickup();
    setForensicsOpen(false);
  };

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex flex-col bg-[#060608]/92 backdrop-blur-md text-[#ebe2d2] safe-inset">
      {/* TOP BAR */}
      <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 px-3 sm:px-5 py-1.5 sm:py-2 bg-[#0e0c0a]/95 border-b border-amber-600/30 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <Microscope className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-mono-noir text-[9px] tracking-[0.18em] uppercase text-amber-400/90 whitespace-nowrap">
              Forensic Suite
            </div>
            <div className="font-serif-noir text-sm sm:text-base text-[#f5ecdc] leading-tight truncate max-w-[170px] sm:max-w-[260px]">
              {activeMeta.title}
            </div>
          </div>
        </div>

        {/* 5 Instrument Tabs (Compact Single-Row, Zero Scrollbar) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full py-0.5">
          {FORENSIC_INSTRUMENTS.map((tool) => {
            const active = tool.id === activeForensicTool;
            const allFound = tool.clueIds.every((cid) => Boolean(discoveredClues[cid]));
            return (
              <button
                key={tool.id}
                onClick={() => handleSelectTool(tool.id)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1 sm:py-1.5 border font-mono-noir text-[10px] tracking-wider uppercase transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                    : 'bg-[#14110e] border-stone-800 hover:border-stone-600 text-stone-400 hover:text-amber-100'
                }`}
              >
                <span>{tool.shortLabel}</span>
                {allFound && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Counter & Return */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setLabDrawerOpen((v) => !v)}
            className={`lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 border font-mono-noir text-[10px] tracking-wider uppercase cursor-pointer whitespace-nowrap ${
              labDrawerOpen
                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                : 'bg-[#16120e] border-amber-600/30 text-amber-200'
            }`}
          >
            <NotebookText className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Lab {forensicClueList.length}/{totalForensicClues}
            </span>
          </button>

          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-[#16120e] border border-amber-600/30 font-mono-noir text-[10px] tracking-wider uppercase text-amber-200 whitespace-nowrap">
            <NotebookText className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Lab: {forensicClueList.length}/{totalForensicClues}
            </span>
          </div>

          <button
            onClick={handleClose}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-[#1b1510] hover:bg-[#2a2017] border border-amber-500/45 text-amber-100 font-mono-noir text-[10px] tracking-[0.14em] uppercase transition cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desk View</span>
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="relative flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Center Instrument Stage */}
        <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 overflow-y-auto no-scrollbar">
          <div className="flex items-center justify-between mb-1.5 px-1 shrink-0">
            <span className="font-mono-noir text-[10px] text-stone-400 uppercase tracking-wider">
              {activeMeta.exhibitSummary}
            </span>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-start sm:justify-center">
            {activeForensicTool === 'magnifier' && (
              <MagnifierStation
                e07Found={Boolean(discoveredClues['clue-e07-reflection'])}
                e08Found={Boolean(discoveredClues['clue-e08-tkey-cam'])}
                onDiscoverE07={() => recordClue(FORENSIC_CLUES['clue-e07-reflection'])}
                onDiscoverE08={() => recordClue(FORENSIC_CLUES['clue-e08-tkey-cam'])}
              />
            )}

            {activeForensicTool === 'uv' && (
              <UVScannerStation
                isFound={Boolean(discoveredClues['clue-e09-uv-carafe'])}
                onDiscover={() => recordClue(FORENSIC_CLUES['clue-e09-uv-carafe'])}
              />
            )}

            {activeForensicTool === 'fingerprint' && (
              <FingerprintStation
                isFound={Boolean(discoveredClues['clue-e10-fingerprints'])}
                onDiscover={() => recordClue(FORENSIC_CLUES['clue-e10-fingerprints'])}
              />
            )}

            {activeForensicTool === 'darkroom' && (
              <DarkroomStation
                isFound={Boolean(discoveredClues['clue-e13-darkroom'])}
                onDiscover={() => recordClue(FORENSIC_CLUES['clue-e13-darkroom'])}
              />
            )}

            {activeForensicTool === 'audio' && (
              <AudioLabStation
                isFound={Boolean(discoveredClues['clue-e11-spectrogram'])}
                onDiscover={() => recordClue(FORENSIC_CLUES['clue-e11-spectrogram'])}
              />
            )}
          </div>
        </div>

        {/* Right Side: Forensic Lab Report Log (Collapsible Drawer on Mobile/Landscape) */}
        <aside
          className={`${
            labDrawerOpen
              ? 'flex absolute inset-y-0 right-0 z-30 w-80 max-w-[88vw] shadow-2xl'
              : 'hidden lg:flex lg:w-72 xl:w-88'
          } flex-col shrink-0 border-l border-amber-700/25 bg-[#0b0908]/96 p-3.5 overflow-y-auto`}
        >
          <div className="flex items-center justify-between border-b border-stone-800 pb-2.5 mb-3">
            <span className="font-mono-noir text-[11px] tracking-[0.2em] uppercase text-amber-300">
              Forensic Lab Report
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono-noir text-[10px] text-stone-400">
                {forensicClueList.length}/{totalForensicClues} Verified
              </span>
              <button
                onClick={() => setLabDrawerOpen(false)}
                className="lg:hidden p-1 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {forensicClueList.length === 0 ? (
            <div className="p-3.5 border border-dashed border-stone-800 bg-[#110e0b]/60 text-xs text-stone-400 leading-relaxed font-mono-noir">
              No forensic findings logged yet. Use the 3.8× Magnifier, 365nm UV Torch, Fingerprint
              Comparator, Photo Darkroom, and Audio Spectrogram EQ to extract hidden evidence.
            </div>
          ) : (
            <div className="space-y-2.5">
              {forensicClueList.map((clue) => (
                <div
                  key={clue.id}
                  className="p-3 bg-[#15110d] border border-amber-600/35"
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
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
