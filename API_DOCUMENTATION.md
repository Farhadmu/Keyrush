# API Documentation (v1)
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

Base URL: `http://localhost:4000/api/v1`

All protected endpoints require an `Authorization: Bearer <JWT_ACCESS_TOKEN>` header or a secure HTTPOnly cookie.

---

## 1. Authentication & Security (`/auth`)

### 1.1 Register
- **POST** `/auth/register`
- **Body:**
  ```json
  {
    "username": "SpeedDemon",
    "email": "demon@keyrush.io",
    "password": "SecurePassword123!",
    "country": "BD",
    "languagePreference": "EN"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "user": {
      "id": "672439a90b...",
      "username": "SpeedDemon",
      "email": "demon@keyrush.io",
      "roles": ["PLAYER"]
    },
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "7c88b0fa..."
  }
  ```

### 1.2 Login
- **POST** `/auth/login`
- **Body:**
  ```json
  {
    "email": "demon@keyrush.io",
    "password": "SecurePassword123!"
  }
  ```
- **Response (200 OK):** Returns user object, tokens, and records session in database.

### 1.3 Refresh Token Rotation & Reuse Detection
- **POST** `/auth/refresh`
- **Body:** `{ "refreshToken": "..." }`
- **Response (200 OK):** Issues fresh access & refresh tokens, revoking old refresh token. Replay/reuse of revoked tokens triggers automatic revocation of entire family.

### 1.4 Active Sessions Management
- **GET** `/auth/sessions` — Lists all active login sessions with IP, user-agent, and last active timestamp.
- **DELETE** `/auth/sessions/:id` — Revokes a specific session.
- **POST** `/auth/logout-all` — Revokes all active sessions across all devices for the current user.

### 1.5 Password Recovery & Reset
- **POST** `/auth/forgot-password` — Generates a 1-hour secure reset token and dispatches email (timing-safe account enumeration protection).
- **POST** `/auth/reset-password` — Accepts `{ "token": "...", "newPassword": "..." }`, hashes with Argon2id, and invalidates all existing sessions.

### 1.6 Two-Factor Authentication (2FA)
- **POST** `/auth/2fa/setup` — Returns TOTP secret and QR code URI.
- **POST** `/auth/2fa/enable` — Accepts `{ "code": "123456" }` to verify and activate 2FA.
- **POST** `/auth/2fa/disable` — Requires current password to disable 2FA.

---

## 2. Typing Engine & Passages (`/typing`)

### 2.1 Get Random Practice Passage
- **GET** `/typing/passages/random?language=EN&difficulty=MEDIUM`
- **Response (200 OK):**
  ```json
  {
    "_id": "672439aa0c...",
    "content": "In competitive esports typing, millisecond consistency is paramount.",
    "language": "EN",
    "difficulty": "MEDIUM",
    "wordCount": 9
  }
  ```

### 2.2 Record Practice Result
- **POST** `/typing/practice/record`
- **Body:**
  ```json
  {
    "passageId": "672439aa0c...",
    "language": "EN",
    "rawWpm": 125,
    "netWpm": 118,
    "accuracy": 97.5,
    "durationSeconds": 60,
    "keyMissMap": { "q": 3, "z": 2 },
    "errorCount": 3
  }
  ```

### 2.3 User Practice History & Weakness Analytics
- **GET** `/typing/practice/history?limit=20`
- **GET** `/typing/practice/weaknesses` — Returns aggregated miss counts and trouble keys for AI coach integration.

---

## 3. Multiplayer Circuit & Anti-Cheat (`/multiplayer`)

### 3.1 Public Rooms
- **GET** `/multiplayer/rooms` — Lists active race rooms with player counts (enforces 2–7 capacity).
- **POST** `/multiplayer/rooms` — Creates room with custom track, language, and max racers (max 7).

