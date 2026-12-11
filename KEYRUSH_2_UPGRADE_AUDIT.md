# KEYRUSH 2.0 — Master Upgrade Audit Report
**Classification:** System Architecture, Security & Gaming Engineering  
**Version:** 2.0 Baseline  
**Date:** 2026-11-06  
**Auditors:** Principal Software Architect, Senior Full-Stack Engineer, 3D Game Developer, Multiplayer Systems Engineer, Security Architect  

---

## Executive Summary

This audit establishes the definitive baseline of the **KEYRUSH** codebase prior to implementing the **KEYRUSH 2.0 Global 3D Typing Esports Platform** upgrade.

The existing platform is healthy, stable, and secure:
- **Backend:** NestJS 10, TypeScript, MongoDB 7, Redis 7, Socket.IO, Argon2id, AES-256-GCM 2FA, server-authoritative anti-cheat, 512-bracket tournament generator, HMAC-SHA256 keyed MAC certificates, and fail-fast environment validator. All 10 test suites and 49 tests pass cleanly.
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Socket.IO client, and TypingEngine with Bangla Unicode NFC and IME composition buffering. All 20 production routes compile with zero errors.
- **Git State:** Synchronized with remote repositories (`keyrush-backend` at `7b64ffc`, `keyrush-frontend` at `7d63134`).

However, the current platform presents a 2D/2.5D presentation layer (`RacingCanvas.tsx` and a basic `PhaserArena.tsx` canvas), lacks an interactive 3D garage and 3D tracks, requires role consolidation into three clean tiers (`USER`, `ORGANIZER`, `SUPER_ADMIN`), needs a formalized ELO and ranked matchmaking engine, and requires battle pass/XP progression systems.

This audit details the exact current capabilities, architectural gaps, and the upgrade strategy to transform KEYRUSH into a world-class 3D typing esports platform.

---

## 1. Existing System Baseline & Verification

### 1.1 Backend Service (`/backend`)
- **Framework:** NestJS 10.4.15 with Express platform and Socket.IO 4.8.1 adapter.
- **Data Persistence:** MongoDB 7.0 via Mongoose 8.9.2, wired with replica-set support and fail-fast validation.
- **Distributed State & Concurrency:** Redis 7.2 (ioredis 5.4.2) with distributed mutex locks (`SET NX PX`), room serialization (`keyrush:room:${roomId}`), active room registry (`keyrush:active_rooms`), and user presence locks (`keyrush:lock:user:${userId}`).
- **Cryptography & Security:**
  - Password Hashing: Argon2id (`@node-rs/argon2`) with transparent legacy scrypt/bcrypt on-login migration.
  - Session Security: Short-lived access tokens (15m), rotating refresh tokens (7d) stored as SHA-256 hashes, and automatic session family revocation on reuse detection.
  - Two-Factor Authentication: Speakeasy TOTP encrypted at rest using AES-256-GCM (`iv:authTag:ciphertext`).
  - Certificates: Keyed Message Authentication Codes (HMAC-SHA256) verifying `certId|compId|userId|rank|wpm|accuracy`.
  - Anti-Cheat: 100% server-authoritative character stream validation (`textBuffer` compared against official passage, monotonic packet sequencing, cadence and acceleration anomaly detection).
- **Test Baseline:** 10 of 10 test suites passing (49 tests total, runtime 27.5s):
  - `bracket-and-certificates.spec.ts` (PASS)
  - `distributed-multiplayer.spec.ts` (PASS)
  - `adversarial-anti-cheat.spec.ts` (PASS)
  - `certificate-integrity.spec.ts` (PASS)
  - `auth-security.spec.ts` (PASS)
  - `multiplayer-limits.spec.ts` (PASS)
  - `health-and-redis.spec.ts` (PASS)
  - `bangla-and-unicode.spec.ts` (PASS)
  - `competition-limits.spec.ts` (PASS)
  - `typing-calculations.spec.ts` (PASS)

