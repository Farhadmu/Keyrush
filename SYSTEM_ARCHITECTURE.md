# System Architecture Document
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

---

## 1. High-Level Architectural Overview

KEYRUSH follows a **Modern Distributed Monolith Architecture** decoupled into a high-performance Next.js client and a NestJS server-authoritative backend, backed by MongoDB Atlas and Redis.

```mermaid
graph TD
    subgraph Client Tier ["Frontend Client (Next.js 15 App Router)"]
        UI[Tailwind + Radix UI Layer]
        TE[Typing IME Engine]
        Phaser[Phaser 3 2.5D Canvas/WebGL Arena]
        SocketClient[Socket.IO Client]
        HTTPClient[Axios / Fetch API Client]
    end

    subgraph Gateway & Realtime Tier ["Realtime & Edge Gateway"]
        Nginx[Nginx Reverse Proxy / Load Balancer]
        WSGateway[NestJS WebSocket Gateway (Socket.IO)]
        RedisPubSub[(Redis State / Adapter)]
    end

    subgraph Application Tier ["NestJS Core Application"]
        AuthModule[Auth & RBAC Module]
        UserModule[Users & Profiles Module]
        TypingModule[Typing & Scoring Module]
        RacingModule[Racing Engine & Bot Physics]
        RoomModule[Multiplayer Room Manager (2-7 Players)]
        CompModule[Competition & Heat Scheduler (20-300 Players)]
        OrgModule[Multi-Tenant Organizations]
        AntiCheat[Anti-Cheat Cadence Analyzer]
    end

    subgraph Persistence Tier ["Data Storage Tier"]
        MongoDB[(MongoDB Atlas - Mongoose)]
        RedisCache[(Redis Cache - Live Lobbies & Leaderboards)]
    end

    UI --> HTTPClient
    TE --> SocketClient
    Phaser --> SocketClient
    HTTPClient --> Nginx
    SocketClient --> Nginx
    Nginx --> WSGateway
    Nginx --> AuthModule

    WSGateway <--> RedisPubSub
    WSGateway --> RoomModule
    RoomModule --> AntiCheat
    RoomModule --> TypingModule
    RoomModule --> RacingModule
    
    CompModule --> RoomModule
    CompModule --> MongoDB
    OrgModule --> MongoDB
    UserModule --> MongoDB
    AuthModule --> MongoDB
    TypingModule --> RedisCache
```

---

## 2. Component Architecture

### 2.1 Frontend Client (`/frontend`)
- **Framework:** Next.js App Router (React 19 / TypeScript).
- **Styling:** Vanilla Tailwind CSS with custom HSL design tokens, Glassmorphism, and cybernetic esports accents.
- **Rendering Arena:** Phaser 3 encapsulated in React hooks, rendering racing tracks, car sprites, nitro exhausts, smoke particles, and finish line banners.
- **Typing Engine:** Low-latency custom composition input listener handling:
  - Key down events, backspace tracking, error strikes.
  - IME composition (`compositionstart`, `compositionupdate`, `compositionend`) for Bangla keyboard layouts (Avro, Bijoy, National Unicode).

### 2.2 Backend Application (`/backend`)
- **Framework:** NestJS (Modular architecture with DTOs, Mongoose Schemas, Guards, and Pipes).
- **Multiplayer Gateway (`multiplayer.gateway.ts`):** Handles WebSocket lifecycle:
  - Heartbeat & ping-pong tracking.
  - Rate-limited keystroke batch ingestion (100ms throttle per client).
  - 10Hz game loop broadcasting server-computed positions.
- **Event & Heat Engine (`event-heats.service.ts`):** 
  - Partitions 20 to 300 registered competitors into optimal heats of 2 to 7 players using balanced partitioning algorithms.
  - Aggregates verified heat finishes and triggers tournament bracket promotions.

---

## 3. Server-Authoritative State Management

To prevent client manipulation (e.g. Tampermonkey scripts claiming 200 WPM):
1. **The Client sends only input telemetry:** `{ passageOffset, typedLength, errorCount, timestamp }`.
2. **The Server validates:**
   - Cadence check: Keystroke intervals must follow human biomechanical limits ($> 40\text{ms}$ per character).
   - Passage checksum: Server compares the typed character against the authoritative passage text.
   - Server computes:
     - Verified Raw WPM, Net WPM, Accuracy.
     - Racer distance: $D(t) = D(t-1) + V \times \Delta t$.
     - Dynamic Nitro status (triggers on 25 consecutive correct characters).
3. **The Server broadcasts state snapshots** at 100ms intervals to all room subscribers.

---

## 4. Scalability & Resilience

- **Horizontal Scaling:** When scaling to multiple backend instances, the Redis Socket.IO adapter synchronizes room events across processes.
- **Graceful Disconnection:** If a racer disconnects, their car remains in a "stalled" state for up to 15 seconds. If the socket reconnects with the valid `reconnectToken`, state is seamlessly restored.
- **Database Load Minimization:** Keystrokes are processed strictly in memory and Redis. Only the final verified race results are written to MongoDB.
