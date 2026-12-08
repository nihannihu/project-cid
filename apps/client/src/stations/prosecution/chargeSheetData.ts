import type { ExhibitId } from '../../store/officeStore';

export interface SuspectOption {
  id: string;
  name: string;
  berth: string;
  role: string;
}

export const SUSPECT_OPTIONS: SuspectOption[] = [
  { id: 'rohan', name: 'Rohan Sawant (41)', berth: 'Cabin A · 1', role: 'VP Commercial, VayuGen' },
  { id: 'ananya', name: 'Ananya Chatterjee (62)', berth: 'Cabin A · 3', role: 'Classical Sitarist' },
  { id: 'raghavendra', name: 'Raghavendra Rao (59)', berth: 'Cabin A · 4', role: 'Retired Bank Manager' },
  { id: 'devendra', name: 'Devendra Kulkarni (56)', berth: 'Cabin B · 5', role: 'Retd. CR Mechanical Engineer' },
  { id: 'pranav', name: 'Pranav Joshi (29)', berth: 'Cabin B · 7', role: 'Tech Startup Founder' },
  { id: 'nikhil', name: 'Nikhil Deshpande (33)', berth: 'Cabin B · 8', role: 'Pharma Regional Sales Rep' },
  { id: 'patels', name: 'Harish & Sunita Patel (52, 49)', berth: 'Cabin C · 9–10', role: 'Textile Merchants' },
  { id: 'vikramjit', name: 'Col. Vikramjit Singh (67)', berth: 'Cabin C · 11', role: 'Retired Army Officer' },
  { id: 'arjun', name: 'Arjun Malhotra (34)', berth: 'Cabin D · 13', role: 'Investigative Journalist' },
  { id: 'farhan', name: 'Adv. Farhan Qureshi (44)', berth: 'Cabin D · 15', role: 'Corporate Defense Counsel' },
  { id: 'kavita', name: 'Dr. Kavita Gokhale (48)', berth: 'Coupé E · 17', role: 'Former VayuGen Toxicologist' },
  { id: 'meera', name: 'Meera Nair (37)', berth: 'Coupé G · 21', role: 'Senior Legal Counsel, BioNova' },
  { id: 'tushar', name: 'TTE Tushar Kadam (45)', berth: 'Coupé H · 23', role: 'Senior Travelling Ticket Examiner' },
  { id: 'suresh', name: 'Suresh Pawar (38)', berth: 'Staff Seat', role: '1AC Coach Attendant' },
];

export const MURDER_METHODS = [
  { id: 'water-carafe', label: 'Vex-Metabolite 9 in Laced Water Carafe (with 21:15 pill)' },
  { id: 'masala-chai', label: 'Poisoned IRCTC Masala Chai Thermos' },
  { id: 'strangulation', label: 'Physical Assault Inside Bolted Coupé' },
];

export const TIME_WINDOWS = [
  { id: '21:41-21:42', label: '21:41 – 21:42 IST (At Monkey Hill Halt MHLC)' },
  { id: '22:11-22:18', label: '22:11 – 22:18 IST (Matching Smashed Wristwatch)' },
  { id: '18:55-19:15', label: '18:55 – 19:15 IST (Prior to CSMT Departure)' },
];

export const MOTIVES = [
  { id: 'bhiwandi-2004-brother', label: '2004 Bhiwandi Blaze · Framing of Sibling/Spouse & Immunity Plea' },
  { id: 'corporate-whistleblower', label: 'Corporate Fixer Contract to Silence Whistleblower Files' },
  { id: 'personal-affair', label: 'Personal Confrontation Over Affair Inside Coach H1' },
];

export const CONSPIRACY_ROLES = [
  { id: 'tkey-watch-stage', label: 'Exterior Emergency T-Key #04 Lock Staging + Smash Watch to 22:11' },
  { id: 'pantry-bribe', label: 'Accepted ₹1,000 Bribe to Falsify Berth Punch Sheet' },
  { id: 'culvert-wait', label: 'Drove Escape SUV Below Monkey Hill Culvert' },
];

