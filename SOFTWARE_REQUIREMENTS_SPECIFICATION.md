# Software Requirements Specification (SRS)
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform
**Version:** 1.0.0-PROD  
**Status:** Approved Architectural Baseline  

---

## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements for KEYRUSH, a high-performance web platform combining professional typing speed assessment with real-time 2.5D esports car racing. The system supports international individual players, educational institutions (schools, colleges, universities), programming communities, and esports organizers.

### 1.2 Scope
KEYRUSH encompasses:
- Typing Practice Engine supporting English and Bangla (with full IME/Unicode composition handling).
- 2D/2.5D Racing Game visualizer built with Phaser 3 (Canvas/WebGL).
- Real-time Multiplayer Racing Engine restricted strictly to 2–7 authenticated players per room.
- Large-Scale Event & Tournament Engine accommodating 20–300 registered participants subdivided into balanced heats of 2–7 players.
- Multi-Tenant Organization Management for academic and community institutions.
- Multi-Tier Role-Based Access Control (RBAC).
- Real-time Leaderboards, Analytics, Anti-Cheat, and Verifiable Digital Certificates.

---

## 2. Overall Description

### 2.1 Product Perspective
KEYRUSH is built as a decoupled monorepo:
- **Client Application (`/frontend`)**: Next.js App Router (React/TypeScript), Tailwind CSS, Phaser 3, Socket.IO Client.
- **Server Application (`/backend`)**: NestJS (TypeScript), Mongoose/MongoDB, Redis-backed Socket.IO WebSocket Gateway.

### 2.2 User Classes and Characteristics
1. **GUEST**: Unauthenticated visitor. May practice in sandbox mode and view public leaderboards. Strictly barred from live multiplayer and official tournaments.
2. **PLAYER**: Authenticated user. Joins public/private multiplayer rooms, enters tournaments, customizes car aesthetics, tracks detailed WPM/accuracy telemetry.
3. **TEAM_CAPTAIN**: Player with team management privileges (invitations, team lineup configuration).
4. **ORGANIZATION_ADMIN**: Manages institution profile (universities, colleges, clubs), invites members, hosts branded tournaments.
5. **ORGANIZATION_MODERATOR**: Assists Organization Admin in vetting membership and running heats.
6. **COMPETITION_ADMIN**: Configures event parameters, passages, brackets, rules, and heat schedules.
7. **PLATFORM_MODERATOR**: Reviews anti-cheat alerts, player reports, and user disputes.
8. **SUPER_ADMIN**: Full system governance, global analytics, audit logs, and infrastructure controls.

---

## 3. Specific Requirements & Absolute Constraints

### 3.1 Absolute Game Rules (Non-Negotiable)

#### 3.1.1 Multiplayer Room Capacity Limits (R-MP-01)
- **Minimum Players:** Exactly 2 registered players. A race must NEVER start with fewer than 2 players.
- **Maximum Players:** Exactly 7 registered players. An 8th player must be definitively rejected with `ROOM_CAPACITY_EXCEEDED`.
- **Authentication Enforcement:** Only authenticated accounts with a valid JWT can enter room lobbies. Guests attempting entry must receive `UNAUTHORIZED_GUEST_ACCESS`.
- **Single-Room Constraint:** A player ID cannot occupy multiple slots in the same room or participate simultaneously in two active races.
- **Server Authority:** All countdowns, positions, speeds, and race completions are evaluated exclusively on the server.

#### 3.1.2 Official Event Participant Limits (R-EV-01)
- **Minimum Participants:** Exactly 20 confirmed registrants. Events with 1–19 registrants at the registration deadline must NOT start; organizers must be automatically alerted for rescheduling or cancellation.
- **Maximum Participants:** Exactly 300 confirmed registrants. The 301st registration request must be rejected atomically.
- **Heat Division Architecture:** An event must NEVER place all 20–300 participants in a single race room. Heats must be generated automatically with 2–7 players per heat.
- **Atomic Registration:** Registration capacity checks must be atomic (MongoDB transactions or atomic increments) to prevent race conditions during high concurrency.

---

## 4. System Features & Functional Requirements

### 4.1 Authentication & Security (F-AUTH)
- **F-AUTH-01**: User registration with unique username, email, and Argon2id password hashing.
- **F-AUTH-02**: Refresh token rotation with HTTPOnly, Secure, SameSite cookies.
- **F-AUTH-03**: Guest session isolation; unauthenticated users cannot emit multiplayer socket messages.

### 4.2 Typing Mechanics (F-TYPE)
- **F-TYPE-01**: Standard 5-keystroke formula for Raw and Net WPM:
  $$\text{Raw WPM} = \frac{\text{Total Typed Characters} / 5}{\text{Elapsed Minutes}}$$
  $$\text{Net WPM} = \frac{\text{Correct Characters} / 5}{\text{Elapsed Minutes}}$$
  $$\text{Accuracy \%} = \frac{\text{Correct Characters}}{\text{Total Typed Characters}} \times 100$$
- **F-TYPE-02**: Dual-Language Support: English and Bangla.
- **F-TYPE-03**: IME Composition Support: In-progress composition characters do not trigger error strikes until committed.

### 4.3 Racing Physics Engine (F-RACE)
- **F-RACE-01**: Vehicle speed calculated via:
  $$\text{Effective WPM} = \text{Net WPM} \times \left(\frac{\text{Accuracy}}{100}\right)^2$$
  $$\text{Speed} = \text{BaseSpeed} + (\text{Effective WPM} \times \text{Multiplier})$$
- **F-RACE-02**: Streak and Nitro: Reaching 25 consecutive correct characters triggers Nitro Boost (+25% speed for 3 seconds).
- **F-RACE-03**: Error Penalty: Each error momentarily applies engine braking (-15% speed for 1 second).

### 4.4 Automated Heat Scheduler (F-HEAT)
- **F-HEAT-01**: Automatically balances $N$ participants ($20 \le N \le 300$) across $K$ heats such that for every heat $H_i$:
  $$2 \le |H_i| \le 7$$
- **F-HEAT-02**: Elimination & Advancement: Top $X$ racers per heat advance to the next tournament stage (Knockout/Semifinal/Final).

---

## 5. Non-Functional Requirements

- **Latency:** Server WebSocket processing latency < 50ms per state tick.
- **Throughput:** Capable of broadcasting 10Hz state updates to active race rooms.
- **Reliability:** Graceful reconnection within a 15-second grace period for disconnected racers.
- **Accessibility:** WCAG 2.1 AA compliant typography, contrast ratios, and keyboard navigation.
