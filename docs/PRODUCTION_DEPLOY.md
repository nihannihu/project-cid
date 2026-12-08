# PROJECT CID — Production Deployment & Multiplayer Guide

## 1. Local Full-Stack Development (Vite + Realtime Multiplayer Server)
Run both processes:
```powershell
# Terminal 1 — Live REST API & WebSocket War Room Server (port 8080)
npm run dev:server

# Terminal 2 — Vite Client with /api & /ws proxy (port 5173)
npm run dev:client
```
Open `http://localhost:5173/` (or `http://<LAN-IP>:5173/` from a friend's phone or laptop on the same Wi-Fi).

## 2. How Two Players Connect in Squad Co-Op
1. **Player 1 (Host):** Opens **Bureau HQ -> Squad War Room**, sets their **Officer Name** and **Role**, then clicks **Create Live Squad** and **Copy Code** or **Copy Partner Invite Link**.
2. **Player 2 (Partner):** Sets their own **Officer Name** and **Role**, pastes Player 1's code into **Paste Squad Code & Check Room**, clicks **Check Code** to preview Host Name + online slots (`1/4`), and clicks **Join** (or opens the `/?squad=SCB-XXXX` link directly!).
3. Once connected, clues discovered, corkboard cards/strings/deductions, cracked suspects, officer station presence, and encrypted Squad Comms messages sync live in real time.
4. When the team finishes the Sessions Court No. 4 Mock Trial, the verdict is permanently saved to `apps/realtime-server/data/cid-db.json` and reflected on the **Global & Bureau Standings** leaderboard.

## 3. Single-Command Production Server
```powershell
npm run build:client
npm run start:prod
```
The Node 22 server on `http://0.0.0.0:8080` serves:
- Built static React + Three.js production bundle (`apps/client/dist`) with SPA fallback
- REST API (`/api/health`, `/api/leaderboard`, `/api/leaderboard/submit`, `/api/squads/create`, `/api/squads/:code`, `/api/cases/0418/verify-chargesheet`)
- Real-time WebSocket War Room hub (`/ws/warroom/:squadCode`)

## 4. Docker / Cloud Container Deployment (Render, Railway, Fly.io)
```bash
docker build -t project-cid .
docker run -p 8080:8080 -v cid_data:/app/apps/realtime-server/data project-cid
```
Mount `/app/apps/realtime-server/data` to a persistent volume so `cid-db.json` leaderboard records survive container redeploys.

## 5. Cloudflare 3-Worker Edge Deployment (`cid-gateway` + `cid-warroom-worker` + `cid-leaderboard-worker`)
1. Sign in to Cloudflare & create your D1 database once:
```powershell
Set-Location apps/cloudflare
npx wrangler login
npx wrangler d1 create project-cid-leaderboard
```
2. Paste the returned `database_id` into `apps/cloudflare/leaderboard/wrangler.jsonc` and run remote D1 migrations:
```powershell
npm run d1:migrate:remote
```
3. Build client + deploy all 3 connected Workers via Service Bindings:
```powershell
Set-Location ../..
npm run cf:deploy
```

