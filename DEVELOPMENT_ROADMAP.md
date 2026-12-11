# Development Roadmap & Implementation Plan
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

---

## Phase Breakdown & Tracking

### Phase 0: Project Analysis & Architecture Baseline ✅
- [x] Workspace inspection and environment analysis.
- [x] 12 Master Architectural deliverables generated.
- [x] Docker compose infrastructure definition.

### Phase 1: Core Foundation & Monorepo Setup
- [ ] Initialize `/backend` (NestJS 10/11, TypeScript, Mongoose, Socket.IO, JWT, Argon2id).
- [ ] Initialize `/frontend` (Next.js 15 App Router, TypeScript, Tailwind CSS, Lucide, Glassmorphic Design System).
- [ ] Setup Authentication endpoints & guards (Register, Login, Me, Token Rotation).
- [ ] Implement User Roles (GUEST to SUPER_ADMIN) & Scoped RBAC.

### Phase 2: Typing Engine (Dual Language: English & Bangla)
- [ ] Implement Typing Passage models & curated seed database (Tech, Cyberpunk, Literature).
- [ ] Build WPM & Accuracy calculator (Raw WPM, Net WPM, Error strikes, Backspaces).
- [ ] Build IME Composition Listener for Bangla typing (Avro / Bijoy layout support).
- [ ] Build Practice Mode UI with real-time HUD, heatmap telemetry, and personal best tracking.

### Phase 3: 2D/2.5D Phaser 3 Racing Visuals & Bot Physics
- [ ] Integrate Phaser 3 Canvas/WebGL scene inside Next.js.
- [ ] Render 4+ unique racing car models, animated tire tracks, nitro flames, and speedometers.
- [ ] Implement Solo/Bot Racing mode (Practice against AI cars with calibrated WPM curves).
- [ ] Design audio-visual cues: Countdown, engine hum, nitro burst, checkered flag fanfare.

### Phase 4: Live Multiplayer Racing (2–7 Players)
- [ ] Implement NestJS Socket.IO Gateway (`/racing` namespace).
- [ ] Enforce strict 2–7 player capacity per room. Reject 8th player and reject Guests.
- [ ] Server-authoritative physics loop: compute car positions, nitro states, and ranks.
- [ ] Reconnection handling with 15s grace period and token verification.
- [ ] Implement Lobby UI: Quick Match, Create Room (2-7 slots), Ready toggles, Live Race Arena.

### Phase 5: Large-Scale Competition System (20–300 Participants)
- [ ] Implement Competition models with atomic registration logic.
- [ ] Enforce 20 min and 300 max participant hard limits.
- [ ] Build Automated Heat Scheduler (partitions 20–300 players into balanced heats of 2–7 players).
- [ ] Build Competition Creation Wizard & Live Participant Lobby.

### Phase 6: Organizations & Tournaments
- [ ] Implement Multi-Tenant Organization management (Universities, Colleges, Clubs).
- [ ] Implement Tournament Brackets (Single Elimination, Swiss, Heats).
- [ ] Build Verifiable Certificate Generation with unique verification IDs and QR codes.

### Phase 7: Social, Leaderboards & Anti-Cheat
- [ ] Global, Country, and Organization Leaderboards with caching.
- [ ] Player gaming profiles, XP progression, ranks, and achievements.
- [ ] Anti-cheat cadence detector (biometric speed limit checks & input integrity).

### Phase 8: Testing, Verification & Production Polish
- [ ] Boundary tests for 2–7 player rooms and 20–300 event limits.
- [ ] End-to-end integration verification.
- [ ] Asset cataloging and production build verification.
