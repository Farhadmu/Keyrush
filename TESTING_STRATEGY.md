# Testing Strategy & Boundary Verification
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

---

## 1. Quality Objectives

Every critical game rule specified in the Master Prompt must have dedicated automated test suites covering edge cases and boundary conditions.

---

## 2. Mandatory Boundary Tests

### 2.1 Multiplayer Room Capacity (Rule 3.1)
- **Test MP-01 (1 Player):** Room with 1 player cannot transition from `WAITING` to `COUNTDOWN` or `IN_PROGRESS`.
- **Test MP-02 (2 Players):** Room with 2 players can transition to `COUNTDOWN` and start race successfully.
- **Test MP-03 (7 Players):** Room accepts up to 7 players and functions correctly.
- **Test MP-04 (8th Player):** 8th player attempting to join must receive error `ROOM_FULL_MAX_7_PLAYERS`.
- **Test MP-05 (Guest Attempt):** Unauthenticated/Guest user attempting to join multiplayer socket or REST endpoint is rejected with `401/403 UNAUTHORIZED`.
- **Test MP-06 (Duplicate Entry):** Same authenticated user ID attempting to occupy two slots in one room is rejected with `ALREADY_IN_ROOM`.

### 2.2 Event Participant Limits (Rule 3.2)
- **Test EV-01 (19 Participants):** Event with 19 registrants at deadline cannot start officially. Must alert organizer.
- **Test EV-02 (20 Participants):** Event with exactly 20 registrants successfully closes registration and generates heats.
- **Test EV-03 (300 Participants):** Event allows up to 300 confirmed registrants.
- **Test EV-04 (301st Participant):** 301st registration request is rejected with `EVENT_MAX_CAPACITY_300`.
- **Test EV-05 (Heat Partitioning):** Event with 20 to 300 participants is automatically divided into heats where EVERY heat has between 2 and 7 racers ($2 \le |Heat| \le 7$). Never creates a 1-player heat.

---

## 3. Test Suites & Commands

### Backend Unit & Integration Tests (Jest)
```bash
cd backend
npm run test
```
Target test files:
- `backend/test/multiplayer-limits.spec.ts`
- `backend/test/competition-limits.spec.ts`
- `backend/test/typing-calculations.spec.ts`
- `backend/test/heat-scheduler.spec.ts`

### Frontend Unit & Component Tests
```bash
cd frontend
npm run test
```
Testing:
- WPM calculation and IME composition handlers.
- Room lobby UI state bindings.
- Leaderboard rendering.