### 1.2 Frontend Service (`/frontend`)
- **Framework:** Next.js 15.1.0 with React 19.0.0 and TypeScript 5.7.2.
- **Styling:** Tailwind CSS 3.4.16 with Lucide React icons, Framer Motion, and JetBrains Mono typography.
- **Typing Engine:** `TypingEngine.tsx` with Unicode NFC normalization, Bangla conjuncts (`যুক্তবর্ণ`), and IME composition event buffering (`isComposing`).
- **Production Route Audit (20 Routes):**
  - `/` — Landing page with esports hero, live features, stats.
  - `/login`, `/register` — Authentication forms with TOTP challenge.
  - `/forgot-password`, `/reset-password` — Password recovery workflow.
  - `/practice` — Solo typing arena with custom passages and sounds.
  - `/multiplayer` — Socket.IO room lobby, 2-7 car grid, and racing view.
  - `/competitions`, `/competitions/[slug]` — Tournament listings and details.
  - `/tournaments/[slug]/bracket` — Interactive single-elimination bracket visualizer.
  - `/certificates/[certificateId]` — Verifiable certificate with HMAC validation badge.
  - `/organizations`, `/organizations/[slug]` — Organization directory and roster.
  - `/organization/dashboard` — Organization administration hub.
  - `/players/[username]` — Public racer profile and stats.
  - `/races/[raceId]` — Telemetry replay and leaderboard.
  - `/leaderboard` — Global rankings by WPM and wins.
  - `/admin` — Platform moderation hub.
  - `/dashboard`, `/dashboard/analytics`, `/dashboard/history`, `/dashboard/profile`, `/dashboard/settings` — Racer dashboard suites.

---

## 2. Gap Analysis Against KEYRUSH 2.0 Vision

| Domain | Current State (1.0 Baseline) | KEYRUSH 2.0 Target Architecture | Gap Severity |
| :--- | :--- | :--- | :--- |
| **3D Presentation** | 2D HTML5 Canvas / Flat SVGs | Fully interactive 3D WebGL engine using Three.js, PBR materials, dynamic lighting, shadow maps, 360 garage, and third-person camera. | **CRITICAL** |
| **Vehicle System** | 4 static SVG files (`car_*.svg`) | 7 distinct 3D vehicle models (Hypercar, Supercar, Sports Car, Electric, GT, Futuristic, Special Edition) with paint, rim, spoiler, neon, and nitro customizations. | **CRITICAL** |
| **Track Environments**| Single flat asphalt lane view | 10 distinct 3D environment tracks (Neon City, Cyberpunk Highway, Desert, Mountain, Forest, Snow, Space, Stadium, etc.) with custom lighting and boundaries. | **HIGH** |
| **Role Architecture** | Legacy mixed roles (`PLAYER`, `ADMIN`, `MODERATOR`, etc.) | Streamlined 3-Tier Role Hierarchy: `USER`, `ORGANIZER`, `SUPER_ADMIN` with resource-scoped permissions. | **HIGH** |
| **Competitive ELO** | Basic WPM leaderboard | True ELO Matchmaking Rating (MMR) system, ranked tiers (Bronze to Grandmaster), placement matches, and seasonal leaderboards. | **HIGH** |
| **Progression & XP** | Basic race count and WPM | Player XP, Level Progression (1–100), Daily/Weekly Missions, Achievements, Trophies, and Battle Pass tier rewards. | **HIGH** |
| **Spectator Mode** | Socket observer registration without UI | Real-time 3D spectator camera, live racer leaderboard, telemetry HUD, and camera switching between racers. | **MEDIUM** |
| **Ghost Racing** | Not present | Visual 3D ghost vehicle racing against personal best or average split times without affecting multiplayer state. | **MEDIUM** |
| **Social System** | Basic organization roster | Friend requests, friends list, online presence, game invites, team racing, and activity feeds. | **MEDIUM** |
| **Monetization** | None | Free vs Pro vs Organization plans, Battle Pass tiers, cosmetic store, and sandbox-ready payment webhook contracts. | **MEDIUM** |

