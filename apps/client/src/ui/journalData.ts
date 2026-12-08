export interface CaseMystery {
  id: string;
  number: string;
  question: string;
  inspectorHint: string;
  solvedByAnyClues: string[];
  resolutionSummary: string;
}

export interface TimelineSlot {
  id: string;
  time: string;
  location: string;
  phase: 'BUILDUP' | 'CRIME #1 (MURDER)' | 'THE 7-MIN GAP' | 'CRIME #2 (THEFT & COVER)';
  unlockedByAnyClues: string[];
  actor: string;
  summary: string;
  citation: string;
}

export const CASE_MYSTERIES: CaseMystery[] = [
  {
    id: 'mys-locked-room',
    number: '01',
    question: 'How was Coupé F bolted securely from inside when Dr. Deshmukh was dead on the berth?',
    inspectorHint: 'Check E-08 Door Lock Macro under the 3.8× Magnifier, E-05B Notepad indentation, and LONAVALA Union line INF-01.',
    solvedByAnyClues: ['clue-e08-tkey-cam', 'clue-e05b-indent', 'clue-inf-tkey', 'clue-int-devendra'],
    resolutionSummary:
      'Retired railway engineer Devendra Kulkarni used his unreturned brass Emergency Square T-Key #04 from the exterior corridor cam to lock the sliding door after death.',
  },
  {
    id: 'mys-watch-2211',
    number: '02',
    question: 'Why did the victim’s wristwatch freeze at 22:11 while gastric & acoustic evidence disagree?',
    inspectorHint: 'Compare Sassoon Autopsy E-02 against Audio Lab VoiceMemo_44 (E-11) and 21:42 Pantry Car CCTV (E-23).',
    solvedByAnyClues: ['clue-e11-spectrogram', 'clue-e02-pm', 'clue-e23-pantry-alibi', 'clue-int-devendra'],
    resolutionSummary:
      'True cardiac death occurred at 21:42 during the Monkey Hill banker-horn halt. Devendra crushed the wrist crystal post-mortem to fabricate a 22:11 timeline.',
  },
  {
    id: 'mys-chai-toxin',
    number: '03',
    question: 'Wait—if Sassoon Toxicology clears the masala chai, what actually delivered the poison?',
    inspectorHint: 'Sweep Exhibit E-09 under the 365nm UV torch, inspect E-12 watermark, and order the FSL Addendum in CCTNS.',
    solvedByAnyClues: ['clue-e09-uv-carafe', 'clue-e28-toxicology', 'clue-e15-alarm', 'clue-int-kavita'],
    resolutionSummary:
      'Dr. Kavita Gokhale laced the stainless water carafe (Batch VG-04-BWD with Fluorescein-Tag 4B), which Deshmukh swallowed with his 21:15 beta-blocker tablet.',
  },
  {
    id: 'mys-karjat-reflection',
    number: '04',
    question: 'Who stood beside Coupé F’s frosted corridor window at Karjat PF-2 (20:57 IST)?',
    inspectorHint: 'Magnify Exhibit E-07 Karjat Polaroid window glass glare in the Forensics Suite.',
    solvedByAnyClues: ['clue-e07-reflection', 'clue-int-kavita'],
    resolutionSummary:
      '4× optical zoom in Arjun’s Polaroid catches Dr. Kavita Gokhale reflected in the windowpane carrying the cold stainless steel carafe toward Coupé F.',
  },
  {
    id: 'mys-monkey-hill-drop',
    number: '05',
    question: 'What really happened during the 28-minute Monkey Hill halt (21:34–22:02), and who caught the pouch?',
    inspectorHint: 'Lift Exhibit E-13 in Darkroom, trace MH-12-TR-4489 in Vahan/FASTag, and cross-check Pantry CCTV E-23.',
    solvedByAnyClues: ['clue-e13-darkroom', 'clue-e19-fastag', 'clue-e25-vahan', 'clue-int-suresh'],
    resolutionSummary:
      'Crime #2 (7 minutes after Crime #1): Attendant Suresh Pawar entered Coupé F at 21:49 on Panaji retainers (₹2.25L), stole Deshmukh’s binder, and tossed it at 21:58 to Raichand’s waiting Safari MH-12-TR-4489.',
  },
  {
    id: 'mys-bhiwandi-2004',
    number: '06',
    question: 'What binds a retired railwayman and an ex-toxicologist together across Coach H1 tonight?',
    inspectorHint: 'Search the 19 Nov 2004 Press Microfilm inside CCTNS Terminal and decode phone passcode 181104.',
    solvedByAnyClues: ['clue-e27-2004-fire', 'clue-e06-diary', 'clue-e15-deleted'],
    resolutionSummary:
      '18 November 2004 (181104): The VayuGen Bhiwandi Annex fire killed Devendra’s wife Asha Kulkarni and framed Kavita’s brother Siddharth Gokhale while Deshmukh cashed out on the IPO.',
  },
];

