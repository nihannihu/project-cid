import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  Car,
  CloudRain,
  Delete,
  Info,
  MessageSquare,
  PhoneCall,
  Radio,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useOfficeStore } from '../../store/officeStore';
import { monsoonAudio } from '../../engine/audio/monsoonAudio';
import { EvidenceImage } from '../../ui/EvidenceImage';
import { resolveAssetUrl } from '../../utils/evidenceAssets';
import {
  CAB_UPI_ENTRIES,
  CALL_LOGS,
  CELL_TOWER_PINGS,
  ENCRYPTED_CHATS,
  GALLERY_PHOTOS,
  PHONE_CLUES,
  PHONE_PASSCODE,
  type PhonePhoto,
} from './phoneData';

type PhoneApp = 'home' | 'chats' | 'calls' | 'photos' | 'upi' | 'alarms' | 'towers';

export function SeizedPhoneOS() {
  const phoneOpen = useOfficeStore((s) => s.phoneOpen);
  const setPhoneOpen = useOfficeStore((s) => s.setPhoneOpen);
  const phoneUnlocked = useOfficeStore((s) => s.phoneUnlocked);
  const setPhoneUnlocked = useOfficeStore((s) => s.setPhoneUnlocked);
  const discoveredClues = useOfficeStore((s) => s.discoveredClues);
  const recordClue = useOfficeStore((s) => s.recordClue);
  const openForensicTool = useOfficeStore((s) => s.openForensicTool);
  const difficultyMode = useOfficeStore((s) => s.difficultyMode);
  const incrementHintsUsed = useOfficeStore((s) => s.incrementHintsUsed);

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [showBagTag, setShowBagTag] = useState(false);
  const [hardcoreOverrideUnlocked, setHardcoreOverrideUnlocked] = useState(false);
  const [activeApp, setActiveApp] = useState<PhoneApp>('home');
  const [selectedChatId, setSelectedChatId] = useState<string>(ENCRYPTED_CHATS[0].id);
  const [photoTab, setPhotoTab] = useState<'all' | 'deleted'>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<PhonePhoto | null>(null);
  const [showExif, setShowExif] = useState(true);
  const [selectedTowerId, setSelectedTowerId] = useState<string>('tw-mhlc');

  const logClue = (key: keyof typeof PHONE_CLUES) => {
    const clue = PHONE_CLUES[key];
    if (!useOfficeStore.getState().discoveredClues[clue.id]) {
      monsoonAudio.playClueDiscovered();
    }
    recordClue(clue);
  };

  const handleDigit = (digit: string) => {
    if (pinInput.length >= 6) return;
    monsoonAudio.playPinClick();
    const next = pinInput + digit;
    setPinInput(next);
    setPinError(false);

    if (next.length === 6) {
      if (next === PHONE_PASSCODE) {
        monsoonAudio.playClueDiscovered();
        setPhoneUnlocked(true);
        setPinInput('');
      } else {
        setPinError(true);
        setTimeout(() => {
          setPinInput('');
          setPinError(false);
        }, 600);
      }
    }
  };

  const handleBackspace = () => {
    monsoonAudio.playPinClick();
    setPinInput((p) => p.slice(0, -1));
    setPinError(false);
  };

  useEffect(() => {
    if (!phoneOpen || phoneUnlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phoneOpen, phoneUnlocked, pinInput]);

  if (!phoneOpen) return null;

  const openApp = (app: PhoneApp) => {
    monsoonAudio.playPinClick();
    setActiveApp(app);
    if (app === 'upi') logClue('cab');
    if (app === 'alarms') logClue('alarm');
    if (app === 'towers') logClue('towers');
  };

  const openPhoto = (photo: PhonePhoto) => {
    monsoonAudio.playPinClick();
    setSelectedPhoto(photo);
    setShowExif(true);
    if (photo.deleted) {
      logClue('deleted');
    }
  };

  const currentChat = ENCRYPTED_CHATS.find((c) => c.id === selectedChatId) || ENCRYPTED_CHATS[0];
  const visiblePhotos = GALLERY_PHOTOS.filter((p) => (photoTab === 'deleted' ? p.deleted : !p.deleted));
  const selectedTower = CELL_TOWER_PINGS.find((t) => t.id === selectedTowerId) || CELL_TOWER_PINGS[4];
  const foundPhoneClues = Object.values(PHONE_CLUES).filter((c) => Boolean(discoveredClues[c.id])).length;

  return (
    <div className="fixed inset-0 h-[100dvh] z-40 flex flex-col items-center justify-center bg-black/88 backdrop-blur-md p-2 sm:p-3 safe-inset">
      {/* External Desk Actions (Strictly OUTSIDE the phone hardware, non-overlapping on small screens) */}
      <button
        onClick={() => {
          monsoonAudio.playPaperPickup();
          setPhoneOpen(false);
        }}
        aria-label="Step back to desk"
        className="fixed top-2.5 left-2.5 sm:top-5 sm:left-6 z-50 flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-full bg-[#1a1510]/90 hover:bg-[#271f16] border border-[#c8a15a]/60 text-[#f2eadc] font-mono-noir text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase transition cursor-pointer whitespace-nowrap"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-[#c8a15a]" />
        <span className="sm:hidden">Back</span>
        <span className="hidden sm:inline">Step Back</span>
      </button>

      <div className="fixed top-3 right-3 sm:top-5 sm:right-6 z-50 hidden md:flex items-center gap-2.5 font-mono-noir text-[10px] tracking-[0.16em] uppercase text-stone-400">
        <span>Evidence Bag: V. Deshmukh</span>
        <span>·</span>
        <span className="text-amber-300">{foundPhoneClues}/4 Logged</span>
      </div>

      {/* Physical Dark Titanium Handheld Smartphone Chassis */}
      <div className="relative w-[min(410px,94vw)] h-[94dvh] max-h-[760px] rounded-[26px] sm:rounded-[42px] bg-[#0a0c10] border-[4px] sm:border-[6px] border-[#262a32] shadow-[0_32px_95px_rgba(0,0,0,0.96),inset_0_0_0_1px_rgba(255,255,255,0.08)] flex flex-col overflow-hidden">
        {/* Realistic Dark Top Status Bar */}
        <div className="shrink-0 px-5 sm:px-6 pt-2 sm:pt-3 pb-1.5 sm:pb-2 bg-black/50 backdrop-blur-sm flex items-center justify-between text-[11px] font-sans font-medium text-stone-100 z-20">
          <span>21:42</span>
          <div className="w-20 h-4 rounded-full bg-black border border-stone-800/90" />
          <span className="text-[10px] text-stone-300">No Service · 41%</span>
        </div>

        {/* PHONE SCREEN CONTENT — 100% Pure Authentic Personal Phone OS */}
        {!phoneUnlocked ? (
          /* ======================== LOCKSCREEN ======================== */
          <div className="relative flex-1 flex flex-col justify-between px-4 sm:px-6 py-3 sm:py-5 overflow-y-auto no-scrollbar">
            {/* Moody Blurred Rainy Night Wallpaper */}
            <img
              src={resolveAssetUrl('/evidence/thumb/phone_csmt_board.webp')}
              alt=""
              className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-md scale-110 brightness-[0.26] saturate-[0.7]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/45 to-black/75" />

            <div className="relative z-10 text-center mt-0.5">
              <div className="text-3xl sm:text-5xl font-light tracking-tight text-white">21:42</div>
              <div className="text-[11px] sm:text-xs text-stone-300 mt-0.5">Tuesday, 14 July</div>
            </div>

            {/* Real Personal Lockscreen Notifications */}
            <div className="relative z-10 space-y-1.5 sm:space-y-2 my-2 sm:my-3">
              <div className="rounded-2xl bg-black/45 backdrop-blur-xl border border-white/15 px-3 sm:px-3.5 py-2">
                <div className="flex items-center justify-between text-[10px] text-stone-300 font-medium">
                  <span>Signal</span>
                  <span>20:41</span>
                </div>
                <div className="text-xs font-semibold text-white mt-0.5">Justice R. K. Patwardhan</div>
                <p className="text-[11px] sm:text-xs text-stone-300 leading-snug">
                  Confirmed, Vikram. Chambers open at 23:45...
                </p>
              </div>
              <div className="rounded-2xl bg-black/45 backdrop-blur-xl border border-white/15 px-3 sm:px-3.5 py-2">
                <div className="flex items-center justify-between text-[10px] text-stone-300 font-medium">
                  <span>Clock</span>
                  <span>21:15</span>
                </div>
                <div className="text-xs font-semibold text-white mt-0.5">Metoprolol 50mg</div>
                <p className="text-[11px] sm:text-xs text-stone-300 leading-snug">Dismissed · 21:18</p>
              </div>
            </div>

            {/* Passcode Dots & Glass Keypad */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="text-[11px] font-medium tracking-wide text-stone-200 mb-1.5">
                {pinError ? (
                  <span className="text-red-400">Try Again</span>
                ) : (
                  'Enter Passcode'
                )}
              </div>

              <div className={`flex gap-3 mb-3 ${pinError ? 'animate-pulse' : ''}`}>
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border transition ${
                      idx < pinInput.length
                        ? pinError
                          ? 'bg-red-400 border-red-400'
                          : 'bg-white border-white'
                        : 'border-white/55 bg-transparent'
                    }`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 w-[212px] sm:w-[232px]">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    onClick={() => handleDigit(d)}
                    className="h-10 sm:h-12 rounded-full bg-white/14 hover:bg-white/24 active:scale-95 text-white text-lg sm:text-xl font-light backdrop-blur-md transition cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
                <button
                  onClick={() => setShowBagTag((h) => !h)}
                  className="h-10 sm:h-12 rounded-full text-[10px] font-medium text-stone-300 hover:bg-white/10 transition cursor-pointer"
                >
                  Emergency
                </button>
                <button
                  onClick={() => handleDigit('0')}
                  className="h-10 sm:h-12 rounded-full bg-white/14 hover:bg-white/24 active:scale-95 text-white text-lg sm:text-xl font-light backdrop-blur-md transition cursor-pointer"
                >
                  0
                </button>
                <button
                  onClick={handleBackspace}
                  title="Backspace"
                  className="h-10 sm:h-12 rounded-full flex items-center justify-center text-stone-200 hover:bg-white/10 transition cursor-pointer"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ) : activeApp === 'home' ? (
          /* ======================== AUTHENTIC PERSONAL HOME SCREEN ======================== */
          <div className="relative flex-1 flex flex-col justify-between p-4 sm:p-5 overflow-y-auto no-scrollbar">
            <img
              src={resolveAssetUrl('/evidence/thumb/phone_csmt_board.webp')}
              alt=""
              className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-lg scale-110 brightness-[0.22] saturate-[0.65]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 to-black/65" />

            <div className="relative z-10 space-y-5 mt-1">
              {/* Native Monsoon Weather + Travel Calendar Widget */}
              <div className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-3.5 text-white flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-stone-300">Karjat → Pune</div>
                  <div className="text-lg font-medium flex items-center gap-1.5 mt-0.5">
                    <CloudRain className="w-4 h-4 text-sky-300" />
                    <span>24°C Heavy Rain</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-amber-300 font-medium">23:45 Tonight</div>
                  <div className="text-xs text-stone-200 mt-0.5">Patwardhan Mtg</div>
                </div>
              </div>

              {/* Clean Native App Grid */}
              <div className="grid grid-cols-3 gap-x-4 gap-y-5 pt-2">
                {[
                  {
                    id: 'chats' as const,
                    label: 'Signal',
                    badge: '2',
                    icon: MessageSquare,
                    bg: 'bg-[#2c6bed]',
                  },
                  {
                    id: 'calls' as const,
                    label: 'Phone',
                    badge: '3',
                    icon: PhoneCall,
                    bg: 'bg-[#22a947]',
                  },
                  {
                    id: 'photos' as const,
                    label: 'Photos',
                    icon: Camera,
                    bg: 'bg-gradient-to-br from-[#f59e0b] to-[#ea580c]',
                  },
                  {
                    id: 'upi' as const,
                    label: 'Pay & Rides',
                    icon: Car,
                    bg: 'bg-[#1e293b]',
                  },
                  {
                    id: 'alarms' as const,
                    label: 'Recorder',
                    icon: Bell,
                    bg: 'bg-[#dc2626]',
                  },
                  {
                    id: 'towers' as const,
                    label: 'Carrier Log',
                    icon: Radio,
                    bg: 'bg-[#0f766e]',
                  },
                ].map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      onClick={() => openApp(app.id)}
                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                    >
                      <div
                        className={`relative w-15 h-15 rounded-2xl ${app.bg} flex items-center justify-center shadow-lg group-hover:scale-105 transition border border-white/15`}
                      >
                        <Icon className="w-7 h-7 text-white" />
                        {app.badge && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center shadow">
                            {app.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-stone-100 font-normal">{app.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 text-center text-[10px] text-stone-400">
              Vikramaditya Deshmukh · Personal Device
            </div>
          </div>
        ) : (
          /* ======================== ACTIVE NATIVE APPS ======================== */
          <div className="flex-1 flex flex-col bg-[#111318] overflow-hidden">
            {/* Native App Navigation Header */}
            <div className="shrink-0 flex items-center justify-between px-4 py-3 bg-[#171a21] border-b border-white/10">
              <button
                onClick={() => {
                  monsoonAudio.playPinClick();
                  if (selectedPhoto) {
                    setSelectedPhoto(null);
                  } else {
                    setActiveApp('home');
                  }
                }}
                className="flex items-center gap-1 text-sky-400 hover:text-sky-300 text-xs font-medium cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{selectedPhoto ? 'Photos' : 'Back'}</span>
              </button>
              <span className="text-xs font-semibold text-white">
                {activeApp === 'chats' && 'Signal'}
                {activeApp === 'calls' && 'Recents'}
                {activeApp === 'photos' && (selectedPhoto ? selectedPhoto.title : 'Photos')}
                {activeApp === 'upi' && 'Wallet & Bookings'}
                {activeApp === 'alarms' && 'Clock & Memos'}
                {activeApp === 'towers' && 'SIM Carrier Diagnostics'}
              </span>
              {activeApp === 'photos' && selectedPhoto ? (
                <button
                  onClick={() => setShowExif((v) => !v)}
                  title="Photo Info"
                  className="text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                </button>
              ) : (
                <div className="w-8" />
              )}
            </div>

            {/* App Content */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* 1. SIGNAL CHATS */}
              {activeApp === 'chats' && (
                <>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {ENCRYPTED_CHATS.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedChatId(c.id)}
                        className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] transition cursor-pointer ${
                          c.id === currentChat.id
                            ? 'bg-sky-600 text-white font-medium'
                            : 'bg-white/8 text-stone-300 hover:bg-white/12'
                        }`}
                      >
                        {c.contact.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="text-center pb-1 border-b border-white/10">
                      <div className="text-xs font-semibold text-white">{currentChat.contact}</div>
                      <div className="text-[10px] text-stone-400">{currentChat.role}</div>
                    </div>
                    {currentChat.messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed max-w-[88%] ${
                          m.sender === 'me'
                            ? 'bg-[#2c6bed] text-white ml-auto rounded-br-sm'
                            : 'bg-[#232730] text-stone-100 mr-auto rounded-bl-sm'
                        }`}
                      >
                        <p>{m.text}</p>
                        <div className="text-[9px] text-white/65 text-right mt-1">{m.time}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* 2. PHONE CALL LOGS */}
              {activeApp === 'calls' && (
                <div className="divide-y divide-white/10">
                  {CALL_LOGS.map((c) => (
                    <div key={c.id} className="py-2.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-semibold ${
                            c.type === 'missed' ? 'text-red-400' : 'text-white'
                          }`}
                        >
                          {c.name}
                        </span>
                        <span className="text-[11px] text-stone-400">{c.time}</span>
                      </div>
                      <div className="text-[11px] text-stone-400 mt-0.5">
                        {c.type === 'missed'
                          ? 'Missed Call'
                          : c.type === 'dropped'
                          ? `Dropped (${c.duration})`
                          : `Outgoing (${c.duration})`}
                      </div>
                      <p className="text-[11px] text-stone-300 mt-0.5">{c.note}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* 3. PHOTOS & RECENTLY DELETED + REAL PHOTO INSPECTOR */}
              {activeApp === 'photos' && !selectedPhoto && (
                <>
                  <div className="grid grid-cols-2 gap-1.5 bg-[#1b1f27] p-1 rounded-xl">
                    <button
                      onClick={() => setPhotoTab('all')}
                      className={`py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                        photoTab === 'all' ? 'bg-[#2c3340] text-white shadow' : 'text-stone-400'
                      }`}
                    >
                      Recents (1)
                    </button>
                    <button
                      onClick={() => setPhotoTab('deleted')}
                      className={`py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                        photoTab === 'deleted' ? 'bg-[#2c3340] text-white shadow' : 'text-stone-400'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      <span>Recently Deleted (2)</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {visiblePhotos.map((ph) => (
                      <button
                        key={ph.id}
                        onClick={() => openPhoto(ph)}
                        className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-black border border-white/10 text-left cursor-pointer"
                      >
                        <EvidenceImage
                          wrapperClassName="w-full h-full"
                          src={ph.imageSrc.replace('/evidence/', '/evidence/thumb/')}
                          alt={ph.title}
                          className={`w-full h-full object-cover group-hover:scale-105 transition ${
                            ph.cropClass || ''
                          }`}
                        />
                        {ph.deleted && (
                          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-white font-medium">
                            {ph.daysLeft}d
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeApp === 'photos' && selectedPhoto && (
                <div className="space-y-3">
                  <div className="rounded-xl overflow-hidden bg-black border border-white/10">
                    <EvidenceImage
                      priority
                      wrapperClassName="w-full aspect-[4/3]"
                      src={selectedPhoto.imageSrc}
                      alt={selectedPhoto.title}
                      className={`w-full h-full object-cover ${selectedPhoto.cropClass || ''}`}
                    />
                  </div>
                  <div className="text-xs text-stone-300 px-1">{selectedPhoto.caption}</div>

                  {showExif && (
                    <div className="rounded-xl bg-[#191d26] border border-white/10 p-3 text-[11px] space-y-1.5">
                      <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                        EXIF &amp; File Details
                      </div>
                      <div className="text-stone-200">{selectedPhoto.filename}</div>
                      <div className="text-stone-300">{selectedPhoto.exif.timestamp}</div>
                      <div className="text-stone-300">{selectedPhoto.exif.camera}</div>
                      <div className="text-sky-300">{selectedPhoto.exif.gps}</div>
                      <div className="text-stone-400 font-mono-noir text-[10px]">
                        SHA-256: {selectedPhoto.exif.sha256}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 4. WALLET & RIDES */}
              {activeApp === 'upi' && (
                <div className="space-y-2.5">
                  {CAB_UPI_ENTRIES.map((u) => (
                    <div key={u.id} className="rounded-xl bg-[#191d26] border border-white/10 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{u.vendor}</span>
                        <span className="text-xs font-semibold text-emerald-400 shrink-0">{u.amount}</span>
                      </div>
                      <div className="text-[10px] text-stone-400 mt-0.5">
                        {u.time} · {u.status}
                      </div>
                      <p className="text-xs text-stone-300 mt-1.5 leading-snug">{u.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* 5. CLOCK ALARMS & VOICE RECORDER */}
              {activeApp === 'alarms' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#191d26] border border-white/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-light text-white">21:15</span>
                      <span className="text-[11px] text-stone-400">Dismissed 21:18</span>
                    </div>
                    <div className="text-xs text-stone-200 mt-1">
                      Metoprolol 50mg (Evening Cardiac Dose)
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#191d26] border border-white/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">VoiceMemo_44.wav</span>
                      <span className="text-[11px] text-stone-400">21:41 · 00:48</span>
                    </div>
                    {/* Subtle thin audio waveform */}
                    <div className="flex items-center gap-0.5 h-8 px-1">
                      {Array.from({ length: 38 }).map((_, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-rose-400/75 rounded-full"
                          style={{ height: `${20 + ((i * 37) % 72)}%` }}
                        />
                      ))}
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Low ambient SNR · Heavy rain interference
                    </div>
                  </div>
                </div>
              )}

              {/* 6. CARRIER TOWER DIAGNOSTICS (E-16) */}
              {activeApp === 'towers' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#171b24] border border-white/10 p-2.5">
                    <svg viewBox="0 0 410 240" className="w-full h-40">
                      <path
                        d="M 42 44 L 112 52 L 178 78 L 236 120 L 274 162 L 320 196 L 368 214"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                      />
                      <path d="M 236 120 L 274 162" fill="none" stroke="#ef4444" strokeWidth="3.5" />
                      {CELL_TOWER_PINGS.map((tw) => {
                        const isDead = tw.signal === 'DEAD ZONE';
                        const isSelected = tw.id === selectedTower.id;
                        return (
                          <g key={tw.id} onClick={() => setSelectedTowerId(tw.id)} className="cursor-pointer">
                            <circle
                              cx={tw.x}
                              cy={tw.y}
                              r={isSelected ? 9 : 6}
                              fill={isDead ? '#ef4444' : '#38bdf8'}
                              stroke={isSelected ? '#ffffff' : '#0f172a'}
                              strokeWidth="2"
                            />
                            <text
                              x={tw.x}
                              y={tw.y - 11}
                              textAnchor="middle"
                              fill="#cbd5e1"
                              fontSize="8.5"
                              fontFamily="monospace"
                            >
                              {tw.code}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="rounded-xl bg-[#191d26] border border-white/10 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">
                        {selectedTower.station} ({selectedTower.code})
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                          selectedTower.signal === 'DEAD ZONE'
                            ? 'bg-red-950 text-red-300'
                            : 'bg-sky-950 text-sky-300'
                        }`}
                      >
                        {selectedTower.signal}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5">{selectedTower.time} IST</div>
                    <p className="text-xs text-stone-200 mt-1 leading-snug">{selectedTower.note}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Native Home Gesture Pill */}
        <div className="shrink-0 py-2.5 bg-[#0a0c10] flex justify-center border-t border-white/5">
          <button
            onClick={() => {
              if (phoneUnlocked) {
                monsoonAudio.playPinClick();
                setSelectedPhoto(null);
                setActiveApp('home');
              }
            }}
            title="Home"
            className="w-28 h-1 rounded-full bg-stone-500/75 hover:bg-stone-300 transition cursor-pointer"
          />
        </div>
      </div>

      {/* External Forensic Desk Actions Below Chassis (Never inside device UI) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3">
        {!phoneUnlocked && showBagTag && (
          difficultyMode === 'inspector' || hardcoreOverrideUnlocked ? (
            <div className="px-4 py-1.5 rounded-full bg-amber-950/85 border border-amber-400/45 font-mono-noir text-[11px] text-amber-100">
              Evidence Tag: 6-digit DDMMYY linked to 2004 Bhiwandi incident (181104)
            </div>
          ) : (
            <button
              onClick={() => {
                incrementHintsUsed();
                setHardcoreOverrideUnlocked(true);
              }}
              className="px-4 py-1.5 rounded-full bg-amber-950/85 hover:bg-amber-900 border border-amber-400/55 font-mono-noir text-[11px] text-amber-100 cursor-pointer transition"
            >
              Request Forensic Passcode Override (-5% Credibility)
            </button>
          )
        )}
        {phoneUnlocked && activeApp === 'alarms' && (
          <button
            onClick={() => {
              monsoonAudio.playPaperPickup();
              openForensicTool('audio');
            }}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-100 font-mono-noir text-[11px] uppercase tracking-wider cursor-pointer transition"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Analyze VoiceMemo_44.wav in Audio Forensics Lab</span>
          </button>
        )}
      </div>
    </div>
  );
}
