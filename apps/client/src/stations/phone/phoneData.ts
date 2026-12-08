import { type DiscoveredClue } from '../../store/officeStore';

export const PHONE_PASSCODE = '181104';

export const PHONE_CLUES: Record<string, DiscoveredClue> = {
  cab: {
    id: 'clue-e14-cab',
    exhibitId: 'E-14',
    title: '17:40 Emergency Train Switch',
    detail:
      'Panvel Expressway flood forced Dr. Deshmukh to cancel his chauffeur at 17:34 and book 11301-S Coach H1 Coupé F at 17:46.',
  },
  deleted: {
    id: 'clue-e15-deleted',
    exhibitId: 'E-15',
    title: 'Recently Deleted CardioVex Ledger',
    detail:
      'Recovered 2004 Bhiwandi clinical trial sheets & Siddharth Gokhale framing memo (EXIF GPS 19.0176° N, 72.8562° E).',
  },
  alarm: {
    id: 'clue-e15-alarm',
    exhibitId: 'E-15',
    title: '21:15 Beta-Blocker Swallowed @ 21:18',
    detail:
      'Daily cardiac pill reminder dismissed at 21:18:14—proving Deshmukh drank from his laced water carafe 4 minutes after Kavita visited.',
  },
  towers: {
    id: 'clue-e16-towers',
    exhibitId: 'E-16',
    title: 'Tunnel #9 Blackout & Pranav Drop (21:19)',
    detail:
      'Cellular logs confirm total blackout from 21:19 (Tunnel #9) through 22:02 Monkey Hill halt until Khandala summit at 22:18.',
  },
};

export interface ChatThread {
  id: string;
  contact: string;
  role: string;
  unread: boolean;
  lastTime: string;
  messages: { sender: 'them' | 'me'; text: string; time: string }[];
}

export const ENCRYPTED_CHATS: ChatThread[] = [
  {
    id: 'chat-justice',
    contact: 'Justice R. K. Patwardhan (Retd.)',
    role: 'Pune Arbitration Chambers',
    unread: true,
    lastTime: '20:41',
    messages: [
      {
        sender: 'me',
        text: 'Flooding near Panvel ramp. Switched to 11301-S Monsoon Express, Coach H1 Coupé F. Reaching Pune Jn 23:25.',
        time: '17:52',
      },
      {
        sender: 'me',
        text: 'Carrying original 2004 Bhiwandi compliance binder + encrypted USB. Immunity letter must keep my name clean—blame stays with Chairman Raichand and the late pharmacist.',
        time: '18:10',
      },
      {
        sender: 'them',
        text: 'Confirmed, Vikram. Chambers open at 23:45 Koregaon Park. Call once you clear Lonavala.',
        time: '20:41',
      },
    ],
  },
  {
    id: 'chat-rohan',
    contact: 'Rohan Sawant (VP Commercial)',
    role: 'VayuGen Pharma',
    unread: false,
    lastTime: '18:38',
    messages: [
      {
        sender: 'them',
        text: 'You cannot take the CDSCO file to Pune tonight. Raichand will burn the entire board if you cut a deal.',
        time: '18:32',
      },
      {
        sender: 'me',
        text: 'Save it for CSMT, Rohan. Your signature is on the 2024 export clearance too.',
        time: '18:35',
      },
      {
        sender: 'them',
        text: 'Wait at Platform 14 concourse. We finish this before the train pulls out.',
        time: '18:38',
      },
    ],
  },
  {
    id: 'chat-monsoon',
    contact: 'Monsoon_04 [Anonymous Signal]',
    role: 'Unverified Number · +91 98204 ••••1',
    unread: true,
    lastTime: '19:04',
    messages: [
      {
        sender: 'them',
        text: '18 November 2004 never burned completely, Dr. Deshmukh.',
        time: '19:01',
      },
      {
        sender: 'them',
        text: 'Someone else from Bhiwandi Annex 2 is sitting right next to Coupé F tonight.',
        time: '19:04',
      },
    ],
  },
  {
    id: 'chat-family',
    contact: 'Anjali Deshmukh',
    role: 'Home · Worli',
    unread: false,
    lastTime: '19:22',
    messages: [
      {
        sender: 'them',
        text: 'Did you pack your Metoprolol? Take the 9:15 PM dose with plain water, not railway tea.',
        time: '19:18',
      },
      {
        sender: 'me',
        text: 'In First AC Coupé F. Alarm set for 21:15. Will call from Pune tonight.',
        time: '19:22',
      },
    ],
  },
];

