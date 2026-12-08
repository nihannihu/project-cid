import { type DiscoveredClue } from '../../store/officeStore';

export const TERMINAL_CLUES: Record<string, DiscoveredClue> = {
  bhiwandiFire: {
    id: 'clue-e27-2004-fire',
    exhibitId: 'E-27',
    title: '19 Nov 2004 Bhiwandi Annex II Fire',
    detail:
      'Deccan Mirror archive names 23yo pharmacist Siddharth Gokhale (framed) & trial volunteer Asha Kulkarni among 8 dead at VayuGen Bhiwandi.',
  },
  vahan: {
    id: 'clue-e25-vahan',
    exhibitId: 'E-25',
    title: 'MH-12-TR-4489 Registered to Sahyadri Cold-Chain',
    detail:
      'Black Tata Safari Storme flagged on Monkey Hill embankment belongs to Sahyadri Cold-Chain Logistics Pvt. Ltd. (Panvel).',
  },
  fastag: {
    id: 'clue-e19-fastag',
    exhibitId: 'E-19',
    title: 'Khalapur Toll Plaza FASTag @ 22:19',
    detail:
      'Subpoenaed NHAI log places MH-12-TR-4489 clearing Khalapur Toll Plaza westbound toward Mumbai at 22:19:41—21 mins after the culvert drop.',
  },
  mca: {
    id: 'clue-e24-mca',
    exhibitId: 'E-24',
    title: 'Kokan Marine Consultancy Shell Network',
    detail:
      'Panaji LLP used to funnel fixers & payoffs—lists 2 active corporate nominees plus a sealed 3rd nominee seat (`DCP-ARD`).',
  },
  land: {
    id: 'clue-e26-land',
    exhibitId: 'E-26',
    title: 'Panvel 7/12 Extract → Chairman Raichand',
    detail:
      'Survey No. 114/2B (Sahyadri Cold-Chain warehouse) sits directly under Raichand Holdings Trust, tying VayuGen Chairman to the culvert fixer.',
  },
  pantryAlibi: {
    id: 'clue-e23-pantry-alibi',
    exhibitId: 'E-23',
    title: 'Pantry Car CCTV 21:42 Clears Suresh of Murder',
    detail:
      'At exact moment of Deshmukh’s 21:42 cardiac death, Suresh Pawar is visible in Pantry Car Cam-02 collecting Cabin C dinner thalis!',
  },
  csmtCctv: {
    id: 'clue-e21-csmt',
    exhibitId: 'E-21',
    title: 'CSMT Concourse Confrontation (18:55)',
    detail:
      'Platform 14 CCTV captures Rohan Sawant confronting Dr. Deshmukh at 18:55 before boarding Coach H1.',
  },
  ghatLog: {
    id: 'clue-e22-ghat-log',
    exhibitId: 'E-22',
    title: 'CR Ghat Control Log: Monkey Hill Halt 21:34–22:02',
    detail:
      'Central Railway Traction Control confirms 11301-S held at Monkey Hill (MHLC) for 28 minutes due to boulder slip at Km 116/4.',
  },
  socialPrint: {
    id: 'clue-e20-social',
    exhibitId: 'E-20',
    title: 'Arjun Malhotra Sealed Thread (Monsoon_04)',
    detail:
      'Thermal-sealed snapshot preserves journalist @arjun_dispatch post confirming anonymous tipster `Monsoon_04` alerted press before Lonavala.',
  },
  sureshUpi: {
    id: 'clue-e18-suresh-upi',
    exhibitId: 'E-18',
    title: 'Suresh Pawar Hidden UPI Payouts (₹2.25L)',
    detail:
      'Bank trace reveals three ₹75,000 retainer transfers to Coach Attendant Suresh Pawar from Kokan Marine Consultancy LLP prior to 14 July.',
  },
  toxicology: {
    id: 'clue-e28-toxicology',
    exhibitId: 'E-28',
    title: 'Sassoon FSL Addendum: ZERO Toxin in Chai',
    detail:
      'GC-MS confirms fatal `Vex-Metabolite 9` + `Fluorescein-Tag 4B` strictly in blood/water carafe; masala chai cups contained zero poison.',
  },
};

export interface ArchiveArticle {
  id: string;
  date: string;
  paper: string;
  headline: string;
  tags: string[];
  summary: string;
  body: string;
  isKey2004?: boolean;
}

