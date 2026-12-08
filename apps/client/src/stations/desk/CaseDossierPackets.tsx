import { useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileText, Users } from 'lucide-react';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { useOfficeStore, type DiscoveredClue } from '../../store/officeStore';

interface PacketProps {
  exhibitId: 'E-02' | 'E-03' | 'E-04';
  isDiscovered: boolean;
  onDiscoverClue: () => void;
}

const PASSENGER_MANIFEST = [
  { berth: 'Cabin A · 1', name: 'Rohan Sawant (41)', role: 'VP Commercial, VayuGen Pharma', pnr: '841-1102831', status: 'Boarded CSMT · Berths 1–4 · Routine GRP verification pending' },
  { berth: 'Cabin A · 3', name: 'Ananya Chatterjee (62)', role: 'Classical Sitarist', pnr: '841-1089342', status: 'Boarded CSMT · Senior Citizen Berth · Recorded initial witness note' },
  { berth: 'Cabin A · 4', name: 'Raghavendra Rao (59)', role: 'Retired Bank Manager', pnr: '841-1044112', status: 'Boarded CSMT · Senior Citizen Berth · Complained of AC chill at 21:25' },
  { berth: 'Cabin B · 5', name: 'Devendra Kulkarni (56)', role: 'Retd. Central Rly Mechanical Engineer', pnr: '841-1149820', status: 'Boarded Karjat (KJT) · Senior Citizen Quota · Verified Photo ID' },
  { berth: 'Cabin B · 7', name: 'Pranav Joshi (29)', role: 'Tech Startup Founder, Bengaluru', pnr: '841-1160024', status: 'Boarded CSMT · Corporate Fare · Reported Tunnel #9 signal drop' },
  { berth: 'Cabin B · 8', name: 'Nikhil Deshpande (33)', role: 'Pharma Regional Sales Rep', pnr: '841-1155211', status: 'Boarded CSMT · Regional Sales Travel · Declared baggage at Lonavala' },
  { berth: 'Cabin C · 9–10', name: 'Harish & Sunita Patel (52, 49)', role: 'Textile Merchants, Surat', pnr: '841-1097714', status: 'Boarded CSMT · Couple Booking · Ordered dinner thalis on board' },
  { berth: 'Cabin C · 11', name: 'Col. Vikramjit Singh (67)', role: 'Retired Army Officer', pnr: '841-1022109', status: 'Boarded CSMT · Defence Quota · Recorded vestibule statement' },
  { berth: 'Cabin D · 13', name: 'Arjun Malhotra (34)', role: 'Investigative Journalist, Deccan Dispatch', pnr: '841-1188422', status: 'Boarded CSMT · Press Pass Verified · Photographed Karjat halt' },
  { berth: 'Cabin D · 15', name: 'Adv. Farhan Qureshi (44)', role: 'Corporate Defense Counsel', pnr: '841-1174091', status: 'Boarded CSMT · High Court Counsel · Travelled Mumbai–Pune' },
  { berth: 'Coupé E · 17', name: 'Dr. Kavita Gokhale (48)', role: 'Medical Delegate / Toxicologist', pnr: '841-1152099', status: 'Boarded CSMT · Coupé E (Adjacent to Coupé F) · Medical Delegate' },
  { berth: 'Coupé F · 19–20', name: 'Dr. Vikramaditya Deshmukh (54)', role: 'Chief Compliance Officer (VICTIM)', pnr: '841-2903418', status: 'Current-Chart Booking 17:46 (Post Panvel Exp flooding) · DECEASED' },
  { berth: 'Coupé G · 21', name: 'Meera Nair (37)', role: 'Senior Legal Counsel, BioNova India', pnr: '841-1102835', status: 'Boarded CSMT · Coupé G · Corporate Travel' },
  { berth: 'Coupé H · 23', name: 'Tushar Kadam (45)', role: 'Senior Travelling Ticket Examiner (TTE)', pnr: 'STAFF-H1', status: 'Central Railway On-Duty TTE · Coach H1 Inspection Roster' },
  { berth: 'Staff Seat', name: 'Suresh Pawar (38)', role: '1AC Coach Attendant (IRCTC)', pnr: 'STAFF-ATT', status: 'IRCTC On-Duty 1AC Coach Attendant · Pantry & Berth Service' },
];

