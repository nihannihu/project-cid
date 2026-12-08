import type { LeaderboardRun } from '../store/officeStore';

export interface SeasonCaseEntry {
  id: string;
  caseNumber: string;
  title: string;
  subtitle: string;
  location: string;
  date: string;
  status: 'live' | 'locked' | 'coming';
  difficultyStars: number;
  estTime: string;
  firstTryRate: string;
  coverImg: string;
  hook: string;
}

export const SEASON_1_CASES: SeasonCaseEntry[] = [
  {
    id: 'CID-MH-2026-0418',
    caseNumber: 'CASE 01 · SEASON 1 PROLOGUE',
    title: 'Carriage No. 4 — The Monsoon Express',
    subtitle: 'Bhor Ghat Locked-Room Homicide · FIR 0418/2026',
    location: 'Karjat → Monkey Hill (MHLC) → Lonavala',
    date: '14 July 2026',
    status: 'live',
    difficultyStars: 4,
    estTime: '2.5 – 4.5 Hrs',
    firstTryRate: '31% First-Try Conviction',
    coverImg: '/evidence/thumb/e07_karjat_polaroid.webp',
    hook: 'VayuGen’s Chief Compliance Officer is dead inside a bolted-from-inside First AC coupé—carrying blackmail files and chased by ghosts from a 2004 Bhiwandi fire.',
  },
  {
    id: 'CID-MH-2026-0509',
    caseNumber: 'CASE 02 · SEASON 1 EXPANSION',
    title: 'The Panaji Ledger',
    subtitle: 'Follows Kokan Marine 3rd Nominee & Transfer Order',
    location: 'Panaji Port → Mumbai Mantralaya',
    date: 'Season 1 Pass',
    status: 'locked',
    difficultyStars: 5,
    estTime: '4 – 6 Hrs',
    firstTryRate: 'New Release',
    coverImg: '/evidence/thumb/phone_ledger_scan.webp',
    hook: 'Who hides behind code DCP-ARD inside Panaji’s shell registry—and why was your own transfer order rushed overnight?',
  },
  {
    id: 'CID-MH-2026-0614',
    caseNumber: 'CASE 03 · COLD CASE ARCHIVE',
    title: 'Dockyard Manifest 77',
    subtitle: 'Mumbai Port Trust Bonded Cold-Storage Heist',
    location: 'Indira Dock · Berth 19',
    date: 'Coming Soon',
    status: 'coming',
    difficultyStars: 4,
    estTime: '3 – 4 Hrs',
    firstTryRate: 'Case Friday Drop',
    coverImg: '/evidence/thumb/cctv_e21_csmt.webp',
    hook: 'A container vanished during a cyclonic blackout leaving forged AIS radar pings and a retired customs surveyor.',
  },
  {
    id: 'CID-MH-2026-0722',
    caseNumber: 'CASE 04 · SEASON 1 FINALE',
    title: 'The Lonavala Tunnel',
    subtitle: 'Special Crime Branch Internal Inquiry',
    location: 'Tunnel #14 · Old Mumbai–Pune Grade',
    date: 'Season 1 Finale',
    status: 'coming',
    difficultyStars: 5,
    estTime: '5+ Hrs',
    firstTryRate: 'Endgame Event',
    coverImg: '/evidence/thumb/polaroid_2004_fire.webp',
    hook: 'Every loose wire from Bhiwandi, Worli, and Mantralaya converges inside the monsoon-flooded railway bore.',
  },
];

export const SEED_LEADERBOARD_RUNS: LeaderboardRun[] = [
  {
    id: 'seed-1',
    officerName: 'DCP R. Sawant',
    rank: 'DCP Special Crime',
    mode: 'hardcore',
    grade: 'S',
    credibility: 100,
    resourcesSaved: 5,
    elapsedSeconds: 3840,
    firstTry: true,
    squadCode: 'MUM-0091',
    completedAt: '2026-12-06',
  },
  {
    id: 'seed-2',
    officerName: 'Meera_Forensics',
    rank: 'ACP Special Crime',
    mode: 'hardcore',
    grade: 'S',
    credibility: 100,
    resourcesSaved: 4,
    elapsedSeconds: 4120,
    firstTry: true,
    squadCode: 'BLR-7742',
    completedAt: '2026-12-07',
  },
  {
    id: 'seed-3',
    officerName: 'Pune_NightWatch',
    rank: 'Senior PI',
    mode: 'hardcore',
    grade: 'S',
    credibility: 95,
    resourcesSaved: 4,
    elapsedSeconds: 3290,
    firstTry: true,
    squadCode: 'PUN-2104',
    completedAt: '2026-12-07',
  },
  {
    id: 'seed-4',
    officerName: 'Vikram_221B',
    rank: 'Senior PI',
    mode: 'hardcore',
    grade: 'A',
    credibility: 85,
    resourcesSaved: 3,
    elapsedSeconds: 4680,
    firstTry: false,
    squadCode: 'LDN-3308',
    completedAt: '2026-12-05',
  },
  {
    id: 'seed-5',
    officerName: 'Ananya_SCB',
    rank: 'Inspector',
    mode: 'inspector',
    grade: 'A',
    credibility: 90,
    resourcesSaved: 2,
    elapsedSeconds: 2910,
    firstTry: true,
    completedAt: '2026-12-08',
  },
];

export function computeOfficerRank(solvedCount: number, bestCredibility: number): string {
  if (solvedCount >= 3 && bestCredibility >= 95) return 'DCP Special Crime';
  if (solvedCount >= 2) return 'ACP Special Crime';
  if (solvedCount >= 1 && bestCredibility >= 90) return 'Senior PI';
  if (solvedCount >= 1) return 'Inspector';
  return 'Sub-Inspector (Prob.)';
}

export function computeSquadMicroSeed(squadCode: string): {
  pinDayShift: number;
  fastagSecondOffset: number;
  notchFrequencyHz: number;
} {
  const input = `CID-MH-2026-0418::${squadCode || 'SOLO'}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return {
    pinDayShift: hash % 9,
    fastagSecondOffset: (hash >> 8) % 55,
    notchFrequencyHz: 170 + ((hash >> 16) % 25),
  };
}

export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
