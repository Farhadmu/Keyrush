# Security Guidelines & Anti-Cheat Architecture
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

---

## 1. Authentication & Session Security

1. **Password Hashing:** Argon2id with memory cost 65536 KiB, time cost 3, parallelism 4.
2. **Token Security:**
   - Short-lived Access Tokens (15m expiry).
   - Long-lived Refresh Tokens (7d expiry) stored exclusively in `HTTPOnly; Secure; SameSite=Strict` cookies.
   - Refresh Token Rotation with automatic revocation of all child sessions upon detection of token reuse.
3. **Multiplayer Authentication:**
   - WebSocket handshakes check JWT integrity and user active status.
   - Guest accounts are categorically rejected at the handshake layer (`AuthenticationException: Guests cannot access multiplayer`).

---

## 2. Server-Authoritative Anti-Cheat

### 2.1 Cadence & Biomechanical Limits
- Human typing bursts rarely exceed 220 WPM across multi-sentence paragraphs.
- Minimum inter-keystroke interval allowed: 35 milliseconds.
- Any client reporting $> 250\text{ WPM}$ or $< 20\text{ms}$ sustained keystroke variance is flagged for `ANOMALOUS_CADENCE`.

### 2.2 Replay & Batch Tampering Prevention
- Clients send sequential incremental indices ($0 \to 1 \to 2 \dots$).
- Skipping indices or providing retroactive corrections after a server passage milestone is discarded.

### 2.3 Automated Flagging vs. Immediate Ban
- Algorithmic flags annotate the `raceResults.metrics` record with `flaggedForReview: true`.
- Matches with flagged players display an "Under Review" banner in official tournaments rather than crashing the race room for other competitors.
- Platform and Competition Admins review telemetry graphs to finalize bans or score recalculation.

---

## 3. Data Isolation & Multi-Tenancy

- **No Horizontal Privilege Escalation:** Organization Admins querying `/organizations/:id/...` must have their ID validated against the authenticated user's `organizationId`.
- **MongoDB Injection Prevention:** All queries use parameterized Mongoose schemas with strict type casting and validation pipes (`class-validator`).
- **No Keystroke Persistence:** Individual keystrokes are NEVER stored in MongoDB to prevent PII/keystroke-logging liabilities and save database I/O.