### 3.2 WebSocket Telemetry Protocol (`/`)
- `race:join` `{ roomId, carId }`
- `race:progress` `{ inputBuffer, currentIndex, elapsedMs, timestamp }` — Server validates typing cadence, sequence correctness, raw WPM, and net WPM.
- `race:reconnect` `{ roomId, reconnectToken }` — Reconnects within 15-second grace period without dropping player slot.
- `spectator:join` `{ roomId }` — Real-time spectator feed without consuming racer slots.

---

## 4. Tournaments, Heats & Certificates (`/competitions`)

### 4.1 Competition Listing & Registration
- **GET** `/competitions` — Lists all scheduled, active, and completed competitions.
- **GET** `/competitions/:idOrSlug` — Returns tournament details, participants, and status.
- **POST** `/competitions/:id/register` — Concurrency-safe atomic registration (Strictly enforces Min 20, Max 300).
- **GET** `/competitions/:id/registrations` — Lists confirmed seeded racers.

### 4.2 Automated Qualifying Heats (`/events`)
- **GET** `/events/:id/heats?round=1` — Returns qualifying heats (strictly 2–7 racers per heat; rejects starting if confirmed < 20).
- **POST** `/events/:id/generate-heats` — Generates balanced qualifying heats.

### 4.3 Tournament Brackets & Matches
- **POST** `/competitions/:id/bracket/generate` — Generates single-elimination tournament tree (Round of 32/16/8/4/Finals).
- **GET** `/competitions/:id/bracket` — Returns all bracket matches, player seeds, and scores.
- **PATCH** `/competitions/matches/:matchId/score` — Records authoritative match result and advances winner to next round.

### 4.4 Verifiable SHA-256 Digital Certificates
- **POST** `/competitions/:id/certificates/issue` — Generates signed certificates for participants and winners.
- **GET** `/competitions/certificate/verify/:certificateId` — Public verification endpoint validating cryptographic SHA-256 signature hash against canonical record.
- **GET** `/competitions/certificates/my` — Returns user's earned credentials.

---

## 5. Organizations & Teams (`/organizations`)

### 5.1 Directory & Details
- **GET** `/organizations` — Lists verified universities, colleges, and clubs.
- **GET** `/organizations/:slug` — Returns organization overview, member count, and national rank.
- **POST** `/organizations` — Creates new institution.

### 5.2 Roster & Membership Lifecycle
- **GET** `/organizations/:id/members` — Lists roster with roles (`OWNER`, `ADMIN`, `CAPTAIN`, `RACER`).
- **POST** `/organizations/:id/join` — Submits membership join request.
- **PATCH** `/organizations/:id/members/:memberId/approve` — Organization admin approves candidate.
- **DELETE** `/organizations/:id/members/:memberId` — Removes member or rejects application.

### 5.3 Division Squads / Teams
- **GET** `/organizations/:id/teams` — Lists competitive squads.
- **POST** `/organizations/:id/teams` — Creates team and assigns team captain.
- **POST** `/organizations/teams/:teamId/members` — Adds racer to team roster.

---

## 6. AI & Intelligent Training (`/ai`)

### 6.1 Personalized AI Coaching
- **POST** `/ai/coaching` — Analyzes past match history and returns diagnostic breakdown, recommendations, and drills.
- **POST** `/ai/weaknesses` — Identifies ergonomic keyboard weaknesses and custom finger placement drills.
- **GET** `/ai/practice-plan?level=1&avgWpm=60` — Generates structured 7-day training plan.
- **POST** `/ai/generate-passage` — Generates difficulty-tailored typing passages (with graceful offline fallback).

---

## 7. Super Admin & Platform Oversight (`/users/admin`)

### 7.1 Player Directory & Scoped RBAC
- **GET** `/users/admin/all?search=&role=&status=&page=1&limit=50` — Paginated racer directory.
- **PATCH** `/users/admin/:id/status` — Updates user status (`ACTIVE`, `SUSPENDED`, `BANNED`).
- **PATCH** `/users/admin/:id/roles` — Assigns scoped roles (`SUPER_ADMIN`, `PLATFORM_MODERATOR`, `ORGANIZATION_ADMIN`, `COMPETITION_ADMIN`, `PLAYER`).