function getDynamicCidNote(berth: string, clues: Record<string, DiscoveredClue>): string | null {
  if (berth === 'Cabin A · 1' && clues['clue-e04-tte']) {
    return 'Double-punch sheet places Rohan in Coupé G (21:10–22:05) — alibi verified.';
  }
  if (berth === 'Coupé G · 21' && clues['clue-e04-tte']) {
    return 'Hosted Rohan Sawant privately inside Coupé G after ₹1,000 TTE berth swap.';
  }
  if (berth === 'Coupé H · 23' && clues['clue-e04-tte']) {
    return 'Accepted ₹1,000 cash to double-punch Cabin A / Coupé G swap at 21:10.';
  }
  if (berth === 'Cabin B · 5') {
    if (clues['clue-int-devendra']) {
      return 'CONFESSED: Used retained Brass T-Key #04 to re-bolt Coupé F & smashed watch to 22:11.';
    }
    if (clues['clue-e27-2004-fire']) {
      return '2004 Bhiwandi Press cross-check: Husband of fire victim Asha Kulkarni.';
    }
  }
  if (berth === 'Coupé E · 17') {
    if (clues['clue-int-kavita']) {
      return 'INTERROGATION CRACK: Slipped regarding laced water carafe & brother Siddharth Gokhale.';
    }
    if (clues['clue-e27-2004-fire']) {
      return '2004 Bhiwandi Press cross-check: Sister of framed lab assistant Siddharth Gokhale.';
    }
  }
  if (berth === 'Staff Seat') {
    if (clues['clue-int-suresh']) {
      return 'CONFESSED: Stole briefcase at 21:49 & tossed at Monkey Hill (victim already dead cold).';
    }
    if (clues['clue-e13-darkroom'] && clues['clue-e23-pantry-alibi']) {
      return 'Pantry CCTV alibi at 21:42 (murder), followed by 21:58 Monkey Hill culvert bag drop.';
    }
    if (clues['clue-e23-pantry-alibi']) {
      return 'Pantry Car CCTV confirms serving Cabin C hot thalis at exact 21:42 moment of death.';
    }
  }
  return null;
}

const WITNESS_DEPOSITIONS = [
  {
    name: 'Harish & Sunita Patel (Cabin C · Berths 9–10)',
    time: 'Deposed 00:15 IST · Lonavala GRP',
    quote:
      'Attendant Suresh knocked on our Cabin C curtain around 21:41 or 21:42 right when the train stopped in the dark at Monkey Hill. He carried two steaming steel thalis straight from the Pantry Car. He couldn’t possibly have been in Coupé F.',
  },
  {
    name: 'Ananya Chatterjee (Cabin A · Berth 3)',
    time: 'Deposed 00:28 IST · Lonavala GRP',
    quote:
      'Around 21:15 I stepped toward the washbasin and heard a calm female voice tapping on Coupé F saying she brought old Karjat clinic notes. I think her saree was dark green—though the corridor amber bulbs are dim, it could have been slate grey.',
  },
  {
    name: 'Col. Vikramjit Singh (Retd.) (Cabin C · Berth 11)',
    time: 'Deposed 00:40 IST · Lonavala GRP',
    quote:
      'At 21:20 just inside Tunnel #9, I smelled sharp bitter almond and clinical solvent near the vestibule bin, and saw a taller passenger in a brass-buckled raincoat checking the South Vestibule latch before Monkey Hill.',
  },
  {
    name: 'Meera Nair (Coupé G · Berth 21)',
    time: 'Supplementary Statement · 01:05 IST',
    quote:
      'Rohan paid TTE Kadam ₹1,000 so he could join me in Coupé G at 21:10. Yes, they shouted at CSMT earlier, and yes we stayed quiet at Lonavala to avoid scandal—but Rohan never stepped into Coupé F all night.',
  },
  {
    name: 'Adv. Farhan Qureshi (Cabin D · Berth 15)',
    time: 'Recorded Note · 01:18 IST',
    quote:
      'VayuGen moves everything through Panaji shell LLPs like Kokan Marine. Unless you preserve electronic prints and chain-of-custody seals early, defense counsel will shred circumstantial timelines before breakfast.',
  },
];

