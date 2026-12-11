# KEYRUSH — PRODUCTION READINESS CHECKLIST
**Document Version:** 1.0.0  
**Updated:** 2026-11-06T07:16:00+06:00  
**Target Environments:** Railway, Netlify, Docker Compose, Linux/Node 20+

---

## 1. Secrets, Environment & Startup Validation
- [ ] **SEC-ENV-01:** Fail-fast environment validation on application bootstrap.
- [ ] **SEC-ENV-02:** Strict `JWT_SECRET` (>= 32 chars) enforcement in production.
- [ ] **SEC-ENV-03:** Strict `JWT_REFRESH_SECRET` (>= 32 chars) enforcement in production.
- [ ] **SEC-ENV-04:** `MONGODB_URI` presence and connection check.
- [ ] **SEC-ENV-05:** `REDIS_URL` or `REDIS_HOST` required in production (no silent fallback).
- [ ] **SEC-ENV-06:** Zero hardcoded fallback secrets in production builds.

## 2. Authentication & Session Security (Phase A)
- [ ] **AUTH-01:** Argon2id hashing used for all new registrations and password resets.
- [ ] **AUTH-02:** Transparent migration of legacy scrypt hashes to Argon2id upon successful login.
- [ ] **AUTH-03:** Passwords and password hashes never logged or exposed in API responses.
- [ ] **AUTH-04:** Account lockout protection after 5 consecutive failed login attempts (15-minute lock).
- [ ] **AUTH-05:** Refresh token rotation with SHA-256 token hashing and session record persistence.
- [ ] **AUTH-06:** Refresh token reuse detection triggers immediate revocation of entire token family.
- [ ] **AUTH-07:** Single-session logout (`POST /auth/logout`) and global logout (`POST /auth/logout-all`).
- [ ] **AUTH-08:** Secure password reset workflow with 1-hour expiration and session invalidation.
- [ ] **AUTH-09:** TOTP 2FA secret encrypted at rest using AES-256-GCM.
- [ ] **AUTH-10:** Re-authentication (password verification) required before disabling 2FA.
- [ ] **AUTH-11:** HTTPOnly, Secure, SameSite cookies used in production alongside Bearer header support.

## 3. Scoped RBAC & Resource Ownership (Phase A)
- [ ] **RBAC-01:** Scoped roles: `GUEST`, `PLAYER`, `TEAM_CAPTAIN`, `ORGANIZATION_ADMIN`, `ORGANIZATION_MODERATOR`, `COMPETITION_ADMIN`, `PLATFORM_MODERATOR`, `SUPER_ADMIN`.
- [ ] **RBAC-02:** Competition bracket generation restricted to competition creator, `COMPETITION_ADMIN`, or `SUPER_ADMIN`.
- [ ] **RBAC-03:** Match score updates restricted to assigned competition organizers or `SUPER_ADMIN`.
- [ ] **RBAC-04:** Certificate issuance restricted to competition organizers or `SUPER_ADMIN`.
- [ ] **RBAC-05:** Organization team creation and member approvals restricted to organization administrators.

## 4. Server-Authoritative Anti-Cheat (Phase B)
- [ ] **AC-01:** Client sends validated typed character buffers with sequence numbers and timestamps.
- [ ] **AC-02:** Server owns official passage text and independently matches character buffers.
- [ ] **AC-03:** Correct characters, incorrect characters, raw WPM, net WPM, accuracy, streak, and progress calculated server-side.
- [ ] **AC-04:** Replayed sequence numbers, duplicate packets, and out-of-order batches rejected.
- [ ] **AC-05:** Maximum physically plausible speed checks (> 240 WPM flagged) and impossible acceleration checks (> 45 WPM/sec flagged).
- [ ] **AC-06:** Suspicious telemetry flagged for human moderation review without automatic permanent ban.
- [ ] **AC-07:** Adversarial tests verify rejection of forged WPM, fake progress, and forged completion.

