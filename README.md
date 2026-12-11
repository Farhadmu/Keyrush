# KEYRUSH — Global 3D Multiplayer Typing Esports Platform

> **Type Fast. Race Smart. Compete Worldwide.**

[![Architecture](https://img.shields.io/badge/Architecture-Modular%20Monolith-blue)](./SYSTEM_ARCHITECTURE.md)
[![Frontend](https://img.shields.io/badge/Frontend-Next.js%2015%20%7C%20Three.js%20%7C%20Tailwind-purple)](./frontend)
[![Backend](https://img.shields.io/badge/Backend-NestJS%20%7C%20Socket.IO%20%7C%20MongoDB%20%7C%20Redis-emerald)](./backend)
[![License](https://img.shields.io/badge/License-Proprietary-red)]()

KEYRUSH transforms typing speed and accuracy drills into a real-time 3D WebGL esports racing platform. Every accurate keystroke accelerates your customizable 3D vehicle down dynamic tracks: chain error-free words to ignite Nitro boosts, race against **3 to 7 players** in live server-authoritative contest rooms, or sharpen your skills in English & Bangla practice modes backed by AI coaching telemetry.

---

## 🏎️ Core Gameplay & Platform Pillars

1. **Multiplayer Contest Racing (3–7 Players Per Room)**
   - Server-authoritative WebSocket racing engine powered by NestJS, Socket.IO, and Redis distributed locking.
   - Room hosts configure language, difficulty, word count, track theme, and room privacy, then invite live online players by username or shareable room code.
   - Sequential multi-contest loop: finish-line podium results open automatically while keeping contestants in the room for rematches.

2. **3D Garage & Custom Vehicles (Three.js WebGL)**
   - Six custom-modeled 3D vehicles unlocked from Level 1 (`Land Cruiser Prado`, `GMC Hummer EV`, `Venom Lime RS`, `Land Rover Defender`, `Aurum Teardrop GT`, `Cerulean Apex X`).
   - Full showroom customization: body paint & finish (`gloss`, `matte`, `metallic`, `chrome`, `iridescent`), rim style & color, spoiler, underglow, nitro flame, and wheel smoke color.
   - Cosmetic customizations never grant competitive speed advantages.

3. **Dual Language Engine (English & Bangla) + AI Coach**
   - Unicode & IME composition support for English (`EN`) and Bangla (`BN`) across timed, word-sprint, paragraph, custom-passage, and code typing modes.
   - International-style strict accuracy progression: vehicles advance only on valid typing progress, paired with character-level key-miss tracking and AI coaching telemetry.

4. **Strict Two-Role Security Architecture (`PLAYER` & `ADMIN`)**
   - Canonical role normalization enforces strictly `PLAYER` and `ADMIN` roles across REST APIs, JWT guards, and Socket.IO gateways (plus unauthenticated `GUEST` browsing on public pages).
   - Argon2id password hashing, rotated refresh token sessions, optional 2FA, login lockout protection, rate limiting, and immutable audit logging.

---

## 📁 Repository Structure

```
keyrush/
├── backend/                   # NestJS API & Socket.IO WebSocket Server
│   ├── src/
│   │   ├── auth/              # JWT, Argon2id, Sessions, Two-Factor, Role Guards
│   │   ├── users/             # Accounts, Profiles, Stats, ELO Ratings
│   │   ├── typing/            # Passages, WPM/Accuracy Scoring, Typing Results
│   │   ├── racing/            # 3D Vehicle Catalog, Customizations, Race Results
│   │   ├── multiplayer/       # Socket.IO Gateway, Redis RoomManager (3-7 players)
│   │   ├── leaderboards/      # Global, Ranked ELO & Country Rankings
│   │   ├── economy/           # Season 1 Battle Pass (Free & PRO tracks)
│   │   ├── health/            # Database & Redis health telemetry
│   │   └── common/            # AI Coach/Anti-Cheat, Audit Logs, Redis, DB Config
│   ├── test/                  # End-to-end & unit test suites
│   └── package.json
│
├── frontend/                  # Next.js 15 App Router + Three.js + Tailwind CSS
│   ├── src/
│   │   ├── app/               # Dashboard, Practice, Multiplayer, 3D Garage, Admin, Leaderboard
│   │   ├── components/        # Reusable UI primitives, layout, navigation, theme toggle
│   │   ├── features/          # Multiplayer lobby, typing arena, results, telemetry charts
│   │   ├── game/              # Three.js 3D track environments & custom procedural vehicles
│   │   └── lib/               # API clients, auth state, Socket.IO client
│   └── package.json
│
├── docker-compose.yml         # Container orchestration (MongoDB 7, Redis 7.2, Backend, Frontend)
├── ENVIRONMENT_VARIABLES.md   # Required & optional backend/frontend env configuration
└── PRODUCTION_DEPLOYMENT_GUIDE.md # Docker, reverse proxy & production rollout manual
```

---

## 🗄️ Database Structure (20 Tables & Runtime Stores)

KEYRUSH uses a hybrid data architecture combining **MongoDB** (persistent relational & document storage via Mongoose), **Structured Embedded Sub-Tables** (normalized nested telemetry inside parent documents), and **Redis + Authoritative In-Memory Stores** (sub-second multiplayer synchronization, distributed locks, and live catalogs).

### Architecture Overview

| Storage Layer | Count | Role in System |
| :--- | :---: | :--- |
| **MongoDB Collections** | **10** | Durable accounts, profiles, auth sessions, passages, practice & race results, 3D customizations, Battle Pass, AI insights, and audit logs |
| **Embedded Sub-Document Tables** | **5** | Nested structured records (`PlayerStats`, `ParticipantResult`, `ReplaySnapshot`, `VehicleCustomizationOptions`, `keyMisses` heatmap) |
| **Redis & Runtime / Catalog Stores** | **5** | Distributed multiplayer room state, active-room index, join/user concurrency locks, live presence/telemetry, and authoritative game catalogs |
| **Total System Tables** | **20** | Complete end-to-end persistence, real-time state, and game telemetry coverage |

---

### Entity Relationship Diagram

```mermaid
erDiagram
    users ||--|| profiles : "has 1:1 profile"
    users ||--o{ sessions : "authenticates via"
    users ||--o{ typingresults : "records practice"
    users ||--o{ vehiclecustomizations : "customizes 3D cars"
    users ||--|| battlepasses : "progresses season"
    users ||--o{ aianalyses : "receives AI coaching"
    users ||--o{ auditlogs : "triggers audit event"
    users ||--o{ raceresults : "wins / competes in"

    profiles ||--|| player_stats : "embeds career KPIs"
    typingpassages ||--o{ typingresults : "used in practice"
    typingpassages ||--o{ raceresults : "used in race"
    typingresults ||--|| typing_key_misses : "maps char errors"

    raceresults ||--|{ race_participants : "embeds 3-7 finishers"
    raceresults ||--o{ race_replay_snapshots : "embeds time-series frames"
    vehiclecustomizations ||--|| vehicle_customization_options : "embeds PBR config"

    redis_active_rooms ||--o{ redis_rooms : "indexes active roomIds"
    redis_rooms ||--|| redis_room_locks : "guarded by 3s join lock"
    redis_rooms ||--|{ runtime_room_participants_presence : "tracks live racers"
    users ||--o| redis_user_locks : "1 active room lock per user"
    catalog_vehicles_battlepass ||--o{ vehiclecustomizations : "defines carId & tiers"
```

---

### Layer 1: MongoDB Collections (10 Persistent Tables)

#### 1. `users` — Core Identity, Authentication & Security
Source: [`backend/src/users/schemas/user.schema.ts`](./backend/src/users/schemas/user.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK, Auto | Unique user identifier |
| `username` | `String` | `required`, `unique`, `trim`, len `3..20` | Public handle and login identifier |
| `email` | `String` | `required`, `unique`, `lowercase`, `trim` | Account email address |
| `passwordHash` | `String` | `required` | Argon2id password digest |
| `status` | `String` | `enum`: `ACTIVE \| SUSPENDED \| BANNED \| PENDING_VERIFICATION` | Moderation & verification lifecycle state |
| `country` | `String` | `default: 'BD'` | ISO country code for regional leaderboards |
| `languagePreference` | `String` | `enum: ['EN', 'BN']`, `default: 'EN'` | Preferred typing script/language |
| `roles` | `String[]` | `enum: ['PLAYER', 'ADMIN']`, `default: ['PLAYER']` | Canonical RBAC roles |
| `isEmailVerified` | `Boolean` | `default: false` | Email ownership confirmation flag |
| `emailVerificationToken` | `String \| null` | Nullable | One-time verification token |
| `emailVerificationExpires` | `Date \| null` | Nullable | Verification token expiration timestamp |
| `passwordResetToken` | `String \| null` | Nullable | Password recovery token |
| `passwordResetExpires` | `Date \| null` | Nullable | Password recovery expiration timestamp |
| `failedLoginAttempts` | `Number` | `default: 0` | Brute-force protection counter |
| `lockUntil` | `Date \| null` | Nullable | Temporary account lockout expiry |
| `twoFactorEnabled` | `Boolean` | `default: false` | 2FA activation status |
| `twoFactorSecret` | `String \| null` | Nullable | Encrypted/stored TOTP secret |
| `twoFactorBackupCodes` | `String[]` | `default: []` | Single-use recovery codes |
| `lastLoginAt` | `Date \| null` | Nullable | Most recent successful sign-in |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit creation/update timestamps |

---

#### 2. `profiles` — Competitive Progression, ELO & Garage Loadout
Source: [`backend/src/users/schemas/profile.schema.ts`](./backend/src/users/schemas/profile.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Profile document ID |
| `userId` | `ObjectId` | FK → `users._id`, `required`, `unique` | 1:1 owner account reference |
| `displayName` | `String` | `default: ''` | Shown racer nameplate |
| `avatarUrl` | `String` | `default: <unsplash preset>` | Profile avatar URL |
| `bio` | `String` | `default: ''` | Player biography |
| `level` | `Number` | `default: 1` | Account level derived from XP |
| `xp` | `Number` | `default: 0` | Cumulative experience points |
| `rank` | `String` | `enum: ['ROOKIE', 'RACER', 'PRO', 'ELITE', 'GRANDMASTER']` | Experience progression title |
| `eloRating` | `Number` | `default: 1000` | Competitive skill rating |
| `eloTier` | `String` | `enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'MASTER', 'GRANDMASTER']` | Ranked division badge |
| `unlockedCars` | `String[]` | `default: ['car_cyber_phantom']` | Owned/unlocked vehicle IDs |
| `selectedCarId` | `String` | `default: 'car_cyber_phantom'` | Active 3D vehicle in races & garage |
| `stats` | `PlayerStats` | Embedded object (`player_stats`) | Career race & typing metrics |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Record lifecycle timestamps |

---

#### 3. `sessions` — Refresh Tokens & Active Device Management
Source: [`backend/src/auth/schemas/session.schema.ts`](./backend/src/auth/schemas/session.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Session identifier |
| `userId` | `ObjectId` | FK → `users._id`, `required`, `index` | Owning user account |
| `refreshTokenHash` | `String` | `required` | Hashed refresh token for secure rotation |
| `userAgent` | `String` | `default: 'Unknown Device'` | Client browser / OS signature |
| `ipAddress` | `String` | `default: '127.0.0.1'` | Client IP address |
| `isRevoked` | `Boolean` | `default: false`, Compound idx `{ userId: 1, isRevoked: 1 }` | Revoked on logout or security invalidation |
| `expiresAt` | `Date` | `required`, TTL idx `{ expireAfterSeconds: 0 }` | Auto-purged by MongoDB upon expiration |
| `lastActiveAt` | `Date` | `default: Date.now` | Last token refresh/activity timestamp |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Session creation/modification time |

---

#### 4. `typingpassages` — English & Bangla Race / Practice Passages
Source: [`backend/src/typing/schemas/passage.schema.ts`](./backend/src/typing/schemas/passage.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Passage identifier |
| `title` | `String` | `required` | Passage display title |
| `content` | `String` | `required` | Full text body typed by players |
| `language` | `String` | `enum: ['EN', 'BN']`, `default: 'EN'` | Language / Unicode script |
| `difficulty` | `String` | `enum: ['BEGINNER', 'INTERMEDIATE', 'MEDIUM', 'ADVANCED', 'EXPERT']` | Complexity tier |
| `wordCount` | `Number` | `required` | Total word length |
| `category` | `String` | `default: 'TECH'` | Topic classification |
| `isPublic` | `Boolean` | `default: true` | Public availability toggle |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Record lifecycle timestamps |

---

#### 5. `typingresults` — Solo Practice Telemetry & Keystroke Heatmaps
Source: [`backend/src/typing/schemas/typing-result.schema.ts`](./backend/src/typing/schemas/typing-result.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Solo typing run ID |
| `userId` | `ObjectId` | FK → `users._id`, `required`, idx `{ userId: 1, createdAt: -1 }` | Practicing player |
| `passageId` | `ObjectId \| null` | FK → `typingpassages._id`, `default: null` | Linked passage (`null` for custom text) |
| `mode` | `String` | `default: '60s'` | Mode (`15s`, `30s`, `60s`, `120s`, `custom`, `endless`, `word_sprint`, `code`) |
| `language` | `String` | `enum: ['EN', 'BN']`, Compound idx `{ userId: 1, language: 1 }` | Script typed during run |
| `netWpm` | `Number` | `required` | Adjusted words per minute |
| `rawWpm` | `Number` | `required` | Gross words per minute |
| `accuracy` | `Number` | `required` | Percentage accuracy (`0..100`) |
| `durationSeconds` | `Number` | `default: 60` | Active typing duration in seconds |
| `correctChars` | `Number` | `default: 0` | Count of valid typed characters |
| `incorrectChars` | `Number` | `default: 0` | Count of mistyped characters |
| `keyMisses` | `Map<String, Number>` | Embedded object (`typing_key_misses`) | Per-character miss frequencies |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Completion timestamp |

---

#### 6. `raceresults` — Official Multiplayer Race Records & Replay Payloads
Source: [`backend/src/racing/schemas/race-result.schema.ts`](./backend/src/racing/schemas/race-result.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Official race ID |
| `roomId` | `String` | `required`, `index` | Multiplayer contest room ID (`ROOM-*`) |
| `passageId` | `ObjectId \| null` | FK → `typingpassages._id`, `default: null` | Passage raced by all participants |
| `passageTitle` | `String` | `default: 'English Passage'` | Snapshot of passage title |
| `language` | `String` | `default: 'EN'` | Language code (`EN` / `BN`) |
| `participants` | `ParticipantResult[]` | Embedded array (`race_participants`), idx `participants.userId` | Verified finishing placements & telemetry |
| `winnerUserId` | `ObjectId \| null` | FK → `users._id`, `index` | First-place racer reference |
| `raceStartedAt` | `Date` | `default: Date.now` | Authoritative server start time |
| `raceFinishedAt` | `Date` | `default: Date.now` | Race completion time |
| `replaySnapshots` | `ReplaySnapshot[]` | Embedded array (`race_replay_snapshots`) | Timeline telemetry frames for replay |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true`, idx `{ createdAt: -1 }` | Persistence timestamp |

---

#### 7. `vehiclecustomizations` — Per-Vehicle 3D Garage Presets
Source: [`backend/src/racing/schemas/vehicle-customization.schema.ts`](./backend/src/racing/schemas/vehicle-customization.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Customization record ID |
| `userId` | `ObjectId` | FK → `users._id`, `required`, Compound unique `{ userId: 1, carId: 1 }` | Vehicle owner |
| `carId` | `String` | `required`, `default: 'car_cyber_phantom'` | Catalog vehicle ID |
| `customization` | `VehicleCustomizationOptions` | Embedded sub-schema (`vehicle_customization_options`) | Paint, rims, spoiler, underglow, nitro & smoke config |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Modification timestamps |

---

#### 8. `battlepasses` — Seasonal Progression & Reward Claims
Source: [`backend/src/economy/schemas/battle-pass.schema.ts`](./backend/src/economy/schemas/battle-pass.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Battle Pass record ID |
| `userId` | `ObjectId` | FK → `users._id`, `required`, `unique`, `index` | Player account |
| `season` | `Number` | `default: 1` | Active competitive season number |
| `tier` | `String` | `enum: ['FREE', 'PRO']`, `default: 'FREE'` | Unlocked Battle Pass reward track |
| `currentLevel` | `Number` | `default: 1` | Current tier (`1..50`, synced with profile XP) |
| `seasonXp` | `Number` | `default: 0` | Cumulative seasonal XP |
| `claimedTiers` | `Number[]` | `default: []` | List of claimed tier levels |
| `purchasedAt` | `Date \| null` | Nullable | PRO upgrade purchase timestamp |
| `paymentProvider` | `String \| null` | Nullable | Payment gateway identifier |
| `transactionId` | `String \| null` | `index`, Nullable | Idempotent payment transaction ID |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Record lifecycle timestamps |

---

#### 9. `aianalyses` — AI Coaching Reports & Anti-Cheat Telemetry
Source: [`backend/src/common/ai/schemas/ai-analysis.schema.ts`](./backend/src/common/ai/schemas/ai-analysis.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Analysis entry ID |
| `userId` | `ObjectId \| null` | FK → `users._id`, Compound idx `{ userId: 1, type: 1, createdAt: -1 }` | Target player (nullable for system jobs) |
| `type` | `String` | `enum`: `COACHING \| WEAKNESS_DETECTION \| PRACTICE_PLAN \| FAIR_PLAY_ANOMALY \| PASSAGE_GENERATION` | Analysis pipeline category |
| `inputMetrics` | `Record<string, any>` | `default: {}` | Aggregated WPM, accuracy & error inputs |
| `result` | `Record<string, any>` | `default: {}` | Generated tips, tier, readiness score or flags |
| `provider` | `String` | `default: 'HEURISTIC_ENGINE'` | Engine used (`GEMINI_PRO`, `OPENAI`, `HEURISTIC_ENGINE`) |
| `generatedAt` | `Date` | `default: Date.now` | Analysis generation timestamp |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true` | Persistence timestamps |

---

#### 10. `auditlogs` — Security, Admin & Moderation Audit Trail
Source: [`backend/src/common/audit/schemas/audit-log.schema.ts`](./backend/src/common/audit/schemas/audit-log.schema.ts)

| Field | Type | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Immutable audit record ID |
| `actorId` | `ObjectId \| null` | FK → `users._id`, `index` | Acting user/admin (`null` for automated system) |
| `actorUsername` | `String` | `default: 'SYSTEM'` | Snapshot of actor username |
| `action` | `String` | `required`, idx `{ action: 1, createdAt: -1 }` | Event tag (e.g., `AUTH_LOGIN`, `USER_SUSPEND`, `ROLE_CHANGE`) |
| `resource` | `String` | `required` | Target resource type (`USER`, `ROOM`, etc.) |
| `resourceId` | `String` | `default: ''` | Target entity identifier |
| `details` | `Record<string, any>` | `default: {}` | Contextual metadata & change diff |
| `ipAddress` | `String` | `default: '127.0.0.1'` | Request source IP |
| `userAgent` | `String` | `default: ''` | Request user-agent string |
| `createdAt` / `updatedAt` | `Date` | `timestamps: true`, idx `{ createdAt: -1 }` | Event chronological timestamp |

---

### Layer 2: Structured Embedded Sub-Tables (5 Nested Schemas)

#### 11. `player_stats` (Embedded inside `profiles.stats`)
Source: [`backend/src/users/schemas/profile.schema.ts`](./backend/src/users/schemas/profile.schema.ts#L6-L28)

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `totalRaces` | `Number` | `0` | Total completed multiplayer contests |
| `wins` | `Number` | `0` | First-place race finishes |
| `losses` | `Number` | `0` | Non-first finishes |
| `bestWpm` | `Number` | `0` | All-time peak Net WPM |
| `averageWpm` | `Number` | `0` | Rolling career average WPM |
| `averageAccuracy` | `Number` | `0` | Rolling career typing accuracy (%) |
| `totalPracticeTimeMs` | `Number` | `0` | Cumulative practice milliseconds |

---

#### 12. `race_participants` (Embedded array inside `raceresults.participants`)
Source: [`backend/src/racing/schemas/race-result.schema.ts`](./backend/src/racing/schemas/race-result.schema.ts#L6-L37)

| Field | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `userId` | `ObjectId` | FK → `users._id`, `required` | Finishing racer ID |
| `username` | `String` | `required` | Snapshot of driver handle |
| `carId` | `String` | `default: 'car_cyber_phantom'` | 3D vehicle driven in race |
| `rankPosition` | `Number` | `required` | Official placement (`1..7`) |
| `netWpm` | `Number` | `required` | Server-verified Net WPM |
| `rawWpm` | `Number` | `required` | Server-verified Raw WPM |
| `accuracy` | `Number` | `required` | Typing accuracy percentage |
| `finishTimeMs` | `Number` | `default: 0` | Elapsed race time in milliseconds |
| `isFlaggedSuspicious` | `Boolean` | `default: false` | Anti-cheat anomaly review flag |
| `suspicionReason` | `String` | `default: ''` | Diagnostic note if flagged |

---

#### 13. `race_replay_snapshots` (Embedded array inside `raceresults.replaySnapshots`)
Source: [`backend/src/racing/schemas/race-result.schema.ts`](./backend/src/racing/schemas/race-result.schema.ts#L39-L51)

| Field | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `timeMs` | `Number` | `required` | Elapsed millisecond keyframe offset |
| `positions` | `Object[]` | `default: []` | Array of `{ userId, progress, wpm, speed }` for each vehicle |

---

#### 14. `vehicle_customization_options` (Embedded inside `vehiclecustomizations.customization`)
Source: [`backend/src/racing/schemas/vehicle-customization.schema.ts`](./backend/src/racing/schemas/vehicle-customization.schema.ts#L6-L35)

| Field | Type | Allowed Values / Default | Description |
| :--- | :--- | :--- | :--- |
| `paintColor` | `String` | `default: '#3B82F6'` | Primary chassis hex color |
| `finish` | `String` | `gloss \| matte \| metallic \| chrome \| iridescent` | PBR clearcoat/material finish |
| `rimStyle` | `String` | `standard \| aeroblade \| cybermesh \| carbon_deep` | 3D wheel rim geometry style |
| `rimColor` | `String` | `default: '#FFFFFF'` | Alloy spoke hex color |
| `spoiler` | `String` | `none \| sport \| gt_wing \| cyber_spoiler` | Rear aerodynamic wing style |
| `underglow` | `Boolean` | `default: false` | Chassis neon underglow toggle |
| `underglowColor` | `String` | `default: '#00F0FF'` | Underglow emitter color |
| `nitroFlameColor` | `String` | `default: '#00F0FF'` | Exhaust nitro flame color |
| `wheelSmokeColor` | `String` | `default: '#94A3B8'` | Tire exhaust/drift smoke tint |

---

#### 15. `typing_key_misses` (Embedded map inside `typingresults.keyMisses`)
Source: [`backend/src/typing/schemas/typing-result.schema.ts`](./backend/src/typing/schemas/typing-result.schema.ts#L38-L39)

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `<character>` | `Number` | `{}` | Key = missed glyph (e.g. `'p'`, `'q'`), Value = error frequency for heatmap & AI weakness detection |

---

### Layer 3: Redis Distributed Keys & Authoritative Runtime / Catalog Stores (5 Stores)

#### 16. `redis:rooms` (`keyrush:room:<roomId>`) — Ephemeral Contest Room State
Source: [`backend/src/multiplayer/room.manager.ts`](./backend/src/multiplayer/room.manager.ts#L80-L117)

| Key / Field | Type | Constraints / TTL | Description |
| :--- | :--- | :--- | :--- |
| `keyrush:room:<roomId>` | `JSON String` | Synchronized across instances via `RedisService` | Active contest room state |
| `roomId` / `name` / `hostUserId` | `String` | Unique shareable room code | Room identity & host ownership |
| `minPlayers` / `maxPlayers` | `Number` | `minPlayers: 3`, `maxPlayers: 3..7` | Enforced multiplayer room seat limits |
| `isPrivate` / `passcode` | `Boolean \| String` | Optional join passcode | Public lobby vs. invite-only contest |
| `language` / `difficulty` / `wordCount` / `trackTheme` | `String \| Number` | Configured pre-race | Synchronized track & passage settings |
| `state` | `RoomState` | `WAITING \| READY \| COUNTDOWN \| IN_PROGRESS \| FINISHED \| CANCELLED \| EXPIRED` | Authoritative room state machine |
| `lastRaceResults` | `Object` | `{ raceId, finishedAt, passageTitle, raceInProgress, results[] }` | Latest contest podium & rematch summary |

---

#### 17. `redis:active_rooms` (`keyrush:active_rooms`) — Active Room Directory Set
Source: [`backend/src/multiplayer/room.manager.ts`](./backend/src/multiplayer/room.manager.ts#L458-L464)

| Key | Redis Structure | Operations | Description |
| :--- | :--- | :--- | :--- |
| `keyrush:active_rooms` | `Redis SET<roomId>` | `SADD` on room create/sync, `SMEMBERS` on lobby list, `SREM` on expiry | Cluster-wide index of live multiplayer contest rooms |

---

#### 18. `redis:room_locks` (`keyrush:lock:room:<roomId>`) — Join Concurrency Mutex
Source: [`backend/src/multiplayer/room.manager.ts`](./backend/src/multiplayer/room.manager.ts#L548-L609)

| Key | Redis Structure | TTL | Description |
| :--- | :--- | :--- | :--- |
| `keyrush:lock:room:<roomId>` | `SET NX PX` Lock | `3000 ms` | Atomic distributed lock preventing concurrent players from exceeding the 7-player seat cap |

---

#### 19. `redis:user_locks` (`keyrush:lock:user:<userId>`) — Single Active Race Lock
Source: [`backend/src/multiplayer/room.manager.ts`](./backend/src/multiplayer/room.manager.ts#L533-L603)

| Key | Redis Structure | TTL | Description |
| :--- | :--- | :--- | :--- |
| `keyrush:lock:user:<userId>` | `Redis STRING<roomId>` | `600 s` (10 min) | Maps each authenticated player to at most one active contest room/race at a time |

---

#### 20. `runtime:room_participants_&_catalogs` — Live Telemetry, Online Presence & Master Catalogs
Sources: [`room.manager.ts`](./backend/src/multiplayer/room.manager.ts#L24-L78), [`racing.service.ts`](./backend/src/racing/racing.service.ts#L24-L91), [`economy.service.ts`](./backend/src/economy/economy.service.ts#L19-L41)

| Logical Store | Key / Fields | Purpose |
| :--- | :--- | :--- |
| **`RoomParticipant` (Live Race Physics)** | `userId`, `socketId`, `carId`, `isReady`, `reconnectToken`, `typedIndex`, `errorCount`, `rawInputCount`, `streak`, `nitroActive`, `progressPercent`, `netWpm`, `rawWpm`, `accuracy`, `speed`, `rankPosition`, `lastSequenceNumber`, `exitedRace` | Server-authoritative keystroke validation, Nitro triggers, anti-cheat delta checks, and race standings |
| **`OnlinePlayerPresence`** | `userId`, `username`, `socketIds`, `status` (`ONLINE \| IN_LOBBY \| IN_RACE`), `currentRoomId`, `updatedAt` | Powers real-time player search & username invites from multiplayer lobbies |
| **`CarCatalogItem[]` (6 Vehicles)** | `car_cyber_phantom` (`Land Cruiser Prado`), `car_solaris_drift` (`GMC Hummer EV`), `car_apex_valkyrie` (`Venom Lime RS`), `car_titan_apex` (`Land Rover Defender`), `car_crimson_fury` (`Aurum Teardrop GT`), `car_neon_viper` (`Cerulean Apex X`) | Authoritative vehicle metadata, top speed baseline, colors, and `unlockLevel: 1` |
| **`BattlePassTierDefinition[]` (50 Tiers)** | `level` (`1..50`), `xpRequired` (`level * 250`), `freeReward`, `proReward` | Authoritative Season 1 reward table (`XP_BOOST`, `COSMETIC`, `CAR_UNLOCK`) |

---

## ⚡ Quick Start

### Prerequisites
- Node.js >= 18.0.0 (Node 20+ or 22+ recommended)
- MongoDB 7.0+ (or local MongoDB service on `127.0.0.1:27017`)
- Redis 7.2+ (optional in development — automatic in-memory fallback included via `RedisService`)

### 1. Backend Setup
```bash
cd backend
npm install
npm run start:dev
```
- REST API runs on `http://localhost:4000/api/v1`
- WebSocket Gateway runs on `ws://localhost:4000`
- Health check: `http://localhost:4000/health`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
- Open `http://localhost:3000` in your browser.

---

## 🧪 Running Tests & Builds

```bash
# Backend unit & boundary tests
cd backend
npm test
npm run build

# Frontend production build verification
cd ../frontend
npm run build
```

---

## 🛡️ License
Proprietary & Confidential — KEYRUSH Esports Platform.
