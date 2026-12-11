# KEYRUSH 2.0 — Implementation Plan & Architecture Roadmap
**Target:** Global 3D Multiplayer Typing Esports Platform  
**Version:** 2.0  
**Date:** 2026-11-06  

---

## 1. Architecture Blueprints

### 1.1 3D Presentation Pipeline (Three.js WebGL Engine)
```mermaid
flowchart TD
    Socket["Socket.IO Gateway (race:progress)"] --> Receiver["Typing / Race State Receiver"]
    Receiver --> Interpolator["Visual Position Interpolator (Catmull-Rom)"]
    Interpolator --> ThreeEngine["Three.js 3D Engine (WebGLRenderer)"]
    ThreeEngine --> Scene["3D Scene Graph"]
    Scene --> Track["3D Track & Environment Mesh"]
    Scene --> Cars["3D Vehicle Meshes (PBR Shaders, Wheels, Neons)"]
    Scene --> Camera["Third-Person Smooth Follow Camera"]
    Scene --> FX["Nitro Particle Emitter & Dynamic Lighting"]
    ThreeEngine --> Canvas["WebGL Canvas (or 2D Fallback if unavailable)"]
```

### 1.2 Simplified Role System Architecture
```mermaid
flowchart LR
    Guest["Guest (Unauthenticated)"] -->|Allowed| Public["Public Pages & Practice Mode"]
    Guest -->|Forbidden| Locked["Multiplayer & Tournaments"]

    User["USER (Player)"] -->|Play| Multi["Multiplayer, Ranked, Tournaments"]
    User -->|Customize| Garage["3D Garage & Inventory"]
    User -->|Join| Teams["Teams & Organizations"]

    Organizer["ORGANIZER"] -->|Manage| OrgScope["Authorized Organization Scope"]
    OrgScope --> CreateComp["Create Competitions & Manage Brackets"]
    OrgScope --> IssueCert["Issue Verified Certificates"]
    OrgScope --> OrgRoster["Manage Teams & Rosters"]

    SuperAdmin["SUPER_ADMIN"] -->|Full Platform Control| GlobalScope["All Users, Orgs, Competitions, Moderation"]
```

---

## 2. Phase-by-Phase Roadmap

### Phase 1 — Architecture & Design Foundation
1. Establish Design System Tokens in `tailwind.config.ts`:
   - Surface (`#111827`), Background (`#080D19`), Primary (`#3B82F6`), Accent (`#06B6D4`), Success (`#22C55E`), Warning (`#F59E0B`), Danger (`#EF4444`).
2. Consolidate Role Hierarchy in `backend/src/auth/roles.enum.ts` and update guards:
   - Primary roles: `USER`, `ORGANIZER`, `SUPER_ADMIN`.
   - Maintain backward-compatible aliases for legacy tokens.
3. Design 3D Vehicle & Customization Schemas in backend:
   - `VehicleCustomization` schema and User inventory model.
4. Establish 3D Track Environment specifications.

### Phase 2 — 3D Garage & Vehicle Customization System
1. Implement procedural/PBR 3D Vehicle Models in Three.js:
   - Hypercar (`car_cyber_phantom`), Supercar (`car_neon_viper`), Sports Car (`car_solaris_drift`), GT Racing (`car_crimson_fury`), Electric Prototype (`car_titan_apex`), Futuristic (`car_apex_valkyrie`), Esports Edition (`car_vortex_gt`).
2. Build Interactive 360° 3D Garage (`ThreeGarage.tsx`):
   - Orbit controls, mouse/touch rotation, smooth zoom.
   - PBR body paint picker, wheel rim styling, spoiler selection, neon underglow lighting, nitro flame preview.
   - Vehicle statistics display (Top Speed, Nitro Boost, Acceleration curve, Handling).
3. Backend Vehicle API & Inventory Persistence:
   - Save user customization in MongoDB.
   - Normalization enforcement: Zero pay-to-win mechanics.