export const CRIME2_ACTIONS = [
  { id: 'culvert-drop-2158', label: 'Entered Dead Victim’s Coupé @ 21:50, Stole Files, Tossed @ 21:58 Culvert' },
  { id: 'committed-poisoning', label: 'Delivered Lethal Dose During Tea Service' },
  { id: 'bribe-courier', label: 'Carried ₹4L Undeclared Cash in Cabin B Luggage' },
];

export const ALL_CITABLE_EXHIBITS: { id: ExhibitId; label: string }[] = [
  { id: 'E-01', label: 'FIR Form IIF-I (Margin Note)' },
  { id: 'E-02', label: 'Post-Mortem (#PM-2026-1194)' },
  { id: 'E-03', label: '15-Soul Passenger Manifest' },
  { id: 'E-04', label: 'TTE Double-Punch Sheet' },
  { id: 'E-05', label: 'Crumpled Pantry Receipt' },
  { id: 'E-05B', label: 'Hotel Notepad (T-Key & MHLC)' },
  { id: 'E-06', label: '6-Piece Torn Diary Page' },
  { id: 'E-07', label: 'Karjat PF-2 Reflection Photo' },
  { id: 'E-08', label: 'Door Lock Brass T-Key Gouges' },
  { id: 'E-09', label: 'UV Fluorescein-Tag 4B (Carafe)' },
  { id: 'E-10', label: 'Fingerprint Lifts A & B' },
  { id: 'E-11', label: 'VoiceMemo #44 (21:42 WAG-9 Horn)' },
  { id: 'E-12', label: 'VayuGen R&D GSTIN Watermark' },
  { id: 'E-13', label: 'Darkroom Culvert Drop (21:58)' },
  { id: 'E-15', label: 'Deleted CardioVex Scan & 21:15 Alarm' },
  { id: 'E-16', label: 'Tunnel #9 Cell Blackout Map' },
  { id: 'E-18', label: 'Suresh UPI Retainers (₹2.25L)' },
  { id: 'E-19', label: 'Khalapur FASTag Log (22:19)' },
  { id: 'E-20', label: 'Sealed Arjun Threat / @Monsoon_04' },
  { id: 'E-21', label: 'CSMT Concourse CCTV (18:55)' },
  { id: 'E-22', label: 'CR Ghat Halt Control Log' },
  { id: 'E-23', label: 'Pantry Car CCTV (21:42 Alibi)' },
  { id: 'E-24', label: 'MCA Kokan Marine Shell LLP' },
  { id: 'E-25', label: 'Vahan MH-12-TR-4489' },
  { id: 'E-26', label: 'Panvel 7/12 Extract (Raichand)' },
  { id: 'E-27', label: '19 Nov 2004 Deccan Mirror Blaze' },
  { id: 'E-28', label: 'Sassoon FSL Zero-Chai Addendum' },
  { id: 'INF-01', label: 'Union Tip: Devendra T-Key #04' },
  { id: 'INF-02', label: 'Reporter Tip: Kavita Lab PIN' },
  { id: 'INT-01', label: 'Pawar Confession: Dead @ 21:49' },
  { id: 'INT-02', label: 'Devendra Confession: Brass T-Key #04' },
  { id: 'INT-03', label: 'Kavita Slip: Laced Water Carafe' },
];

export interface ChargeSheetDraft {
  count1Accused: string;
  count1Method: string;
  count1Time: string;
  count1Motive: string;
  count1Exhibits: ExhibitId[];

  count2Accused: string;
  count2Action: string;
  count2Exhibits: ExhibitId[];

  count3Accused: string;
  count3Action: string;
  count3Exhibits: ExhibitId[];
}

export type ValidationOutcome =
  | { ok: true }
  | {
      ok: false;
      title: string;
      reason: string;
      hint: string;
    };

const VALID_MURDER_EXHIBITS = new Set<ExhibitId>([
  'E-07',
  'E-09',
  'E-11',
  'E-12',
  'E-15',
  'E-27',
  'E-28',
  'INF-02',
  'INT-03',
]);
const VALID_CONSPIRACY_EXHIBITS = new Set<ExhibitId>([
  'E-05B',
  'E-06',
  'E-08',
  'E-10',
  'E-27',
  'INF-01',
  'INT-02',
]);
const VALID_THEFT_EXHIBITS = new Set<ExhibitId>([
  'E-10',
  'E-13',
  'E-18',
  'E-19',
  'E-23',
  'E-24',
  'E-25',
  'E-26',
  'INT-01',
]);