export interface CallEntry {
  id: string;
  name: string;
  type: 'missed' | 'incoming' | 'outgoing' | 'dropped';
  time: string;
  duration: string;
  note: string;
}

export const CALL_LOGS: CallEntry[] = [
  {
    id: 'call-1',
    name: 'Justice R. K. Patwardhan',
    type: 'missed',
    time: '22:22',
    duration: '00:00',
    note: 'Tower Khandala (KAD) · Unanswered (Deceased)',
  },
  {
    id: 'call-2',
    name: 'Justice R. K. Patwardhan',
    type: 'missed',
    time: '22:14',
    duration: '00:00',
    note: 'Queued in Tunnel #9 blackout; delivered at 22:18',
  },
  {
    id: 'call-3',
    name: 'Pranav Joshi (Cabin B / Seat 7)',
    type: 'dropped',
    time: '21:17',
    duration: '01:58',
    note: 'Zoom/Audio bridge dropped at exact 21:19:04 Tunnel #9 entry',
  },
  {
    id: 'call-4',
    name: 'Shinde (Mercedes Chauffeur)',
    type: 'outgoing',
    time: '17:34',
    duration: '01:12',
    note: 'Ordered return to Worli due to Panvel Expressway waterlogging',
  },
  {
    id: 'call-5',
    name: 'H. Raichand Private Office',
    type: 'missed',
    time: '17:12',
    duration: '00:00',
    note: 'Declined by user',
  },
];

export interface PhonePhoto {
  id: string;
  filename: string;
  title: string;
  caption: string;
  deleted: boolean;
  daysLeft?: number;
  imageSrc: string;
  cropClass?: string;
  exif: {
    camera: string;
    timestamp: string;
    gps: string;
    resolution: string;
    sha256: string;
  };
}

export const GALLERY_PHOTOS: PhonePhoto[] = [
  {
    id: 'img-ticket',
    filename: 'IMG_0409_CSMT_PF14.jpg',
    title: 'CSMT Concourse · PF-14',
    caption: 'Mumbai CSMT Departure Board before 11301-S boarding',
    deleted: false,
    imageSrc: '/evidence/phone_csmt_board.webp',
    exif: {
      camera: 'OnePhone Pro 15 · 24mm f/1.8 · ISO 800',
      timestamp: '14 Jul 2026 · 18:49:11 IST',
      gps: '18.9398° N, 72.8355° E (CSMT Mumbai)',
      resolution: '4032 × 3024 · 3.4 MB',
      sha256: '4a91c8e2...77f0',
    },
  },
  {
    id: 'img-ledger',
    filename: 'IMG_0412_VG04_LEDGER.jpg',
    title: '2004 Compliance Binder (Page 1)',
    caption: 'Batch VG-04-BWD CardioVex anomaly table · Deleted 19:09 IST',
    deleted: true,
    daysLeft: 29,
    imageSrc: '/evidence/phone_ledger_scan.webp',
    exif: {
      camera: 'OnePhone Pro 15 · 26mm f/1.8 · ISO 400',
      timestamp: '14 Jul 2026 · 16:42:08 IST',
      gps: '19.0176° N, 72.8162° E (Worli Sea Face)',
      resolution: '4032 × 3024 · 4.1 MB',
      sha256: 'e81f90c3...b219',
    },
  },
  {
    id: 'img-memo',
    filename: 'IMG_0413_CONFIDENTIAL_NOTES.jpg',
    title: 'Protocol Deviation & Withdrawal Margin',
    caption: 'Close-up margin notes crossing out subject AB109 · Deleted 19:09 IST',
    deleted: true,
    daysLeft: 29,
    imageSrc: '/evidence/phone_ledger_scan.webp',
    cropClass: 'object-[76%_38%] scale-[1.85]',
    exif: {
      camera: 'OnePhone Pro 15 · 26mm f/1.8 · ISO 400',
      timestamp: '14 Jul 2026 · 16:43:39 IST',
      gps: '19.0176° N, 72.8162° E (Worli Sea Face)',
      resolution: '4032 × 3024 · 3.8 MB',
      sha256: '9d024ab7...118e',
    },
  },
];