4. Graceful 2D Fallback:
   - Automatic WebGL context detection; switches to SVG/2D canvas if WebGL is disabled or unsupported.

### Phase 3 — 3D Racing Engine & Environment Track System
1. Build Reusable 3D Track System:
   - Multi-lane 3D asphalt road mesh with curved curbs, overhead gantries, and checkered animated finish line.
   - Track environments: Neon City Circuit, Cyberpunk Highway, Desert Dunes, Mountain Peak, Night Horizon.
2. Build 3D Race Arena Component (`ThreeArena.tsx`):
   - Third-person chase camera with smooth lerping.
   - Vehicle acceleration animation and spinning wheels.
   - Dynamic nitro particle trails and speed lines.
   - Overhead player nametags with live rank positions.
3. Integrate with existing server-authoritative Socket.IO typing stream:
   - Updates smoothly driven by server-verified `progressPercent` and `speed`.
4. Finish-Line & Victory Cinematics:
   - Confetti bursts, slow-motion camera pan, and podium showcase.

### Phase 4 — Multiplayer 2.0 & Ranked ELO System
1. ELO Rating Engine in `racing.service.ts`:
   - Standard competitive ELO algorithm:
     $$R_{\text{new}} = R_{\text{old}} + K \times (S - E)$$
     where $E = 1 / (1 + 10^{(R_{\text{opp}} - R) / 400})$.
   - Multi-player ELO adjustments based on race finishing positions.
   - Ranked tiers: Bronze, Silver, Gold, Platinum, Diamond, Master, Grandmaster.
2. Quick Match & Ranked Matchmaking Gateway events.
3. 3D Spectator Mode (`ThreeSpectator.tsx`):
   - Free camera, chase camera switching between racers 1 to 7, live leaderboard HUD.
4. Race Replay System:
   - Replay viewer utilizing stored `replaySnapshots` in `RaceResult`.

### Phase 5 — Player Progression, Seasons & Missions
1. User XP & Level System (Level 1–100):
   - XP awarded on verified race completion based on words typed, accuracy, and podium placement.
2. Daily & Weekly Missions:
   - Complete 3 races, achieve 98% accuracy in 2 races, win a multiplayer match.
3. Achievements & Badges:
   - "Speed Demon" (100+ WPM), "Perfectionist" (100% accuracy), "Marathon Typist", "Tournament Finalist".
4. Redesigned Player Dashboard & Profile:
   - Real charts, 3D car showcase, ELO graph, and match history.

### Phase 6 — Esports & Organization Tournaments
1. University & CSE Club esports branding:
   - Public organization hub, university leaderboards, team rosters.
2. Team-versus-team match scheduling.
3. Tournament bracket viewer enhancement:
   - 3D tournament trophy showcase and live match score tracking.

### Phase 7 — AI Typing Coach & Monetization Architecture
1. AI Typing Coach Engine (`ai.service.ts`):
   - Weakness clustering (finger transition delays, character error heatmaps).
   - Dynamic practice text generator targeting user weakness.
   - Heuristic fallback labeled clearly when OpenAI credentials are not provided.
2. Monetization & Battle Pass Architecture:
   - Battle Pass tier progression (Free vs Pro).
   - Idempotent payment webhook contract and sandbox simulation.

### Phase 8 — Super Admin & Moderation Suite
1. Super Admin Dashboard (`/admin`):
   - Live platform metrics, active race rooms, registered users, organizations.
   - Anti-Cheat Telemetry Audit: review flagged matches ($> 240\text{ WPM}$ or acceleration spikes) with full evidence and moderator verdict buttons (Dismiss, Mark Verified).

### Phase 9 — Verification & Quality Assurance
1. Execute full regression test suite (backend & frontend).
2. Validate WebGL fallback on headless environments.
3. Verify zero breaking changes to existing APIs.
4. Prepare deployment and verification deliverables.

