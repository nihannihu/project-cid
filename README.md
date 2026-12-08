# PROJECT CID — Case 01: Carriage No. 4 (The Monsoon Express)

**Play Live:** https://cid.nihu.in

[![CI Quality Gate](https://github.com/nihannihu/project-cid/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nihannihu/project-cid/actions/workflows/ci.yml)
[![CD Cloudflare Edge Deploy](https://github.com/nihannihu/project-cid/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/nihannihu/project-cid/actions/workflows/deploy.yml)

An interactive **3D Noir Detective Investigation & Live Co-Op Mystery Game** built with **React 19**, **Three.js / React Three Fiber**, **Node 22 WebSockets**, and a **3-Worker Cloudflare Edge Architecture** (Workers Static Assets, Service Bindings, SQLite Durable Objects, and Cloudflare D1).

---

## Gameplay Highlights

- **3D Rain-Swept Detective Desk:** Interactive Three.js / React Three Fiber workspace with Case File inspection, Case Journal, 3D Evidence Corkboard, Bureau Terminal, Encrypted Phone, and Monsoon Rain Window.
- **Forensics Lab & Digital Forensics:** Examine 9 high-resolution photorealistic evidence photographs (`apps/client/public/evidence/` delivered via a tiered WebP + 24px LQIP blur-up + idle RAM preloader pipeline), run 365 nm UV luminance scans, inspect railway T-Key lock micro-tooling, analyze WAG-9 horn spectrogram timestamps, and cross-reference clinical trial ledgers.
- **Interrogation Room 02:** Multi-suspect questioning with evidence-backed pressure mechanics, contradiction triggers, and live crack states shared across co-op partners.
- **BNSS § 193 Mock Trial (Sessions Court No. 4):** Draft and prosecute a 3-Count Charge Sheet verified server-side against the forensic truth graph before earning S / A / B commendation grades.
- **Dual Difficulty Modes:**
  - **Inspector Mode:** Guided forensic signposts and forgiving credibility recovery.
  - **Hardcore Mode:** Zero hand-holding, tight credibility limits, and unforgiving Magistrate rejections.
- **Live 2–4 Player Squad War Room:** Create a Squad Code (`SCB-XXXX`), share a one-click invite link (`/?squad=SCB-XXXX`), and synchronize discovered clues, pinned corkboard cards/strings, cracked suspects, officer station presence, and encrypted Squad Comms in real time.
- **Portrait-First Mobile Experience:** Built vertically-native (`orientation: portrait`) with responsive one-hand mobile layouts across Lobby, 3D Desk (`CameraRig` portrait framing), Forensics, Interrogation, Corkboard, and Prosecution Trial — with zero forced landscape locks or fullscreen nag popups.
- **Persistent Global & Bureau Leaderboard:** Real server-backed rankings scored on first-try mastery, credibility percentage, resources saved, and completion time.

---

## Architecture — 3-Worker Cloudflare Edge Cluster

Traffic enters **`cid-gateway`** first, which serves the Vite/Three.js SPA at edge speed and routes `/api/*` and `/ws/*` in-memory to isolated backend Workers via **Cloudflare Service Bindings**:

```mermaid
flowchart LR
  Player["Browser / Mobile Client (SPA + WebSocket)"] --> Gateway["cid-gateway (Workers Static Assets + Charge Sheet Verifier)"]
  Gateway -- "Service Binding: WARROOM_SERVICE" --> WarRoom["cid-warroom-worker (Durable Objects SQLite + WebSocket Hibernation)"]
  Gateway -- "Service Binding: LEADERBOARD_SERVICE" --> Leaderboard["cid-leaderboard-worker (Edge Cache + D1 SQL)"]
  Leaderboard --> D1[("Cloudflare D1: project-cid-leaderboard")]
```

| Service | Location | Responsibility |
| :--- | :--- | :--- |
| **`apps/client`** | React 19 + Vite + Three.js | Interactive 3D investigation desk, forensics, interrogation, corkboard, trial UI, Squad War Room & portrait-first mobile shell. |
| **`packages/cid-forensics-wasm`** | Rust (`wasm32-unknown-unknown`) | Zero-dependency ~29 KB WASM compute engine powering Darkroom 256-entry LUT + xorshift grain + histogram, off-thread Audio Lab stereo PCM synthesis, fingerprint scoring, and FNV-1a parity. |
| **`apps/cloudflare/gateway`** | `cid-gateway` Worker | Serves `apps/client/dist` via `ASSETS`, validates Charge Sheets (`/api/cases/0418/verify-chargesheet`), and proxies `/api/squads/*`, `/ws/warroom/*`, and `/api/leaderboard*` via Service Bindings. |
| **`apps/cloudflare/warroom`** | `cid-warroom-worker` | Runs `WarRoomDurableObject` (per-room SQLite persistence + WebSocket Hibernation) for isolated 2–4 officer rooms. |
| **`apps/cloudflare/leaderboard`** | `cid-leaderboard-worker` | Manages persistent D1 leaderboard entries with 15s `caches.default` caching and automatic write invalidation. |
| **`apps/realtime-server`** | Node 22 Fallback Server | Self-contained HTTP + `ws` server (`PORT=8080`) for local development or single-container Docker deployments (`Dockerfile`). |

---

## 7-Gate Zero-Breakage CI/CD Pipeline

Every push or pull request to `main` must pass all **7 automated quality gates** plus **`CI Final Gate`** before **`CD Cloudflare Edge Deploy`** is allowed to run:

| Gate | Job Name | Enforced Checks |
| :--- | :--- | :--- |
| **Gate 1** | `Gate 1: Security, Syntax & Hygiene` | Scans repository for leaked tokens/keys/committed `.env` files, checks `server.mjs` syntax, validates JSON manifests. |
| **Gate 2** | `Gate 2: Client TypeScript, Build & Asset Integrity` | Runs `tsc -b && vite build`, validates all 18 tiered WebP files & `<1.5 MB` payload budget, verifies WASM binary (`<64 KB`), portrait manifest & zero landscape locks, checks zero hardcoded `localhost:8080` URLs in production bundles. |
| **Gate 3** | `Gate 3: Cloudflare Workers Types, Strict TS & Dry-Run` | Runs `wrangler types`, strict `tsc --noEmit`, and `wrangler deploy --dry-run` for `warroom`, `leaderboard`, and `gateway`. |
| **Gate 4** | `Gate 4: E2E Realtime Server & Charge Sheet` | Boots live Node 22 server, exercises SPA delivery, leaderboard validation/submission, BNSS § 193 negative & positive verdicts, and 2-player WebSocket broadcasts. |
| **Gate 5** | `Gate 5: E2E Cloudflare 3-Worker Cluster (DO + D1)` | Boots all 3 Workers together via Wrangler Miniflare (`Service Bindings` + `D1` + `Durable Objects`), verifying API health, cache invalidation, Charge Sheet endpoint, and 2-player WebSocket room sync. |
| **Gate 6** | `Gate 6: Production Docker Image Build` | Runs `docker build -t project-cid:ci .` to ensure clean containerized production builds. |
| **Gate 7** | `Gate 7: Rust Forensics Engine & WASM Build` | Installs `wasm32-unknown-unknown`, runs `cargo test`, builds release `.wasm`, and benchmarks Darkroom/Audio DSP/FNV-1a exports in Node. |
| **Final Gate** | `CI Final Gate` | Aggregates all 7 gates; fails immediately and blocks merge/CD if any single gate fails. |

---

## Quick Start

### 1. Local Full-Stack Development

```powershell
# Terminal 1 — Realtime Node 22 API & WebSocket Server (port 8080)
npm --prefix apps/realtime-server install
npm run dev:server

# Terminal 2 — Vite + React Three Fiber Client (port 5173)
npm --prefix apps/client install
npm run dev:client
```

Open `http://localhost:5173/` (or `http://<LAN-IP>:5173/` from a phone on the same Wi-Fi).

### 2. Run the Full Local CI Verification Suite

```powershell
npm run test:ci
```

Or run individual gates:

```powershell
npm run test:hygiene
npm run build:wasm
npm run test:wasm
npm run build:client
npm run test:integrity
npm run test:realtime
npm run test:cloudflare
```

### 3. Cloudflare 3-Worker Local Cluster (`wrangler dev`)

```powershell
npm --prefix apps/cloudflare install
npm run build:client
npm run cf:dev
```

### 4. Production Docker Container

```bash
docker build -t project-cid .
docker run -p 8080:8080 -v cid_data:/app/apps/realtime-server/data project-cid
```

### 5. Automated Cloudflare Deployment via GitHub Actions

Add these repository secrets under **GitHub -> Settings -> Secrets and variables -> Actions**:

- `CLOUDFLARE_API_TOKEN` — API token with **Workers Scripts (Edit)** and **D1 (Edit)** permissions.
- `CLOUDFLARE_ACCOUNT_ID` — Your Cloudflare Account ID.

Whenever **`CI Quality Gate`** completes with `success` on `main`, **`CD Cloudflare Edge Deploy`** automatically runs remote D1 migrations, deploys `cid-warroom-worker` -> `cid-leaderboard-worker` -> `cid-gateway`, and verifies live `/api/health` and `/api/leaderboard` responses.

---

## Project Documentation

- [docs/PRODUCTION_DEPLOY.md](docs/PRODUCTION_DEPLOY.md) — Local multiplayer walkthrough, Docker & Cloudflare setup
- [docs/MASTER_GDD.md](docs/MASTER_GDD.md) — Game design & Bureau systems
- [docs/CASE_BIBLE_MONSOON_EXPRESS.md](docs/CASE_BIBLE_MONSOON_EXPRESS.md) — Case 01 narrative & forensic truth graph
- [docs/TECH_ARCHITECTURE.md](docs/TECH_ARCHITECTURE.md) — Engine & multiplayer protocol architecture
- [docs/ROADMAP.md](docs/ROADMAP.md) — Multi-case expansion roadmap
