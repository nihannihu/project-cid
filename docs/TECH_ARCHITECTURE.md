# TECHNICAL ARCHITECTURE & SCALABILITY BLUEPRINT — PROJECT CID

**Version:** 1.0 (Step 0 Architectural Lock)  
**Design Mandate:** Billion-dollar cinematic noir atmosphere · Zero flat-UI shortcuts · 60 FPS on PC, Laptop & Mobile · \$0 Engine Royalties · Built to scale to millions on "Case Friday"

---

## 1. Core Stack Summary (Zero-Compromise, All-Platform, \$0 Royalty)

| Layer | Technology | Why This Is The Best Choice |
| :--- | :--- | :--- |
| **3D Noir World & Shaders** | **Three.js (WebGL2 / WebGPU-ready) + React Three Fiber + Custom GLSL Shaders** | Full PBR lighting, baked ambient shadows, volumetric tungsten desk lamp, real-time rain refraction on glass, paper normal-map light-tilting, optical lens refraction, UV blacklight sweep — **\$0 royalty forever**. |
| **Tactile Forensics & Simulated OS** | **React 19 + TypeScript (Strict) + Tailwind CSS + HTML5 Canvas 2D / WebGL Filters** | Pixel-razor sharpness at 4K/Retina for FIRs, Post-Mortems, Photo Darkroom, Seized Smartphone OS, 30-Year Newspaper Intranet, and Corkboard — impossible to match inside legacy game-engine UIs. |
| **Audio Forensics & Spatial Foley** | **Web Audio API (Custom DSP Graph: BiquadFilterNode EQ, AnalyserNode FFT Spectrogram, ConvolverNode Room Reverb)** | Real, live frequency-band audio scrubbing (High-Pass / Low-Pass / Notch EQ) to isolate hidden background signals + procedural spatial rain, thunder, chai steam, clock tick, and paper foley. |
| **State & Local Persistence** | **Zustand + IndexedDB (Dexie)** | Zero-lag local reactivity for 60 FPS prop dragging/string physics + instant offline-resilient case progress & sealed evidence snapshots. |
| **Desktop & Steam Packaging** | **Tauri v2 (Rust Native Shell)** | ~60–80 MB native Windows/Mac/Steam build, local 4K texture caching, native GPU acceleration, Discord Rich Presence. |
| **Mobile Packaging (iOS & Android)** | **Capacitor / Tauri v2 Mobile** | Native Play Store & App Store builds with **DeviceOrientation Gyroscope** (tilt phone under desk lamp!), **Native Haptics** (pinning Polaroids, stamping warrants), and **Push Alerts** for live case drops. |
| **Production Backend (Step 7)** | **Rust (Axum + Tokio)** | Memory-safe, ultra-low-latency authoritative server for Charge Sheet graph validation, scarce Bureau Resource quotas, and deterministic per-squad micro-seeding (anti-AI/anti-spoiler). |
| **Multiplayer War Room (Step 7)** | **CRDTs (Yjs) on Cloudflare Durable Objects** | Isolated edge-hosted rooms per 2–4 player squad: 60 FPS shared cursors/strings live + conflict-free async sticky notes across time zones; scales horizontally to 1M+ concurrent squads on Case Friday. |
| **Data, Leaderboards & Media (Step 7)** | **PostgreSQL + Redis/Valkey + Cloudflare R2 & Stream + LiveKit** | ACID career/warrant truth (Postgres), sub-ms multi-dimensional leaderboards (Redis), zero-egress 4K photos/audio/video (R2 + Stream), walkie-talkie squad voice (LiveKit). |

---

## 2. Visual Look-Dev & Performance Architecture (Billion-Dollar Look, Zero Lag)

A single-room **Detective War Room** lets us concentrate 100% of GPU power into jaw-dropping cinematic realism while running smoothly on mid-range laptops and phones.

### 2.1 The "Cinema PBR + Hybrid Close-Up" Pipeline
1. **3D Living Office Layer (Three.js):**
   - **Geometry Budget:** Strict target of **< 75,000 triangles** for the entire office (weathered teak desk, brass banker/articulated tungsten lamp, rain-streaked steel-frame window, rotary landline phone, steaming glass of cutting chai, Bureau CRT/LCD monitor, steel filing cabinet, wall clock, spinning ceiling fan shadow, wall corkboard).
   - **Lighting Strategy:** Warm key tungsten spotlight (2700K amber `#ffaa44`) + cool monsoon window rim light (6500K teal-blue `#2c5d7c`) + subtle shadow mapping + baked AO textures → dramatic *Se7en / Sacred Games* chiaroscuro contrast.
   - **Custom GLSL Shaders:**
     - `MonsoonRainWindowShader`: Procedural falling rain trails, sliding droplets, glass condensation fog, and refracted distant amber/crimson city bokeh lights.
     - `PaperTiltShader`: PBR paper micro-grain + specular sheen + angle-dependent normal/bump reveal (tilting a document under the tungsten desk lamp reveals faint pencil indentations and embossed watermarks!).
     - `MagnifyingLensShader`: Real circular optical barrel distortion + chromatic edge aberration + crisp 4× high-res magnification.
     - `UVBlacklightShader`: Deep violet `#5b21b6` falloff cone illuminating hidden fluorescent reagent layer (`uUvMaskTexture`).
     - `ChaiSteamShader`: Soft curling volumetric noise wisps rising from the cutting chai glass.
2. **Razor-Sharp Close-Up Layer (Hardware-Accelerated 2.5D / Canvas):**
   - When the detective inspects a document, unlocks the Seized Smartphone, opens the Bureau Computer, works the Darkroom, or isolates audio on the Spectrogram, the 3D camera glides smoothly into position and hands focus to an ultra-crisp, native-DPI interactive workstation.
   - Zero blurry 3D-rendered tiny text; 100% authentic paper grain, ink bleed, rubber stamps, and responsive touch/mouse manipulation.