export function CaseDossierPackets({ exhibitId, isDiscovered, onDiscoverClue }: PacketProps) {
  const [pmTab, setPmTab] = useState<'autopsy' | 'witnesses'>('autopsy');
  const [selectedBerth, setSelectedBerth] = useState<string>(PASSENGER_MANIFEST[10].berth);
  const [tteRevealed, setTteRevealed] = useState(isDiscovered);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);

  if (exhibitId === 'E-02') {
    return (
      <div className="flex flex-col items-center w-full h-full max-w-4xl">
        {/* Document Sheet Tabs */}
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setPmTab('autopsy');
            }}
            className={`px-3.5 py-1.5 border font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer ${
              pmTab === 'autopsy'
                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                : 'bg-[#15110d] border-stone-700 text-stone-300'
            }`}
          >
            Autopsy Report (#PM-2026-1194)
          </button>
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              setPmTab('witnesses');
            }}
            className={`px-3.5 py-1.5 border font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer ${
              pmTab === 'witnesses'
                ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                : 'bg-[#15110d] border-stone-700 text-stone-300'
            }`}
          >
            5 Signed Witness Depositions
          </button>
          <button
            onClick={() => onDiscoverClue()}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 border font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer ${
              isDiscovered
                ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-300'
                : 'bg-amber-700/35 hover:bg-amber-600/45 border-amber-400 text-amber-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isDiscovered ? 'PM Window Logged' : 'Log Contradiction (E-02)'}</span>
          </button>
        </div>

        {/* Aged Archival Paper Document */}
        <div className="flex-1 w-full overflow-y-auto rounded bg-[#ebe3d0] text-[#1d1813] p-6 sm:p-8 border border-[#bfb297] shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          {pmTab === 'autopsy' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b-2 border-[#3a2d1e] pb-2">
                <div>
                  <div className="font-mono-noir text-[11px] font-bold tracking-widest uppercase text-[#7c231c]">
                    GOVERNMENT OF MAHARASHTRA · FORENSIC MEDICINE &amp; TOXICOLOGY
                  </div>
                  <h3 className="font-serif-noir text-2xl font-bold text-[#140f0b]">
                    Sassoon General Hospital · Post-Mortem Report
                  </h3>
                </div>
                <div className="font-mono-noir text-xs font-bold border-2 border-[#7c231c] px-2.5 py-1 text-[#7c231c]">
                  PM NO. 2026 / 1194
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono-noir text-xs bg-[#e1d7c0] p-3 border border-[#b4a486]">
                <div>
                  <strong>DECEASED:</strong> Dr. Vikramaditya Deshmukh (54M)
                </div>
                <div>
                  <strong>AUTOPSY SURGEON:</strong> Dr. R. Deshpande, MD
                </div>
                <div>
                  <strong>EST. TIME OF DEATH:</strong> <span className="text-[#8f1d18] font-bold">21:35 – 21:55 IST (14 JUL)</span>
                </div>
                <div>
                  <strong>STATED WATCH TIME:</strong> 22:11 IST <span className="text-[#8f1d18] font-bold">[INCONSISTENT]</span>
                </div>
              </div>

              <div className="space-y-3 font-serif text-[14.5px] leading-relaxed text-[#221b14]">
                <p>
                  <strong>1. Gastric &amp; Rigor Findings:</strong> Partially digested evening medication tablet (Metoprolol 50mg) suspended cleanly in 180 mL clear gastric water taken ~25 minutes prior to arrest. Core temperature &amp; early rigor mortis preclude death after 22:00 IST. True fatal collapse occurred inside the <strong>21:35 – 21:55 IST window</strong>.
                </p>
                <p>
                  <strong>2. Wristwatch Crush Injury:</strong> Impact fracturing on left radius watch crystal occurred post-mortem (zero vital tissue bruising beneath watch strap)—establishing mechanical smashing to stage a false 22:11 alibi.
                </p>
                <p>
                  <strong>3. Preliminary Toxicology Note:</strong> Heavy tea tannins absent in peak toxin spike; trace clear liquid chemical residue flagged for urgent GC-MS addendum via Bureau Rush Order (see CCTNS FSL Desk).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="border-b-2 border-[#3a2d1e] pb-2 flex items-center justify-between">
                <h3 className="font-serif-noir text-xl font-bold text-[#140f0b]">
                  GRP Karjat &amp; Lonavala · Sworn Passenger Depositions (BNSS § 180)
                </h3>
                <span className="font-mono-noir text-xs font-bold text-[#6e5a42]">5 STATEMENTS</span>
              </div>
              {WITNESS_DEPOSITIONS.map((w) => (
                <div key={w.name} className="bg-[#e3dac4] border border-[#bfb091] p-3.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-noir text-xs font-bold text-[#1d150e]">{w.name}</span>
                    <span className="font-mono-noir text-[10px] font-semibold text-[#7c231c]">{w.time}</span>
                  </div>
                  <p className="font-serif text-[14px] leading-snug text-[#272018] italic">
                    “{w.quote}”
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (exhibitId === 'E-03') {
    const selectedPassenger =
      PASSENGER_MANIFEST.find((p) => p.berth === selectedBerth) || PASSENGER_MANIFEST[10];
    const dynamicCidNote = getDynamicCidNote(selectedPassenger.berth, discoveredClues);
    return (
      <div className="flex flex-col items-center w-full h-full max-w-5xl">
        <div className="flex items-center justify-between w-full mb-2.5 gap-2">
          <div className="flex items-center gap-2 font-mono-noir text-xs text-amber-200">
            <Users className="w-4 h-4 text-amber-400" />
            <span>15 Registered Souls · LHB 1AC Coach H1</span>
          </div>
          <button
            onClick={() => onDiscoverClue()}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 border font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer ${
              isDiscovered
                ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-300'
                : 'bg-amber-700/35 hover:bg-amber-600/45 border-amber-400 text-amber-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isDiscovered ? 'Manifest Logged' : 'Log Adjacency & 17:46 Booking (E-03)'}</span>
          </button>
        </div>

        <div className="flex-1 w-full min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 overflow-hidden">
          <div className="md:col-span-8 overflow-y-auto rounded bg-[#ebe3d0] text-[#1c1712] border border-[#bfb297] p-3">
            <div className="font-mono-noir text-[11px] font-bold uppercase tracking-wider border-b-2 border-[#3a2d1e] pb-1.5 mb-2 flex justify-between">
              <span>CENTRAL RAILWAY · 11301-S COACH H1 PASSENGER CHART</span>
              <span>14 JUL 2026</span>
            </div>
            <div className="divide-y divide-[#c7b99b] text-xs font-mono-noir">
              {PASSENGER_MANIFEST.map((p) => {
                const active = p.berth === selectedPassenger.berth;
                return (
                  <button
                    key={p.berth}
                    onClick={() => {
                      monsoonAudio.playPinClick();
                      setSelectedBerth(p.berth);
                    }}
                    className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 transition cursor-pointer ${
                      active ? 'bg-[#d4c39e] font-bold' : 'hover:bg-[#e1d6bc]'
                    }`}
                  >
                    <span className="w-28 shrink-0 text-[#6c211b] font-bold">{p.berth}</span>
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="hidden sm:inline text-[10px] text-[#574835]">{p.pnr}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-4 rounded bg-[#14110e] border border-amber-700/40 p-4 flex flex-col justify-between text-xs">
            <div className="space-y-2.5">
              <div className="font-mono-noir text-[10px] uppercase tracking-widest text-amber-400">
                Passenger Record Detail
              </div>
              <div className="font-serif-noir text-lg text-[#f3ead8]">{selectedPassenger.name}</div>
              <div className="font-mono-noir text-[11px] text-amber-300">{selectedPassenger.berth} · PNR {selectedPassenger.pnr}</div>
              <div className="text-stone-300">{selectedPassenger.role}</div>
              <div className="pt-2 border-t border-stone-800 text-stone-200 leading-relaxed">
                {selectedPassenger.status}
              </div>
              {dynamicCidNote && (
                <div className="mt-2 p-2.5 rounded bg-red-950/35 border border-red-700/55 text-red-100 space-y-1">
                  <div className="font-mono-noir text-[9.5px] font-bold uppercase tracking-wider text-red-300">
                    [CID VERIFIED NOTE]
                  </div>
                  <div className="text-[11px] leading-snug">{dynamicCidNote}</div>
                </div>
              )}
            </div>
            <div className="pt-3 border-t border-stone-800 font-mono-noir text-[10px] text-stone-400">
              Coupé E (Berth 17) shares the partition wall directly adjacent to Coupé F (19–20).
            </div>
          </div>
        </div>
      </div>
    );
  }

  // E-04: Interactive TTE Ticket Punch Sheet
  return (
    <div className="flex flex-col items-center w-full h-full max-w-3xl">
      <div className="flex items-center justify-between w-full mb-3 gap-2">
        <div className="flex items-center gap-2 font-mono-noir text-xs text-amber-200">
          <FileText className="w-4 h-4 text-amber-400" />
          <span>Carbon Berth Punch Slip · TTE Tushar Kadam (Berth 23)</span>
        </div>
        <button
          onClick={() => {
            setTteRevealed(true);
            onDiscoverClue();
          }}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 border font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer ${
            isDiscovered
              ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-300'
              : 'bg-amber-700/35 hover:bg-amber-600/45 border-amber-400 text-amber-100'
          }`}
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>{isDiscovered ? 'Bribe Anomaly Logged' : 'Inspect Punch Anomaly'}</span>
        </button>
      </div>

      <div className="flex-1 w-full rounded bg-[#eae1cc] text-[#1c1610] border border-[#b9ab8d] p-5 sm:p-7 shadow-2xl overflow-y-auto flex flex-col justify-between">
        <div>
          <div className="border-b-2 border-[#34281b] pb-2 mb-4 flex justify-between font-mono-noir text-xs font-bold">
            <span>IR / CR · ON-BOARD TTE PUNCH CARD (COACH H1)</span>
            <span>TICKET EXAMINER: T. KADAM</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-noir text-xs">
            {[
              { code: 'CABIN A · 1', guest: 'R. SAWANT', punches: 2, anomaly: true },
              { code: 'CABIN B · 5', guest: 'D. KULKARNI', punches: 1, anomaly: false },
              { code: 'COUPÉ E · 17', guest: 'DR. K. GOKHALE', punches: 1, anomaly: false },
              { code: 'COUPÉ F · 19', guest: 'DR. DESHMUKH', punches: 1, anomaly: false },
              { code: 'COUPÉ G · 21', guest: 'MEERA NAIR', punches: 2, anomaly: true },
              { code: 'CABIN C · 9', guest: 'H. PATEL', punches: 1, anomaly: false },
              { code: 'CABIN D · 13', guest: 'A. MALHOTRA', punches: 1, anomaly: false },
              { code: 'COUPÉ H · 23', guest: 'TTE STAFF', punches: 1, anomaly: false },
            ].map((cell) => (
              <button
                key={cell.code}
                onClick={() => {
                  monsoonAudio.playPinClick();
                  if (cell.anomaly) {
                    setTteRevealed(true);
                    onDiscoverClue();
                  }
                }}
                className={`p-3 border text-left transition cursor-pointer ${
                  cell.anomaly && tteRevealed
                    ? 'bg-red-900/15 border-2 border-red-700 ring-2 ring-red-600/30'
                    : 'bg-[#e1d6bc] border-[#ab9b7c] hover:border-[#6e5638]'
                }`}
              >
                <div className="font-bold text-[11px]">{cell.code}</div>
                <div className="text-[10px] text-[#574531] truncate">{cell.guest}</div>
                <div className="mt-2 flex items-center gap-1.5">
                  {Array.from({ length: cell.punches }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`inline-block w-3.5 h-3.5 rounded-full border-2 ${
                        cell.anomaly ? 'bg-[#7c1d18] border-[#3d0c09]' : 'bg-[#2a2219] border-black'
                      }`}
                    />
                  ))}
                  <span className="text-[10px] font-bold">
                    {cell.punches === 2 ? '2× HOLE!' : '1× OK'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {tteRevealed && (
          <div className="mt-5 p-3.5 bg-[#dfd2b5] border-l-4 border-red-800 font-mono-noir text-xs space-y-1">
            <div className="font-bold text-red-900 uppercase">
              DOUBLE-PUNCH MARGIN RECONCILIATION (21:10 HRS):
            </div>
            <p className="text-[#261c13]">
              TTE Kadam punched Cabin A (1) and Coupé G (21) twice after accepting ₹1,000 cash—corroborating Pantry Receipt E-05 and proving Rohan Sawant stayed inside Coupé G with Meera Nair from 21:10 to 22:05 (alibi verified, cleared of murder).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
