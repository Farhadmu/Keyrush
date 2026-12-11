# Socket.IO Event Specification
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

Namespace: `/racing`  
Authentication: Handshake Query `auth: { token: "JWT_TOKEN" }` (or auth bearer header). Unauthenticated guests are dropped during the connection handshake.

---

## 1. Connection & Lifecycle Events

### 1.1 `connect`
- Handshake validates JWT.
- Populates `socket.data.user = { userId, username, carId }`.

### 1.2 `disconnect`
- Server initiates 15-second grace period.
- Emits `race:playerDisconnected` to the active room.

---

## 2. Client-to-Server Events

| Event Name | Payload | Description |
|---|---|---|
| `race:join` | `{ roomId: string }` | Enters lobby. Server rejects if room $\ge 7$ players or if player already present. |
| `race:leave` | `{ roomId: string }` | Leaves room lobby. |
| `race:ready` | `{ roomId: string, isReady: boolean }` | Toggles player readiness state. |
| `race:typing` | `{ roomId: string, typedIndex: number, rawInputLength: number, errorCount: number, clientTimestamp: number }` | Throttled keystroke telemetry (max 10 emissions/sec). |
| `race:reconnect` | `{ roomId: string, reconnectToken: string }` | Restores participant slot after network flicker. |
| `race:ping` | `{ clientTime: number }` | Heartbeat latency calculation. |

---

## 3. Server-to-Client Events

| Event Name | Payload | Description |
|---|---|---|
| `race:joined` | `{ roomId, roomName, players: PlayerSummary[], minPlayers: 2, maxPlayers: 7, status }` | Acknowledges entry to the joining client. |
| `race:playerJoined` | `{ player: PlayerSummary, currentCount: number }` | Broadcast to others in room. |
| `race:playerLeft` | `{ userId: string, currentCount: number }` | Broadcast when a player leaves. |
| `race:readyUpdate` | `{ userId: string, isReady: boolean, allReady: boolean }` | Readiness status update. |
| `race:countdown` | `{ secondsRemaining: number, passage: { id, content, wordCount } }` | Synchronized 5-second race countdown. |
| `race:started` | `{ raceStartTime: number }` | Gates open; typing input begins. |
| `race:progress` | `{ positions: { [userId: string]: { progressPercent: number, netWpm: number, accuracy: number, nitroActive: boolean, currentRank: number } } }` | 10Hz authoritative state tick. |
| `race:finished` | `{ results: RacePodiumEntry[] }` | Sent when all players complete or race timer expires. |
| `race:error` | `{ code: string, message: string }` | Emitted when validation or limit fails (e.g. `ROOM_FULL`, `UNAUTHORIZED`). |

---

## 4. State Machine Diagram

```
[WAITING] (1-7 players)
    │
    ▼ (All 2-7 players mark READY or Host starts)
[READY / COUNTDOWN] (5-second countdown with passage delivery)
    │
    ▼
[IN_PROGRESS] (10Hz physics loop, live typing & nitro)
    │
    ▼ (All finished OR timer expires)
[FINISHED] (Results persisted to DB, XP awarded, stats updated)
```