### 2.2 Automatic Hardware Quality Tiers (PC & Mobile)
Detected automatically on boot (and overridable inside the diegetic *Bureau Standing Orders Handbook*):

| Quality Tier | Target Devices | Resolution Scale | Visual Features | Target FPS |
| :--- | :--- | :--- | :--- | :--- |
| **Cinema Ultra** | Gaming PC, M-series Mac, High-End Desktop | 1.0–1.5× DPR | Dynamic soft shadows, volumetric lamp cone & dust motes, bloom, subtle film grain, full rain refraction, 4K textures | **60 FPS** |
| **Balanced Noir** | Standard Laptops, iPads, Flagship Phones | 1.0× DPR | Baked AO + key lamp shadow, rain shader, lightweight dust motes, 2K KTX2/WebP textures | **60 FPS** |
| **Mobile Efficiency** | Mid-range Android/iOS, Older Laptops | 0.85–1.0× DPR | Baked lighting, streamlined rain glass, crisp 2.5D focus stations, low-RAM compressed textures | **60 FPS (Cool Thermal)** |

### 2.3 Adaptive PC vs. Mobile UX Architecture
* **Desktop / Tablet Landscape (`≥ 900px`):** Full 3D War Room canvas with smooth orbital parallax + camera station presets (`[1] Desk`, `[2] Corkboard`, `[3] Bureau Terminal`, `[4] Seized Phone`, `[5] Forensic Lab`, `[6] Charge Sheet`).
* **Mobile Portrait / Compact (`< 900px`):** Adaptive Station Dock — clean swipe/tap camera transitions between Desk Prop View, Pinch-to-Zoom Corkboard, 1:1 Full-Screen Seized Smartphone (feels like holding the victim's real phone!), Touch Forensic Lab, and Gyroscope-driven lamp tilting.

---

## 3. Case Data & Authoring Architecture (Engine-Driven, Not Hardcoded)

Even while building **one deep, long flagship case**, the codebase is structured as a **true data-driven investigative engine** so Case 02, Case 03, and weekly "Case Friday" drops plug right in cleanly:

```text
Atlas21/
├── docs/                          # Living GDD, Tech Architecture, Flagship Case Bible, Roadmap
├── apps/
│   ├── client/                    # Core Game Engine (Vite + React + Three.js + TS + Web Audio)
│   │   ├── src/
│   │   │   ├── engine/
│   │   │   │   ├── scene/         # 3D Noir Office, Lighting, Camera Rig, Rain Window, Chai, Fan
│   │   │   │   ├── shaders/       # GLSL: RainWindow, PaperTilt, Magnifier, UVLight, Darkroom, Steam
│   │   │   │   ├── audio/         # Procedural Monsoon Ambience, Foley Engine, Real DSP Spectrogram Lab
│   │   │   │   └── physics/       # Paper Drag/Flip/Tilt, Torn Fragment Snap, Corkboard Catenary Strings
│   │   │   ├── stations/
│   │   │   │   ├── desk/          # Physical Dossier Viewer, Lamp Tilt, Graphite Rub, Thermal Printer
│   │   │   │   ├── forensics/     # Magnifier, UV Scanner, Fingerprint Comparator, Photo Darkroom, Audio Lab
│   │   │   │   ├── corkboard/     # Infinite Zoom Board, Polaroids, Red/Blue/Yellow Strings, Wax Marker
│   │   │   │   ├── phone/         # Seized Smartphone OS (Lockscreen, Chats, Photos+EXIF, UPI, Deleted, Cell Map)
│   │   │   │   ├── terminal/      # Bureau Computer OS (30-Yr Archive, Social, Vahan, MCA, Land, CCTV)
│   │   │   │   └── prosecution/   # Structured Legal Charge Sheet Graph, Resource Ledger, Mock Trial Courtroom
│   │   │   ├── cases/
│   │   │   │   └── monsoon-express/  # Complete Flagship Case Data, Truth Graph, Authentic Media & Assets
│   │   │   └── store/             # Zustand State + IndexedDB Save/Restore + Event Timeline Engine
│   └── server/                    # (Step 7) Rust Axum Verification API + CRDT War Room Sync
└── packages/
    └── case-schema/               # Shared TypeScript/Zod Truth Graph & Exhibit Types (Client + Validator)
```

---

## 4. Security, Anti-Cheat & Anti-AI Architecture

1. **Server-Authoritative Truth Graph (Step 7):** The client never receives the solution graph or locked Day 2–Day 6 / Subpoena exhibits until the player earns or unlocks them. (In local single-player vertical slice mode, exhibits unlock cleanly through authentic forensic/subpoena state transitions.)
2. **Cross-Sense Multi-Modal Lock:** Solutions require extracting non-text clues from **shaders (UV/lamp tilt/darkroom exposure)**, **optical magnification (reflections)**, **DSP audio filtering (spectrogram)**, and **spatial timeline correlation**—making copy-paste LLM solving impossible.
3. **Structured Legal Charge Sheet Verification:** Every claim (`WHO`, `HOW`, `WHEN`, `WHY`, `ACCOMPLICE`) requires explicit `ExhibitID` citations validated against the DAG Truth Graph, scoring accuracy, resource efficiency, and courtroom defense survival.
4. **Deterministic Per-Squad Micro-Seeding (Scale Feature):** A deterministic seed derived from `(caseId, squadId)` mutates phone PINs, FASTag timestamps, invoice serials, and audio notch frequencies while preserving identical deduction logic—eliminating spoiler copy-pasting on global leaderboards.