export interface CabUpiEntry {
  id: string;
  vendor: string;
  time: string;
  amount: string;
  status: string;
  detail: string;
}

export const CAB_UPI_ENTRIES: CabUpiEntry[] = [
  {
    id: 'upi-1',
    vendor: 'Ola Prime Sedan · Worli → CSMT PF-14',
    time: '17:40',
    amount: '₹640.00',
    status: 'PAID · UPI',
    detail: 'Pickup Worli Sea Face (17:40) → Drop Mumbai CSMT Main Porch (18:36). Triggered after Panvel flood alert.',
  },
  {
    id: 'upi-2',
    vendor: 'IRCTC Current Booking · 11301-S H1 Coupé F',
    time: '17:46',
    amount: '₹4,295.00',
    status: 'CONFIRMED · PNR 841-2903418',
    detail: 'Last-minute 1AC Current Chart Allocation · Berths 19 & 20 blocked solo.',
  },
  {
    id: 'upi-3',
    vendor: 'Highway Flood Advisory Alert (NH-48)',
    time: '17:32',
    amount: 'SYSTEM',
    status: 'RED ALERT',
    detail: 'IMD / MMRDA Flash Warning: 142mm rainfall at Khalapur-Panvel underpass; vehicular diversion active.',
  },
];

export interface TowerPing {
  id: string;
  code: string;
  station: string;
  time: string;
  signal: '4G-5G' | 'EDGE' | 'DEAD ZONE';
  note: string;
  x: number;
  y: number;
}

export const CELL_TOWER_PINGS: TowerPing[] = [
  {
    id: 'tw-csmt',
    code: 'CSMT-14',
    station: 'Mumbai CSMT',
    time: '19:15',
    signal: '4G-5G',
    note: 'Train departs on schedule.',
    x: 42,
    y: 44,
  },
  {
    id: 'tw-kyn',
    code: 'KYN-02',
    station: 'Kalyan Jn',
    time: '20:08',
    signal: '4G-5G',
    note: 'Signal normal (-74 dBm).',
    x: 112,
    y: 52,
  },
  {
    id: 'tw-kjt',
    code: 'KJT-07',
    station: 'Karjat Jn',
    time: '20:56',
    signal: '4G-5G',
    note: '10-min halt; banker WAG-9 locos attached.',
    x: 178,
    y: 78,
  },
  {
    id: 'tw-tun',
    code: 'TUN-09',
    station: 'Tunnel #9 Entry',
    time: '21:19',
    signal: 'DEAD ZONE',
    note: 'Pranav Joshi call drops at 21:19:04.',
    x: 236,
    y: 120,
  },
  {
    id: 'tw-mhlc',
    code: 'MHLC',
    station: 'Monkey Hill Halt',
    time: '21:34–22:02',
    signal: 'DEAD ZONE',
    note: '28-min boulder halt. Zero cellular handshake; offline VoiceMemo #44 recorded 21:41!',
    x: 274,
    y: 162,
  },
  {
    id: 'tw-kad',
    code: 'KAD-03',
    station: 'Khandala Summit',
    time: '22:18',
    signal: 'EDGE',
    note: 'Cellular handshake restores; missed call alerts push.',
    x: 320,
    y: 196,
  },
  {
    id: 'tw-lnl',
    code: 'LNL-01',
    station: 'Lonavala',
    time: '22:26',
    signal: '4G-5G',
    note: 'Door opened via T-key; GRP seals Coupé F.',
    x: 368,
    y: 214,
  },
];
