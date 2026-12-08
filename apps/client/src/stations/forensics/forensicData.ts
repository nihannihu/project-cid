import type { DiscoveredClue, ForensicToolId } from '../../store/officeStore';

export interface ForensicInstrumentMeta {
  id: ForensicToolId;
  shortLabel: string;
  title: string;
  exhibitSummary: string;
  hint: string;
  clueIds: string[];
}

export const FORENSIC_CLUES: Record<string, DiscoveredClue> = {
  'clue-e07-reflection': {
    id: 'clue-e07-reflection',
    exhibitId: 'E-07',
    title: 'Karjat Polaroid Glass Reflection',
    detail:
      '4× optical magnification on Karjat PF-2 Polaroid (20:57) reveals Dr. Kavita Gokhale reflected in Coupé F’s window glass carrying a chilled stainless steel carafe.',
  },
  'clue-e08-tkey-cam': {
    id: 'clue-e08-tkey-cam',
    exhibitId: 'E-08',
    title: 'Exterior Corridor T-Key Cam Scratches',
    detail:
      'Macro inspection of Coupé F’s sliding door shows fresh diagonal brass micro-scratches inside the EXTERIOR emergency T-key override cam—proving it was locked from outside.',
  },
  'clue-e09-uv-carafe': {
    id: 'clue-e09-uv-carafe',
    exhibitId: 'E-09',
    title: 'UV Fluorescein-Tag 4B on Water Carafe',
    detail:
      '365nm UV sweep exposes bright green FLUORESCEIN-TAG 4B residue on the stainless water carafe rim & napkin (matching GSTIN Batch VG-04-BWD). Zero trace on the masala chai thermos.',
  },
  'clue-e10-fingerprints': {
    id: 'clue-e10-fingerprints',
    exhibitId: 'E-10',
    title: 'Dual Latent Print Verification',
    detail:
      'Exterior T-Key Cam grease print matches Devendra Kulkarni (98.4%). Briefcase blank A4 paper ream print matches Coach Attendant Suresh Pawar (97.9% — NOT on carafe!).',
  },
  'clue-e13-darkroom': {
    id: 'clue-e13-darkroom',
    exhibitId: 'E-13',
    title: 'Monkey Hill Culvert Pouch Drop (21:58)',
    detail:
      'Shadow recovery on CAM-MHLC-04 exposes Suresh Pawar tossing a waterproof courier pouch off the South Vestibule toward a waiting black Tata Safari: MH-12-TR-4489.',
  },
  'clue-e11-spectrogram': {
    id: 'clue-e11-spectrogram',
    exhibitId: 'E-11',
    title: '21:42 WAG-9 Horn & Dying Whisper',
    detail:
      'Bandpass filtering (320–2,800 Hz) strips rain & AC hum, isolating a 21:42 WAG-9 banker horn in Monkey Hill Tunnel #14, dying whisper "...Kav—", and exterior bolt click—shattering the 22:11 watch alibi.',
  },
};

export const FORENSIC_INSTRUMENTS: ForensicInstrumentMeta[] = [
  {
    id: 'magnifier',
    shortLabel: 'Magnifier',
    title: '3.8× Brass Optical Magnifier',
    exhibitSummary: 'Exhibits E-07 (Karjat PF-2 Polaroid) & E-08 (Coupé F Door Lock Macro)',
    hint: 'Sweep the optical magnifying lens over the Coupé F window reflection (E-07) and the exterior brass lock housing (E-08).',
    clueIds: ['clue-e07-reflection', 'clue-e08-tkey-cam'],
  },
  {
    id: 'uv',
    shortLabel: 'UV Light',
    title: '365nm UV Blacklight Scanner',
    exhibitSummary: 'Exhibit E-09 · Coupé F Beverage Carafes & Napkin Swab',
    hint: 'Turn on the 365nm UV Torch and sweep slowly across all three seized items on the evidence tray.',
    clueIds: ['clue-e09-uv-carafe'],
  },
  {
    id: 'fingerprint',
    shortLabel: 'Prints',
    title: 'Latent Fingerprint Dusting & Ridge Comparator',
    exhibitSummary: 'Exhibit E-10 · Lifts A (Exterior T-Key Cam) & B (Briefcase A4 Reams)',
    hint: 'Dust each lifted print with aluminum powder, then align and match ridge patterns against Coach H1 suspects.',
    clueIds: ['clue-e10-fingerprints'],
  },
  {
    id: 'darkroom',
    shortLabel: 'Darkroom',
    title: 'Red-Safelight Photo Darkroom Workstation',
    exhibitSummary: 'Exhibit E-13 · Monkey Hill Cabin Night CCTV (CAM-MHLC-04)',
    hint: 'Raise Exposure & Shadow Gamma while balancing Contrast to pull the silhouette and SUV license plate out of darkness.',
    clueIds: ['clue-e13-darkroom'],
  },
  {
    id: 'audio',
    shortLabel: 'Audio EQ',
    title: 'Multi-Track Audio Forensics & EQ Lab',
    exhibitSummary: 'Exhibit E-11 · VoiceMemo_44.wav (16s Seized Handset Clip)',
    hint: 'Press Play, cut low bogie rumble (~350 Hz High-Pass), cut high rain hiss (~2,600 Hz Low-Pass), and enable the 180 Hz Notch.',
    clueIds: ['clue-e11-spectrogram'],
  },
];
