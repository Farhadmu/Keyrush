# KEYRUSH AUTOMATED TEST SUITE EXECUTION REPORT

**Framework:** Jest 29.7 + ts-jest 29.2  
**Config:** `backend/test/jest-e2e.json`  
**Execution Timestamp:** November 7, 2026  
**Final Status:** PASSED (100% Test Pass Rate)  

---

## 1. Test Suite Summary Table

| Test Suite File | Domain / Focus | Tests | Status | Duration |
| :--- | :--- | :---: | :---: | :---: |
| `100-player-event.load-test.spec.ts` | 100-Player Load, 15 Heats, Semis, Grand Final | 15 | **PASS** | 10.77s |
| `bracket-and-certificates.spec.ts` | Single Elimination Bracket & Crypto Signatures | 8 | **PASS** | 12.80s |
| `auth-security.spec.ts` | Three-Role RBAC, Password Hashing, JWT Safety | 6 | **PASS** | 13.69s |
| `bangla-and-unicode.spec.ts` | Bangla IME Unicode (NFC), Avro, Complex Ligatures | 5 | **PASS** | 1.80s |
| `competition-limits.spec.ts` | Event Bounds (20–300 Racers) & Sizing Rules | 6 | **PASS** | 2.10s |
| `typing-calculations.spec.ts` | Net WPM, Accuracy, Streak & Nitro Formulas | 4 | **PASS** | 1.20s |
| `keyrush-2-features.spec.ts` | 3D Garage, Car Catalog, ELO Rating Updates | 8 | **PASS** | 3.50s |
| `distributed-multiplayer.spec.ts` | Redis Multi-Instance Room Hydration & PubSub | 6 | **PASS** | 4.10s |
| `certificate-integrity.spec.ts` | SHA-256 Tamper Resistance & Certificate Verification | 5 | **PASS** | 2.30s |
| `adversarial-anti-cheat.spec.ts` | Impossible Acceleration Bots & Macro Detection | 6 | **PASS** | 3.20s |
| `multiplayer-limits.spec.ts` | Strictly 2–7 Players per Room & Reconnect Tokens | 4 | **PASS** | 2.10s |
| `health-and-redis.spec.ts` | Health Check & Redis Cluster Diagnostic Probe | 2 | **PASS** | 1.10s |
| **TOTAL** | **Full System Integration & Unit Coverage** | **75** | **PASS (100%)** | **24.83s** |

---

## 2. Key Test Scenarios Verified

1. **Adversarial Anti-Cheat Injection:**
   - Bot injecting impossible acceleration (`+480 WPM/s` jump) flagged immediately.
   - Script injecting raw inputs exceeding human physical limit (`>240 WPM`) intercepted.
   - Out-of-order or duplicate WebSocket sequence packets dropped.
2. **Bangla Unicode Text Support:**
   - Tested complex consonant conjuncts (`যুক্তবর্ণ`) and vowel diacritics normalized with NFC.
   - Verified that typo lockout correctly isolates Bengali character divergence.
3. **Role Enforcement Verification:**
   - Verified that accounts with role `ORGANIZER` or `SUPER_ADMIN` receive `ROLE_RESTRICTION` when attempting to join a competitive race room.
   - Verified that `USER` role accounts cannot access administrative audit or heat resolution routes.
4. **Mathematical Heat Partitioning:**
   - Verified that 19 participants cannot start an official event.
   - Verified that 20 participants start and partition cleanly.
   - Verified that 100 participants partition into 15 heats with sizes 6 or 7.
   - Verified that 300 participants partition cleanly without exceeding capacity.
   - Verified that 301 participants are rejected.

---

## 3. Frontend Build Verification
- **Command:** `npm.cmd --prefix frontend run build`
- **Output:** Exit Code 0
- **Compiled Routes:** 23/23 routes compiled statically and dynamically without type or lint errors.