export function validateChargeSheet(draft: ChargeSheetDraft): ValidationOutcome {
  // Specific Judicial Traps per Case Bible!
  if (draft.count1Accused === 'suresh') {
    return {
      ok: false,
      title: 'MAGISTRATE REJECTION MEMO — PUNE JMFC-04',
      reason:
        'Cognizance under BNS § 103(1) REFUSED against Suresh Pawar. Pantry Car CCTV (E-23) and Cabin C Patel depositions (E-02) conclusively establish Pawar was serving dinner trays away from Coupé F at 21:42 IST when Dr. Deshmukh suffered fatal cardiac arrest. Moreover, masala chai cups contain zero toxin.',
      hint: 'Separate the two crimes: prove WHO actually dosed Coupé F at 21:14–21:42 versus who raided the briefcase after death at 21:50.',
    };
  }

  if (draft.count1Accused === 'rohan') {
    return {
      ok: false,
      title: 'MAGISTRATE REJECTION MEMO — PUNE JMFC-04',
      reason:
        'Cognizance under BNS § 103(1) REFUSED against Rohan Sawant. Although he argued at CSMT concourse, the crumpled pantry slip (E-05), TTE double-punched sheet (E-04), and Meera Nair’s testimony prove Sawant was inside Coupé G between 21:10 and 22:05.',
      hint: 'Follow the chilled stainless water carafe reflection (E-07) and Fluorescein tracer (E-09).',
    };
  }

  if (
    draft.count1Accused !== 'kavita' ||
    draft.count1Method !== 'water-carafe' ||
    draft.count1Time !== '21:41-21:42' ||
    draft.count1Motive !== 'bhiwandi-2004-brother'
  ) {
    return {
      ok: false,
      title: 'PROSECUTION SCREENING DEFICIENCY — COUNT I (MURDER)',
      reason:
        'Count I accused, toxicological delivery vehicle, time-of-death window, or 2004 nexus does not withstand BNSS § 193 judicial scrutiny.',
      hint: 'Check VoiceMemo #44 (21:42), Post-Mortem E-02, UV Carafe E-09, and the 19 Nov 2004 Deccan Mirror fire (E-27).',
    };
  }

  const murderMatches = draft.count1Exhibits.filter((e) => VALID_MURDER_EXHIBITS.has(e)).length;
  if (murderMatches < 2) {
    return {
      ok: false,
      title: 'INSUFFICIENT CORROBORATION — COUNT I',
      reason: 'Attach at least 2 primary forensic exhibits substantiating Count I Murder against Dr. Kavita Gokhale.',
      hint: 'Cite at least two from E-07, E-09, E-11, E-12, E-27, or E-28.',
    };
  }

  if (draft.count2Accused !== 'devendra' || draft.count2Action !== 'tkey-watch-stage') {
    return {
      ok: false,
      title: 'PROSECUTION SCREENING DEFICIENCY — COUNT II (CONSPIRACY & STAGING)',
      reason:
        'Count II fails to name the Railway Engineer co-conspirator responsible for the exterior emergency T-key locked-room staging and smashed 22:11 wristwatch.',
      hint: 'Inspect Hotel Notepad E-05B, Corridor Lock Macro E-08, and Exterior Cam Fingerprint Lift A (E-10).',
    };
  }

  const consMatches = draft.count2Exhibits.filter((e) => VALID_CONSPIRACY_EXHIBITS.has(e)).length;
  if (consMatches < 2) {
    return {
      ok: false,
      title: 'INSUFFICIENT CORROBORATION — COUNT II',
      reason: 'Attach at least 2 exhibits tying Devendra Kulkarni to the post-mortem locked-room staging.',
      hint: 'Cite at least two from E-05B, E-06, E-08, E-10, E-27, or INF-01.',
    };
  }

  if (draft.count3Accused !== 'suresh' || draft.count3Action !== 'culvert-drop-2158') {
    return {
      ok: false,
      title: 'PROSECUTION SCREENING DEFICIENCY — COUNT III (CRIME #2 THEFT)',
      reason:
        'Count III must charge the separate 21:50–21:58 evidence tampering & corporate briefcase theft off the Monkey Hill culvert.',
      hint: 'Cite Darkroom E-13, Suresh Briefcase Fingerprint Lift B (E-10), or Pantry Alibi E-23 + FASTag E-19.',
    };
  }

  const theftMatches = draft.count3Exhibits.filter((e) => VALID_THEFT_EXHIBITS.has(e)).length;
  if (theftMatches < 2) {
    return {
      ok: false,
      title: 'INSUFFICIENT CORROBORATION — COUNT III',
      reason: 'Attach at least 2 forensic/financial exhibits proving Crime #2 corporate briefcase theft.',
      hint: 'Cite at least two from E-10, E-13, E-18, E-19, E-23, E-24, E-25, or E-26.',
    };
  }

  return { ok: true };
}

