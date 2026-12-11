# KEYRUSH — CRITICAL PLATFORM AUDIT REPORT
**Document Version:** 1.0.0  
**Audit Date:** 2026-11-06T07:16:00+06:00  
**Target Architecture:** NestJS 10 (Backend) + Next.js 15.5 App Router (Frontend)  
**Status:** Pre-Remediation Baseline

---

## 1. Audit Methodology & Scope
This audit encompasses the full source tree of KEYRUSH across security, session lifecycle, multiplayer telemetry anti-cheat, distributed state, tournament brackets, database integrity, and multilingual typing mechanics.

All identified vulnerabilities and design issues are categorized according to severity:
- **CRITICAL:** High risk of cheating, data breach, unauthorized privilege escalation, or multi-instance race desync.
- **HIGH:** Architecture violations, hardcoded fallback secrets, capacity race conditions, or participant truncation.
- **MEDIUM:** Incomplete cryptographic contracts, unverified origins, or missing composition safeguards.
- **LOW:** Observability gaps, labeling inaccuracies, or missing edge-case validations.

---

## 2. Comprehensive Issue Matrix

| ID | Phase / Domain | Severity | Affected File(s) | Root Cause | Proposed Fix | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Phase A (Auth) | **HIGH** | `backend/src/auth/auth.service.ts`<br>`backend/src/auth/strategies/jwt.strategy.ts`<br>`backend/src/auth/auth.module.ts`<br>`backend/src/multiplayer/multiplayer.gateway.ts` | Insecure hardcoded fallback secrets (`'keyrush_jwt_secret_dev_key_2026'`, etc.) allowed application to boot in production with zero environment secrets. | Remove all production fallbacks. Implement fail-fast startup validator in `main.ts` requiring >= 32 char secrets when `NODE_ENV === 'production'`. | Test boot with missing `JWT_SECRET` in prod mode (must terminate immediately). |
| **SEC-02** | Phase A (Auth) | **HIGH** | `backend/src/auth/auth.service.ts`<br>`backend/src/users/schemas/user.schema.ts` | TOTP 2FA secret stored in plaintext hex in database; exposed during setup without encryption at rest. | Encrypt TOTP secrets at rest with AES-256-GCM. Never return plaintext secret on verification queries. | Unit test verifying DB document contains ciphertext & IV, while decryption verifies valid TOTP tokens. |
| **SEC-03** | Phase A (RBAC) | **HIGH** | `backend/src/competitions/competitions.controller.ts`<br>`backend/src/organizations/organizations.controller.ts` | Sensitive mutations (`generateBracket`, `updateMatchScore`, `issueCertificates`, `addTeamMember`) only checked for valid JWT without verifying ownership or admin roles. | Enforce competition ownership check, organization admin role, or `SUPER_ADMIN` check on all mutation routes. | Test unauthorized player attempting bracket generation and match score updates (returns 403 Forbidden). |
| **AC-01** | Phase B (Anti-Cheat)| **CRITICAL** | `backend/src/multiplayer/multiplayer.gateway.ts`<br>`backend/src/multiplayer/room.manager.ts`<br>`frontend/src/features/typing/TypingEngine.tsx` | Gateway and room manager trust client-sent `typedIndex`, `errorCount`, and `rawInputCount`. Cheating clients can inject arbitrary progress and 100% accuracy. | Switch protocol to validated input batches: client streams actual typed text buffer, sequence numbers, and client timestamps. Server compares buffer to official passage, computing correct/incorrect chars, WPM, and progress. | Adversarial test suite attempting forged WPM, false completion, duplicate packets, and out-of-order packets. |
| **DIST-01** | Phase C (Multiplayer)| **CRITICAL** | `backend/src/multiplayer/room.manager.ts`<br>`backend/src/common/redis/redis.service.ts` | Room and participant states stored in in-memory Maps (`this.rooms = new Map()`). Multi-instance scaling causes split-brain state. Redis service silently falls back to in-memory mode in production. | In production, require Redis and fail startup if unavailable. Store room state, active player allocations, and slot reservations in Redis (`keyrush:room:${id}`, `keyrush:user_room:${id}`). | Two-instance test sharing Redis room state, verifying slot capacity and lock acquisition. |
| **DIST-02** | Phase C (Multiplayer)| **MEDIUM** | `backend/src/multiplayer/multiplayer.gateway.ts` | WebSocket Gateway CORS allows all origins (`callback(null, true)`). | Harmonize WebSocket CORS origin verification with HTTP origin policy (`CORS_ORIGIN`). | Test socket connection from unauthorized origin rejected during handshake. |
| **TRN-01** | Phase D (Tournaments)| **HIGH** | `backend/src/competitions/competitions.service.ts` | 300-participant bracket truncation: `bracketSize` hardcoded to max 256, silently ignoring participants 257–300. | Expand single-elimination bracket generator to 512 slots with standard power-of-2 BYE distribution for 129–300 participants. | Test bracket generation with 300 confirmed participants; verify all 300 receive matches or seeds without truncation. |
| **TRN-02** | Phase D (Registration)| **HIGH** | `backend/src/competitions/competitions.service.ts`<br>`backend/src/competitions/schemas/registration.schema.ts` | Non-atomic registration counter increments (`comp.currentParticipantCount += 1`). High-concurrency race condition allows overbooking past 300 capacity. | Use atomic `findOneAndUpdate({ _id, currentParticipantCount: { $lt: max } }, { $inc: { currentParticipantCount: 1 } })` and unique compound index `{ competitionId: 1, userId: 1 }`. | Test 50 concurrent registration attempts at capacity boundary 300. |
| **CERT-01** | Phase E (Certificates)| **MEDIUM** | `backend/src/competitions/competitions.service.ts` | Plain SHA-256 hash mislabeled as digital signature; certificate WPM and accuracy metrics hardcoded instead of derived from actual match results. | Implement true cryptographic signing using HMAC-SHA256 with a protected secret (or asymmetric Ed25519 keypair). Populate metrics from persisted match/race results. | Tamper detection tests: modified payload must fail verification, revoked cert must return revoked status. |
| **DB-01** | Phase F (Database) | **LOW** | `backend/src/competitions/competitions.service.ts`<br>`backend/src/typing/typing.service.ts` | Default seed data generated on application boot regardless of environment. | Disable fixture seed generation when `NODE_ENV === 'production'`. Clearly label development fixtures. | Verify that production environment skips automatic demo fixtures. |
| **IME-01** | Phase G (Bangla/IME) | **MEDIUM** | `frontend/src/features/typing/TypingEngine.tsx`<br>`backend/src/typing/typing.service.ts` | Intermediate IME composition events could prematurely count raw inputs before composition end. | Buffer composition updates during `isComposing` state; commit characters only on `compositionend`. Ensure Unicode NFC normalization on client and server. | Bangla test suite verifying যুক্তাক্ষর, kar/diacritics, and IME sequence without premature error scoring. |
| **AI-01** | Phase H (AI Engine) | **LOW** | `backend/src/common/ai/ai.service.ts` | Heuristic engine hardcoded as AI; no clear provider abstraction or honest labeling of mathematical heuristics. | Add provider abstraction (supporting OpenAI/Gemini if API key configured) and explicitly label heuristic output as `DETERMINISTIC_HEURISTIC_FALLBACK` when unconfigured. | Test provider fallback and label verification. |

---

## 3. Remediation Strategy & Priority Sequence
1. **Remediation Order:**
   - **Step 1:** Environment fail-fast validator & Production secret hardening (SEC-01).
   - **Step 2:** AES-256-GCM encryption for TOTP secrets & Scoped RBAC checks on mutations (SEC-02, SEC-03).
   - **Step 3:** Server-authoritative anti-cheat telemetry protocol (AC-01).
   - **Step 4:** Distributed Redis room state & strict WebSocket origin validation (DIST-01, DIST-02).
   - **Step 5:** Concurrency-safe event registration & 300-racer bracket generation (TRN-01, TRN-02).
   - **Step 6:** Cryptographically signed certificates & real persisted metrics (CERT-01).
   - **Step 7:** Demo data guard & database index hardening (DB-01).
   - **Step 8:** Bangla IME composition stabilization (IME-01).
   - **Step 9:** AI provider abstraction and honest labeling (AI-01).
   - **Step 10:** Automated verification test suites and production build confirmation.