export const NEWSPAPER_ARCHIVE: ArchiveArticle[] = [
  {
    id: 'news-2004-fire',
    date: '19 NOV 2004',
    paper: 'THE DECCAN MIRROR · FRONT PAGE',
    headline: 'INFERNO AT VAYUGEN BHIWANDI ANNEX CLAIMS EIGHT; JUNIOR PHARMACIST BLAMED',
    tags: ['2004', 'bhiwandi', 'vayugen', 'gokhale', 'kulkarni', 'asha', 'siddharth', 'fire'],
    isKey2004: true,
    summary:
      'Explosion at Phase-II CardioVex annex kills 7 trial subjects and 1 staffer. Inquiry closes after solvent-storage negligence ruling.',
    body: 'BHIWANDI — A midnight chemical blaze gutted VayuGen Pharma’s Clinical Testing Annex II on 18 November 2004, killing seven Phase-II cardiac volunteers—among them Asha Kulkarni (34) of Lonavala—and 23-year-old night-shift pharmacist Siddharth Gokhale. Quality Director Dr. V. Deshmukh submitted signed compliance logs attributing the ignition to improper acetone handling by Gokhale. Gokhale’s elder sister, toxicologist Kavita Gokhale, and engineer Devendra Kulkarni walked out of the coroner’s hearing calling the file a "corporate cremation of clinical failure."',
  },
  {
    id: 'news-2005-ipo',
    date: '04 APR 2005',
    paper: 'BOMBAY FINANCIAL CHRONICLE',
    headline: 'VAYUGEN PHARMA LISTS AT ₹1,420 CRORE VALUATION AFTER BHIWANDI CLOSURE',
    tags: ['2005', 'vayugen', 'raichand', 'ipo', 'deshmukh'],
    summary:
      'Chairman Harshvardhan Raichand hails clean audit following swift insurance settlement.',
    body: 'MUMBAI — Clearing its final regulatory hurdle within four months of the Bhiwandi industrial closure, VayuGen Pharmaceuticals oversubscribed 18x on Dalal Street. Chairman Harshvardhan Raichand praised Chief Compliance Architect Dr. Vikramaditya Deshmukh for preserving institutional investor confidence.',
  },
  {
    id: 'news-2025-cdsco',
    date: '11 DEC 2025',
    paper: 'DECCAN DISPATCH · HEALTH DESK',
    headline: 'CDSCO SEEKS ARCHIVED RAW LOGS FROM VAYUGEN PRE-2006 TRIALS',
    tags: ['2025', 'cdsco', 'vayugen', 'arjun', 'whistleblower'],
    summary:
      'Federal drug panel re-examines legacy CardioVex arrhythmia filings following anonymous petition.',
    body: 'PUNE — Central Drugs Standard Control Organisation inspectors issued a sealed show-cause notice seeking pre-IPO clinical raw data notebooks after an anonymous dossier flagged unexplained cardiac deaths in Thane district.',
  },
  {
    id: 'news-2026-monsoon',
    date: '14 JUL 2026',
    paper: 'WESTERN RAIL GAZETTE · EVENING BULLETIN',
    headline: 'RED ALERT ACROSS SAHYADRI GHATS; EXPRESSWAY DRAINAGE CONGESTED',
    tags: ['2026', 'monsoon', 'bhor ghat', 'khalapur', 'express'],
    summary:
      'IMD issues extreme rainfall warning between Karjat, Khalapur and Lonavala; banking locos doubled.',
    body: 'KARJAT — Over 160mm rain in four hours flooded low-lying approach ramps near Panvel–Khalapur while Central Railway stationed double banker WAG-9 locomotives at Karjat to haul evening mail trains up the 1:37 Bhor Ghat incline.',
  },
];

export interface VahanRecord {
  plate: string;
  vehicle: string;
  color: string;
  owner: string;
  chassis: string;
  address: string;
  note: string;
  isSuspectVehicle: boolean;
}

export const VAHAN_DATABASE: VahanRecord[] = [
  {
    plate: 'MH-12-TR-4489',
    vehicle: 'TATA SAFARI STORME VX (4×4)',
    color: 'OBS. BLACK · TINTED GLASS',
    owner: 'SAHYADRI COLD-CHAIN LOGISTICS PVT. LTD.',
    chassis: 'MAT617029KNP44891',
    address: 'Plot 114/2B, Panvel Logistics Park, Raigad 410206',
    note: 'Fleet vehicle active along Old Mumbai–Pune Highway & Khalapur Toll Corridor on 14 Jul night.',
    isSuspectVehicle: true,
  },
  {
    plate: 'MH-01-DK-7721',
    vehicle: 'MERCEDES-BENZ E220D',
    color: 'IRIDIUM SILVER',
    owner: 'DR. VIKRAMADITYA DESHMUKH',
    chassis: 'WDD2130042A772109',
    address: 'Sea Breeze Tower, Worli Sea Face, Mumbai 400018',
    note: 'Chauffeur Shinde returned car to Worli garage at 17:41 after Panvel Expressway flood block.',
    isSuspectVehicle: false,
  },
];

