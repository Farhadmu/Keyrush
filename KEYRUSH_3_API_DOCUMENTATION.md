# KEYRUSH 3.0 — REST & WEBSOCKET API SPECIFICATION

## 1. Authentication & Session Management

All authenticated endpoints require a Bearer token in the `Authorization` header:
`Authorization: Bearer <jwt_access_token>`

### Endpoints
- `POST /api/auth/register` — Register a new racer account (Assigns canonical `USER` role).
- `POST /api/auth/login` — Authenticate credentials; returns access & refresh tokens.
- `POST /api/auth/refresh` — Refresh expired access token with valid refresh cookie.
- `GET /api/auth/me` — Retrieve current authenticated user profile, canonical role, and stats.

---

## 2. Tournaments & Esports Circuit (`/api/competitions`)

- `GET /api/competitions` — List all active and upcoming tournaments.
- `POST /api/competitions` — Create a tournament (Requires `ORGANIZER` or `SUPER_ADMIN`).
  - **Payload:**
    ```json
    {
      "title": "National Inter-Varsity Typing Cup 2026",
      "organizationId": "65fc2b...",
      "format": "SINGLE_ELIMINATION",
      "maxParticipants": 64,
      "language": "EN",
      "startTime": "2026-12-01T10:00:00.000Z"
    }
    ```
- `POST /api/competitions/:id/register` — Register current player for tournament (Requires `USER` role).
  - Validation: Clamped to `maxParticipants` (max 300).
- `POST /api/competitions/:id/heats` — Generate tournament heats (Requires organizer ownership).
  - Enforces minimum 20 registered players.
  - Slices registered players into heats of 2 to 7 racers (0 single-player heats).
- `GET /api/competitions/:id/bracket` — Fetch live elimination bracket tree.

---

## 3. Real-Time Multiplayer Gateway (Socket.IO)

- **Namespace:** `/`
- **Handshake Auth:** `{ auth: { token: "Bearer ..." } }`

### Client Events Emitted
- `race:join` — Join matchmaking room or specific tournament heat.
- `race:progress` — Real-time telemetry broadcast:
  - `{ progressPercent: number, currentWpm: number, accuracy: number, timestamp: number }`
- `race:finish` — Notify finish line crossed with client timestamp.

### Server Events Broadcast
- `race:countdown` — Pre-race synchronization (3, 2, 1, GO!).
- `race:update` — Synchronized racer positions at 60Hz.
- `race:quarantine` — High-severity anti-cheat alert if keystroke entropy exceeds 0.98 or speed exceeds 220 WPM.
- `race:complete` — Official server-authoritative race result & ELO rating adjustments.

---

## 4. Super Admin Management (`/api/admin`)

- `GET /api/admin/users` — Paginated directory of platform users with role and status filtering.
- `PATCH /api/admin/users/:id/status` — Suspend or reactivate user account.
- `PATCH /api/admin/users/:id/role` — Update canonical user roles (Audit logged).
- `PATCH /api/admin/organizations/:id/verify` — Toggle organization verified partner status.
- `PATCH /api/admin/organizations/:id/status` — Suspend or reinstate organization.
- `GET /api/admin/audit-logs` — Immutable audit trail of administrative events.