export interface TrialObjection {
  id: number;
  title: string;
  defenseArgument: string;
  requiredPrompt: string;
  validPool: ExhibitId[];
  mustIncludeAny: ExhibitId[];
  mustAlsoIncludeAny?: ExhibitId[];
  overruleSpeech: string;
}

export const MOCK_TRIAL_OBJECTIONS: TrialObjection[] = [
  {
    id: 1,
    title: 'OBJECTION 1 OF 3 · THE IMPOSSIBLE LOCKED ROOM',
    defenseArgument:
      '“My Lord! The Lonavala GRP officer broke open Coupé F only to find the brass interior slide bolt locked from within. How could my clients commit murder and walk through solid railway steel?”',
    requiredPrompt: 'Select 2 Exhibits proving exterior emergency T-key tampering & Devendra’s fingerprint:',
    validPool: ['E-08', 'E-10', 'E-05B', 'INF-01', 'E-02', 'E-13'],
    mustIncludeAny: ['E-08'],
    mustAlsoIncludeAny: ['E-10', 'INF-01', 'E-05B'],
    overruleSpeech:
      '“Fresh diagonal gouges on the exterior square cam (E-08) matched with Devendra Kulkarni’s lifted grease thumbprint (E-10) prove the bolt was manipulated silently from the corridor after death. OBJECTION OVERRULED!”',
  },
  {
    id: 2,
    title: 'OBJECTION 2 OF 3 · THE 22:11 WRISTWATCH ALIBI',
    defenseArgument:
      '“Even the victim’s own cracked wristwatch stopped dead at 22:11 IST near Khandala! Both Dr. Gokhale and Mr. Kulkarni remained asleep past 21:25—so the time of death completely clears them!”',
    requiredPrompt: 'Select 2 Exhibits shattering the staged 22:11 watch timeline:',
    validPool: ['E-11', 'E-02', 'E-05B', 'E-15', 'E-16', 'E-22'],
    mustIncludeAny: ['E-11'],
    mustAlsoIncludeAny: ['E-02', 'E-05B', 'E-15', 'E-22'],
    overruleSpeech:
      '“Filtered audio from VoiceMemo #44 isolates the Monkey Hill WAG-9 banker horn at 21:42 alongside his dying gasp (E-11), corroborated by gastric digestion in Autopsy E-02. The watch was smashed post-mortem. OBJECTION OVERRULED!”',
  },
  {
    id: 3,
    title: 'OBJECTION 3 OF 3 · THE SURESH PAWAR CHAI DIVERSION',
    defenseArgument:
      '“Why prosecute Dr. Gokhale when Coach Attendant Suresh Pawar was caught red-handed throwing Deshmukh’s briefcase to a corporate SUV at Monkey Hill?! Surely HE slipped poison into the victim’s masala chai!”',
    requiredPrompt: 'Select 2 Exhibits clearing Suresh of the 21:42 murder & proving poison was in the carafe:',
    validPool: ['E-23', 'E-09', 'E-28', 'E-02', 'E-07', 'E-12'],
    mustIncludeAny: ['E-23'],
    mustAlsoIncludeAny: ['E-09', 'E-28'],
    overruleSpeech:
      '“Pantry Car CCTV places Pawar serving Cabin C thalis at 21:42 exact (E-23), while UV scanning (E-09) and Sassoon GC-MS (E-28) prove masala chai had zero toxin—only the swapped water carafe carried Fluorescein-tagged Vex-Metabolite 9. TWO SEPARATE CRIMES ESTABLISHED!”',
  },
];