export interface McaCompany {
  cin: string;
  name: string;
  roc: string;
  status: string;
  directors: string[];
  flag: string;
}

export const MCA_DATABASE: McaCompany[] = [
  {
    cin: 'LLP-AAK-4490',
    name: 'KOKAN MARINE CONSULTANCY LLP',
    roc: 'RoC Goa · Panaji (18 June Rd)',
    status: 'ACTIVE · SHELL RISK ELEVATED',
    directors: [
      '1. M. FERNANDES (NOMINEE DIRECTOR)',
      '2. R. KARKERA (NOMINEE DIRECTOR)',
      '3. [RESTRICTED NOMINEE SEAT · REF CODE: DCP-ARD · VERIFY TRANSFER ORDER]',
    ],
    flag: 'Zero port assets registered. Disbursed ₹2.25L via UPI retainers & retains private Pune logistics fleet contracts.',
  },
  {
    cin: 'U63020MH2018PTC310884',
    name: 'SAHYADRI COLD-CHAIN LOGISTICS PVT. LTD.',
    roc: 'RoC Mumbai',
    status: 'ACTIVE',
    directors: ['1. HARSHVARDHAN RAICHAND TRUSTEE', '2. B. G. PARANJAPE (CHIEF SECURITY)'],
    flag: 'Registered fleet owner of Tata Safari MH-12-TR-4489. Operates warehouse at Panvel Survey 114/2B.',
  },
];

export interface LandExtract {
  surveyNo: string;
  taluka: string;
  area: string;
  registeredHolder: string;
  encumbrance: string;
  linkNote: string;
}

export const LAND_EXTRACTS: LandExtract[] = [
  {
    surveyNo: 'SURVEY NO. 114 / 2B',
    taluka: 'Panvel, Dist. Raigad',
    area: '4.80 Hectares (Cold-Chain Hub)',
    registeredHolder: 'RAICHAND HOLDINGS TRUST (Beneficiary: Harshvardhan Raichand, Chairman VayuGen Pharma)',
    encumbrance: 'Leased 99-yr token ₹1/yr to Sahyadri Cold-Chain Logistics (Owner of MH-12-TR-4489)',
    linkNote: 'Direct documentary ownership tie between VayuGen Chairman and the Monkey Hill culvert pickup vehicle.',
  },
  {
    surveyNo: 'PLOT 44 · MIDC PHASE II',
    taluka: 'Bhiwandi, Dist. Thane',
    area: '1.25 Hectares (Decommissioned)',
    registeredHolder: 'VAYUGEN PHARMACEUTICALS LTD.',
    encumbrance: 'Sealed post-fire 18 Nov 2004; demolishment permit issued Jan 2005.',
    linkNote: 'Site of the 2004 CardioVex clinical trial disaster.',
  },
];

export interface CctvFeedItem {
  id: string;
  camCode: string;
  title: string;
  timestamp: string;
  location: string;
  summary: string;
  sceneType: 'csmt' | 'ghat' | 'pantry';
}

export const CCTV_FEEDS: CctvFeedItem[] = [
  {
    id: 'cctv-csmt',
    camCode: 'CR-CSMT-PF14-CAM04',
    title: 'E-21 · CSMT Concourse Departure',
    timestamp: '18:55:14 IST',
    location: 'Mumbai CSMT Platform 14 Gate',
    summary:
      'Rohan Sawant (VP Commercial) grabs Deshmukh’s shoulder near Coach H1 boarding door in heated 40-second exchange before parting.',
    sceneType: 'csmt',
  },
  {
    id: 'cctv-ghat',
    camCode: 'CR-TRAC-MHLC-LOG',
    title: 'E-22 · Ghat Traction Control Log',
    timestamp: '21:34 – 22:02 IST',
    location: 'Monkey Hill Technical Cabin (MHLC)',
    summary:
      'Emergency signal RED at Km 116/4 monsoon boulder slip. 11301-S Monsoon Express held stationary 28m 12s directly beside Old Hwy service culvert.',
    sceneType: 'ghat',
  },
  {
    id: 'cctv-pantry',
    camCode: 'CR-11301S-PANTRY-CAM02',
    title: 'E-23 · Pantry Car Service Vestibule',
    timestamp: '21:42:08 IST',
    location: 'Hot-Case Counter · Coach PC-01',
    summary:
      'Coach Attendant Suresh Pawar clearly visible collecting two covered Cabin C dinner thalis for Harish & Sunita Patel at exact time of death (21:42)!',
    sceneType: 'pantry',
  },
];