## 5. Distributed Multiplayer & Redis (Phase C)
- [ ] **DIST-01:** Redis required in production mode; fail-fast if Redis cluster is unreachable.
- [ ] **DIST-02:** Distributed active player locks (`SET keyrush:lock:user:${userId} NX EX 600`).
- [ ] **DIST-03:** Shared room state and slot reservations stored in Redis (`keyrush:room:${roomId}`).
- [ ] **DIST-04:** Strictly enforce 2–7 racer limits per room (reject 8th player, minimum 2 to race).
- [ ] **DIST-05:** Block guest accounts from multiplayer race rooms.
- [ ] **DIST-06:** 15-second disconnect grace period with secure `reconnectToken`.
- [ ] **DIST-07:** Disconnect and reconnect preserve player slot without duplicate entry.
- [ ] **DIST-08:** Spectator mode allows viewing without consuming racer slots.
- [ ] **DIST-09:** Race completion and telemetry persisted exactly once to MongoDB.
- [ ] **DIST-10:** WebSocket CORS origin policy matches HTTP CORS whitelist.

## 6. Event Registration & Tournament Engine (Phase D)
- [ ] **EVT-01:** Concurrency-safe event registration using atomic database increments.
- [ ] **EVT-02:** Strictly enforce Minimum 20 confirmed participants before official event execution.
- [ ] **EVT-03:** Strictly enforce Maximum 300 confirmed participants (reject 301st registrant).
- [ ] **EVT-04:** Unique compound index `{ competitionId: 1, userId: 1 }` prevents duplicate registrations.
- [ ] **EVT-05:** Automated heats partition racers into 2–7 racer heats (no single-player heats).
- [ ] **EVT-06:** Single-elimination tournament bracket generator supports up to 300 participants without 256-slot truncation (512 power-of-2 tree).
- [ ] **EVT-07:** Correct seeding, BYE allocation, match scheduling, and winner progression.

## 7. Cryptographic Results & Certificates (Phase E)
- [ ] **CERT-01:** True cryptographic digital signature (HMAC-SHA256 with server key or Ed25519) on all issued certificates.
- [ ] **CERT-02:** Certificate metrics (WPM, accuracy, rank) derived from real persisted competition results.
- [ ] **CERT-03:** Public verification endpoint (`/certificates/[certificateId]`) validates cryptographic integrity.
- [ ] **CERT-04:** Tamper detection test verifies modified payloads fail verification.
- [ ] **CERT-05:** Revocation workflow with status flag.

## 8. Database Integrity & Demo Data (Phase F)
- [ ] **DB-01:** Automatic fixture/demo seed generation disabled when `NODE_ENV === 'production'`.
- [ ] **DB-02:** Unique indexes for user identity, sessions, registrations, and certificates.
- [ ] **DB-03:** Pagination and query limits on all listing endpoints.
- [ ] **DB-04:** Idempotent result persistence to prevent duplicate records.

## 9. Bangla Typing & Unicode Engine (Phase G)
- [ ] **IME-01:** Unicode NFC normalization on both client and server.
- [ ] **IME-02:** `compositionstart`, `compositionupdate`, `compositionend` events handled correctly without counting intermediate IME keystrokes as errors.
- [ ] **IME-03:** Support for complex ligatures (যুক্তাক্ষর), diacritics (কার), and punctuation.

## 10. AI Features & Graceful Degradation (Phase H)
- [ ] **AI-01:** Deterministic mathematical fallback clearly labeled when external LLM credentials are unconfigured.
- [ ] **AI-02:** Timeouts, retries, and error handling for external provider calls.
- [ ] **AI-03:** Core typing, multiplayer racing, and tournaments operate 100% independently of AI availability.

## 11. Frontend Integration & Usability (Phase I)
- [ ] **FE-01:** Zero dead buttons, broken links, or placeholder alerts.
- [ ] **FE-02:** Dynamic data on all pages connected to real backend endpoints.
- [ ] **FE-03:** Phaser 3 game engine renders 2–7 racing lanes, nitro effects, and podium.
- [ ] **FE-04:** Cookie-based and Bearer token authentication synchronized cleanly.

## 12. Production Ops & Verification (Phases J & K)
- [ ] **OPS-01:** Multi-stage production Dockerfiles for backend and frontend.
- [ ] **OPS-02:** Root `docker-compose.yml` with health checks for Mongo, Redis, Backend, Frontend.
- [ ] **OPS-03:** All unit, integration, and adversarial test suites pass (`npm test`).
- [ ] **OPS-04:** Clean compilation (`nest build` and `next build`).

