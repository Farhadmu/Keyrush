# KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

> **Type Fast. Race Smart. Compete Worldwide.**

[![Architecture](https://img.shields.io/badge/Architecture-Modular%20Monolith-blue)](./SYSTEM_ARCHITECTURE.md)
[![Frontend](https://img.shields.io/badge/Frontend-Next.js%2015%20%7C%20Phaser%203%20%7C%20Tailwind-purple)](./frontend)
[![Backend](https://img.shields.io/badge/Backend-NestJS%20%7C%20Socket.IO%20%7C%20MongoDB-emerald)](./backend)
[![License](https://img.shields.io/badge/License-Proprietary-red)]()

KEYRUSH transforms typing speed and accuracy drills into a high-octane 2.5D esports racing platform. Every keystroke drives your racing vehicle forward: maintain high Net WPM, chain error-free streaks to trigger Nitro boosts, and race against 2 to 7 players in real-time server-authoritative rooms, or participate in massive 20 to 300 participant institutional tournaments across universities, schools, and gaming communities worldwide.

---

## 🏎️ Core Gameplay & Platform Pillars

1. **Multiplayer Live Racing (2–7 Racers Per Room)**
   - Strict server-authoritative engine over WebSockets (Socket.IO).
   - Zero-trust architecture: Clients stream typed events; server validates keystrokes, calculates WPM/accuracy, computes vehicle physics, nitro activation, and official rankings.
   - Enforced hard limits: Exactly 2 to 7 registered racers. Guest users are strictly blocked from multiplayer rooms.

2. **Large-Scale Event & Tournament Engine (20–300 Participants)**
   - Official institutional and community events enforce a strict 20 to 300 participant quota.
   - **Automated Heat Scheduler**: Participants are intelligently divided into balanced qualifying heats of 2 to 7 racers (no single-player heats).
   - Tournament brackets: Single Elimination, Double Elimination, Swiss, and Group Knockout.

3. **Dual Language Engine (English & Bangla)**
   - Full Bangla Unicode & IME composition support without penalizing intermediate keystrokes.
   - Standard 5-character word metrics: Raw WPM, Net WPM, character-level and word-level accuracy.

4. **Multi-Tenant Role-Based Access Control (RBAC)**
   - Scoped roles: `GUEST`, `PLAYER`, `TEAM_CAPTAIN`, `ORGANIZATION_ADMIN`, `ORGANIZATION_MODERATOR`, `COMPETITION_ADMIN`, `PLATFORM_MODERATOR`, `SUPER_ADMIN`.
   - Complete multi-tenant isolation: Organizations (Universities, Colleges, Clubs) manage members, private championships, and verifiable certificates.

5. **Visual Identity & Game Aesthetics**
   - Dark-first cybernetic esports aesthetics (`#080D19`, Electric Blue `#3B82F6`, Neon Violet `#8B5CF6`, Cyan `#06B6D4`).
   - Phaser 3 canvas/WebGL racing arena with animated cars, tire tracks, nitro trails, dynamic speedometers, and responsive viewports.

---

## 📁 Repository Structure

```
keyrush/
├── backend/                   # NestJS API & WebSocket Gateway Server
│   ├── src/
│   │   ├── auth/              # JWT, Argon2id, Session Guards
│   │   ├── users/             # User profiles, stats, player accounts
│   │   ├── typing/            # Typing engine, passages, scoring formulas
│   │   ├── racing/            # Phaser physics models, car cosmetics
│   │   ├── multiplayer/       # Socket.IO Gateway, room manager (2-7 players)
│   │   ├── competitions/      # Competitions (20-300 players) & registration
│   │   ├── event-heats/       # Heat division & tournament progression
│   │   ├── organizations/     # Multi-tenant organizations & verification
│   │   ├── leaderboards/      # Real-time caching, global & org rankings
│   │   ├── anti-cheat/        # Typing rate limits, cadence & anomaly detector
│   │   └── common/            # Filters, interceptors, DB fallbacks
│   ├── test/                  # Boundary tests (Multiplayer & Event limits)
│   └── package.json
│
├── frontend/                  # Next.js App Router + Phaser 3 + Tailwind CSS
│   ├── src/
│   │   ├── app/               # Public, Auth, Dashboard, Arena, Admin routes
│   │   ├── components/        # UI components, layout, nav, typography
│   │   ├── game/              # Phaser 3 Game Engine scenes (Arena, Cars, Nitro)
│   │   ├── features/          # Typing box, multiplayer lobby, leaderboard
│   │   ├── hooks/             # Socket hooks, audio hooks, responsive hooks
│   │   └── lib/               # API clients, socket instance, auth state
│   ├── public/assets/         # Original racing sprites, logos, sounds, icons
│   └── package.json
│
├── docker-compose.yml         # Container orchestration for App, Mongo, Redis
├── SYSTEM_ARCHITECTURE.md     # Full architectural documentation
├── DATABASE_DESIGN.md         # Normalized MongoDB schemas & indexes
├── API_DOCUMENTATION.md       # REST API contracts (/api/v1/...)
├── SOCKET_EVENT_SPECIFICATION.md # Bi-directional Socket.IO protocol
├── ROLE_PERMISSION_MATRIX.md  # Multi-scoped RBAC permissions
├── SECURITY_GUIDELINES.md     # OWASP, Anti-Cheat & data isolation rules
├── TESTING_STRATEGY.md        # Jest & Playwright test specifications
└── DEPLOYMENT_GUIDE.md        # Cloud, Docker & Vercel deployment manual
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js >= 18.0.0 (Node 20+ or 24 recommended)
- MongoDB instance (or local in-memory fallback enabled)
- Redis instance (optional in local dev, fallback in-memory adapter included)

### 1. Backend Setup
```bash
cd backend
npm install
npm run start:dev
```
API runs on `http://localhost:4000/api/v1`
WebSocket Gateway runs on `ws://localhost:4000`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🧪 Running Boundary Tests
Verify the absolute game rules (2–7 multiplayer limits and 20–300 event limits):
```bash
cd backend
npm test
```

---

## 🛡️ License
Proprietary & Confidential — KEYRUSH Esports Platform.