export const TIMELINE_SLOTS: TimelineSlot[] = [
  {
    id: 'tl-1855',
    time: '18:55 IST',
    location: 'Mumbai CSMT Platform 14',
    phase: 'BUILDUP',
    unlockedByAnyClues: ['clue-e14-cab', 'clue-e04-tte'],
    actor: 'Dr. Deshmukh & Rohan Sawant',
    summary:
      'Flooding forces Deshmukh onto 11301-S Coach H1 Coupé F; Rohan Sawant confronts him at CSMT gate (red herring argument).',
    citation: 'E-14 / E-21',
  },
  {
    id: 'tl-2057',
    time: '20:57 IST',
    location: 'Karjat Station (PF-2)',
    phase: 'BUILDUP',
    unlockedByAnyClues: ['clue-e07-reflection', 'clue-e05b-indent'],
    actor: 'Devendra Kulkarni & Dr. Kavita Gokhale',
    summary:
      'Devendra boards Karjat B-5; Kavita approaches Coupé F carrying laced water carafe caught in Arjun’s window reflection.',
    citation: 'E-03 / E-07',
  },
  {
    id: 'tl-2110',
    time: '21:10 – 21:18 IST',
    location: 'Ascending Bhor Ghat · Pre-Tunnel #9',
    phase: 'BUILDUP',
    unlockedByAnyClues: ['clue-e04-tte', 'clue-e05-back', 'clue-e15-alarm'],
    actor: 'Rohan (Alibi) · Deshmukh (Pill)',
    summary:
      'Rohan bribes TTE Kadam ₹1,000 for Coupé G swap. Inside Coupé F, Deshmukh swallows his 21:15 beta-blocker with laced carafe water at 21:18.',
    citation: 'E-04 / E-05 / E-15',
  },
  {
    id: 'tl-2142',
    time: '21:42 IST',
    location: 'Monkey Hill Halt (MHLC)',
    phase: 'CRIME #1 (MURDER)',
    unlockedByAnyClues: ['clue-e11-spectrogram', 'clue-e23-pantry-alibi', 'clue-e09-uv-carafe'],
    actor: 'Dr. Kavita Gokhale (Principal)',
    summary:
      'WAG-9 banker horn echoes as Deshmukh suffers Vex-Metabolite cardiac arrest inside Coupé F—at the exact instant Suresh serves Cabin C on Pantry CCTV.',
    citation: 'E-09 / E-11 / E-23',
  },
  {
    id: 'tl-2146',
    time: '21:45 – 21:48 IST',
    location: 'Monkey Hill Halt · Coupé F Corridor',
    phase: 'THE 7-MIN GAP',
    unlockedByAnyClues: ['clue-e08-tkey-cam', 'clue-e10-fingerprints', 'clue-int-devendra'],
    actor: 'Devendra Kulkarni (Accomplice)',
    summary:
      'Using retained CR Brass T-Key #04, Devendra unlocks Coupé F, smashes Deshmukh’s wristwatch crystal to 22:11, and throws the bolt shut from outside.',
    citation: 'E-08 / E-10 / INT-02',
  },
  {
    id: 'tl-2149',
    time: '21:49 – 21:58 IST',
    location: 'South Vestibule · MHLC Culvert',
    phase: 'CRIME #2 (THEFT & COVER)',
    unlockedByAnyClues: ['clue-e13-darkroom', 'clue-e19-fastag', 'clue-int-suresh'],
    actor: 'Suresh Pawar & Sahyadri Fixer',
    summary:
      '7 MINUTES POST-MORTEM: Suresh takes the already-dead victim’s binder for Panaji cash (₹2.25L) and drops it at 21:58 to Tata Safari MH-12-TR-4489.',
    citation: 'E-13 / E-18 / E-19 / INT-01',
  },
  {
    id: 'tl-2226',
    time: '22:26 IST',
    location: 'Lonavala Railway Station',
    phase: 'CRIME #2 (THEFT & COVER)',
    unlockedByAnyClues: ['clue-e01-back', 'clue-e02-pm', 'clue-e20-social'],
    actor: 'GRP & Pune SCB Dispatch',
    summary:
      'Locked door forced open by GRP; smashed 22:11 watch misleads initial inquest until Mantralaya transfers FIR 0418/2026 to your desk.',
    citation: 'E-01 / E-02 / E-20',
  },
];
