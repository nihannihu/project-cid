import type { DiscoveredClue, ExhibitId } from '../../store/officeStore';

export interface PhysicalExhibitMeta {
  id: ExhibitId;
  shortLabel: string;
  title: string;
  subtitle: string;
  mechanicBadge: string;
  hint: string;
  clue: DiscoveredClue;
}

export const PHYSICAL_EXHIBITS: PhysicalExhibitMeta[] = [
  {
    id: 'E-01',
    shortLabel: 'FIR Form IIF-I',
    title: 'Official FIR Form IIF-I (CCTNS)',
    subtitle: 'FIR No. 0418/2026 · PS Karjat GRP → CID Special Crime Branch',
    mechanicBadge: 'Flip Page & Inspect Reverse Endorsement',
    hint: 'Examine the official charge sheet, then flip the FIR sheet over to inspect the Magistrate Dispatch & DCP transfer margin.',
    clue: {
      id: 'clue-e01-back',
      exhibitId: 'E-01',
      title: 'Mantralaya Priority Transfer & Panaji Note',
      detail:
        'Reverse endorsement by DCP A. R. Deshpande carries a faint pencil margin note: "Priority transfer from Mantralaya — check Panaji corporate link."',
    },
  },
  {
    id: 'E-02',
    shortLabel: 'Post-Mortem & Wit.',
    title: 'Medico-Legal Autopsy & Witness Depositions',
    subtitle: 'Sassoon Hospital PM #2026-1194 · 5 Signed Coach H1 Statements',
    mechanicBadge: 'Autopsy Window & 5 Witness Statements',
    hint: 'Compare gastric digestion time of death (21:35–21:55) against the smashed 22:11 watch and inspect Cabin C Patel alibi.',
    clue: {
      id: 'clue-e02-pm',
      exhibitId: 'E-02',
      title: 'Gastric Time of Death (21:35–21:55) Contradicts 22:11 Watch',
      detail:
        'Autopsy places death between 21:35 and 21:55 IST (choking acute cardiac arrest); Patel couple confirms Suresh Pawar served Cabin C at 21:42.',
    },
  },
  {
    id: 'E-03',
    shortLabel: '15-Soul Chart',
    title: 'IRCTC Coach H1 Complete Reservation Chart',
    subtitle: '11301-S Monsoon Express · 15 Registered Occupants (Berths 1–24 + Staff)',
    mechanicBadge: '15-Passenger Roster & Berth Adjacency',
    hint: 'Check boarding times and berth positions: who sleeps directly next to Coupé F (19–20), and who boarded on a 17:46 current ticket?',
    clue: {
      id: 'clue-e03-manifest',
      exhibitId: 'E-03',
      title: 'Coupé E Adjacency & Last-Minute Coupé F Booking',
      detail:
        'Victim booked Coupé F solo at 17:46; ex-toxicologist Dr. Kavita Gokhale occupies adjacent Coupé E (Berth 17); railway engineer Devendra Kulkarni holds Cabin B (5).',
    },
  },
  {
    id: 'E-04',
    shortLabel: 'TTE Punch Sheet',
    title: 'TTE Tushar Kadam’s Carbon Berth Punch Sheet',
    subtitle: 'Hand-Punched Coach H1 Occupancy Slip · 14 July 2026',
    mechanicBadge: 'Inspect Double-Punch Berth Anomaly',
    hint: 'Click the irregular double-punched berths on Cabin A (Berth 1) and Coupé G (Berth 21) to uncover the ₹1,000 hush swap.',
    clue: {
      id: 'clue-e04-tte',
      exhibitId: 'E-04',
      title: 'Double-Punched Berth Clears Rohan Sawant',
      detail:
        'TTE punched Cabin A (1) AND Coupé G (21) twice after accepting ₹1,000 cash from Rohan Sawant—confirming Rohan stayed inside Coupé G with Meera Nair from 21:10 to 22:05.',
    },
  },
  {
    id: 'E-05',
    shortLabel: 'Pantry Receipt',
    title: 'Crumpled IRCTC Pantry Thermal Receipt',
    subtitle: 'Recovered near South Vestibule Bin · Timestamp 21:12:08 HRS',
    mechanicBadge: 'Flip & Tilt Crumpled Thermal Slip',
    hint: 'Flip this crumpled thermal receipt over to check the reverse side for hasty ballpoint handwriting.',
    clue: {
      id: 'clue-e05-back',
      exhibitId: 'E-05',
      title: 'Rohan Sawant’s Coupé G Bribe Note',
      detail:
        'Backside ballpoint note: "Coupe G — 2 glasses, Rs. 1,000 cash. Keep TTE Kadam quiet. — R.S." Places Rohan in Coupé G during the murder window.',
    },
  },
  {
    id: 'E-05B',
    shortLabel: 'Hotel Notepad',
    title: 'Seized Hotel Notepad Sheet',
    subtitle: 'Hotel Sahyadri Palace, Lonavala · Recovered from Devendra Kulkarni’s Satchel',
    mechanicBadge: '2B Graphite Rubbing & Grazing Lamp Tilt',
    hint: 'The top sheet was torn off, leaving invisible pressure grooves. Switch to 2B Graphite Pencil and shade across the page—or tilt under the lamp.',
    clue: {
      id: 'clue-e05b-indent',
      exhibitId: 'E-05B',
      title: 'Monkey Hill T-Key & 22:11 Watch Plan',
      detail:
        'Graphite rubbing exposes indented plan: "MONKEY HILL (MHLC) — BRAKE HALT 21:34–22:02 · USE CENTRAL RLY T-KEY #04 · SET WATCH 22:11 · FOR ASHA — 18 NOV 2004."',
    },
  },
  {
    id: 'E-06',
    shortLabel: 'Torn Diary (6 pcs)',
    title: 'Shredded Personal Diary Page',
    subtitle: '6 Torn Lined Fragments · Recovered from Coupé F Waste Bin',
    mechanicBadge: 'Drag, Rotate (R) & Snap Torn Fragments',
    hint: 'Drag each jagged paper fragment into position and press R (or click Rotate) until all 6 pieces snap together with tape.',
    clue: {
      id: 'clue-e06-diary',
      exhibitId: 'E-06',
      title: 'Deshmukh’s Self-Serving 2004 Immunity Draft',
      detail:
        'Reconstructed diary reveals Deshmukh planned a 23:45 Pune immunity deal implicating Chairman Raichand while leaving dead pharmacist Siddharth Gokhale framed forever.',
    },
  },
  {
    id: 'E-12',
    shortLabel: 'GSTIN Invoice',
    title: 'VayuGen R&D Cold-Chain GSTIN Invoice',
    subtitle: 'GSTIN 27AABCV4821K1Z5 · Wakad Cold-Storage Dispatch Manifest',
    mechanicBadge: 'Hold Against Tungsten Lamp Backlight',
    hint: 'Click "Hold Up To Tungsten Lamp" and sweep the warm light behind the paper fibers to expose the embedded security watermark.',
    clue: {
      id: 'clue-e12-watermark',
      exhibitId: 'E-12',
      title: 'Revoked Toxicologist Reagent Watermark',
      detail:
        'Backlit security watermark reveals: "RESTRICTED PRECURSOR · BATCH VG-04-BWD · FLUORESCEIN-TAG 4B · AUTH: DR. K. GOKHALE [REVOKED 2019]."',
    },
  },
];

export const EXHIBIT_MAP: Record<ExhibitId, PhysicalExhibitMeta> = Object.fromEntries(
  PHYSICAL_EXHIBITS.map((ex) => [ex.id, ex])
) as Record<ExhibitId, PhysicalExhibitMeta>;