---

## 3. 3D Architectural Strategy & Preservation Rules

### 3.1 Preservation of Existing Verified Game Logic
- **Server Authoritative Core:** The server remains 100% authoritative over typing speed, character sequence matching, accuracy, streak, speed multiplier, progress percent, and race completion.
- **Client Presentation Decoupling:** The 3D racing engine (`ThreeArena.tsx`) consumes the verified `RacerVisualState` stream (`progressPercent`, `speed`, `nitroActive`, `rankPosition`) already emitted by `RoomManager` and Socket.IO.
- **Visual Interpolation:** The 3D engine smoothly interpolates car position along 3D track curves using catmull-rom splines or linear track vectors based on server-verified `progressPercent`.
- **Zero Pay-to-Win:** All vehicle models, paint coats, spoilers, and neons share identical hitbox, physics normalization, and road speed calculations.

### 3.2 Performance & Device Compatibility
- **Configurable Graphics:**
  - `HIGH`: PBR shaders, dynamic shadows, post-processing bloom, particle sparks, 60 FPS target.
  - `MEDIUM`: Basic shadows, simple PBR, particle trails.
  - `LOW`: Unlit/diffuse materials, disabled shadows, optimized geometry.
  - `AUTO`: Automatically benchmarks WebGL framerate and selects appropriate tier.
- **Graceful 2D Fallback:** If WebGL is unavailable or fails context creation, seamlessly fall back to the existing 2D `RacingCanvas.tsx` without disrupting multiplayer gameplay.
- **Resource Disposal:** Proper cleanup of geometries, textures, materials, and requestAnimationFrame loops on unmount.

---

## 4. Role System Simplification

Consolidate all authorization logic into three primary roles:
1. **`USER`:**
   - Standard racer: practice typing, casual/ranked multiplayer, tournaments, profile, 3D garage, customization, teams, friend lists, leaderboards.
2. **`ORGANIZER`:**
   - University CSE clubs, tournament organizers, schools, esports leagues: creates organizations, invites members, manages teams, creates official competitions, manages brackets, and issues HMAC certificates for their organization.
3. **`SUPER_ADMIN`:**
   - Global platform oversight: manages all users, organizations, competitions, anti-cheat moderation, audit logs, system health, and feature flags.

*Guests:* Unauthenticated visitors can view public pages, leaderboards, and use `/practice`, but are rejected from multiplayer rooms and tournament registration.

---

## 5. Architectural Risk Assessment & Mitigations

1. **Risk:** React 19 Bundle Incompatibility with React-Three-Fiber.
   - **Mitigation:** Use direct Three.js WebGL integration via clean React 19 lifecycle hooks (`useRef`, `useEffect`, `WebGLRenderer`). This avoids peer-dependency version conflicts, provides 100% control over render loops, and guarantees zero Next.js 15 SSR hydration issues.
2. **Risk:** High polygon 3D models slowing down low-end mobile devices.
   - **Mitigation:** Use optimized, procedural low-poly PBR vehicle models created with Three.js geometry primitives (chassis, cockpit, aerofoil, wheels, neon underglow meshes) combined with hardware-accelerated shaders. Keeps initial bundle size tiny (< 100 KB) and loading instant.
3. **Risk:** Multi-track visual glitches during multiplayer races.
   - **Mitigation:** Decouple track environment definitions into modular configuration objects (`TrackConfig`) specifying road geometry, skybox, ambient lighting, and lane markings.
4. **Risk:** Database performance under 300 concurrent tournament participants.
   - **Mitigation:** Atomic `$inc` with `$lt: maxParticipants` and unique compound index `{ competitionId: 1, userId: 1 }` already verified and passing under stress.

---

## 6. Audit Conclusion
The codebase is solid, modular, and ready for KEYRUSH 2.0. The upgrade will proceed incrementally phase-by-phase without breaking existing verified APIs, tests, or database integrity.

