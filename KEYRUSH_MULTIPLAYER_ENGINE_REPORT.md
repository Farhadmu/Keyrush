# KEYRUSH SERVER-AUTHORITATIVE MULTIPLAYER ENGINE REPORT

**Subsystem:** Multiplayer Gateway & Room Engine  
**Implementation:** `backend/src/multiplayer/room.manager.ts` & `multiplayer.gateway.ts`  
**Protocol:** WebSocket (Socket.IO 4.8) + Redis Pub/Sub  

---

## 1. Engine Philosophy: Server-Authoritative Simulation

In competitive typing esports, trusting client metrics (WPM, error count, raw inputs, or progress) invites spoofing, script injection, and artificial cadence tampering.

KEYRUSH operates on **100% Server-Authoritative Keystroke Verification**:
- Clients transmit their raw text buffer and sequence number over WebSockets.
- The server validates each character against the official passage text (`normalize('NFC')`).
- If an input divergence occurs, valid progress halts immediately until the typo is corrected.
- Net WPM, accuracy, streak, speed (km/h), and finish times are calculated exclusively on the server.

---

## 2. Room Capacity Invariant $[2, 7]$

Every multiplayer race room strictly accommodates **between 2 and 7 racers**:
- **Minimum 2 Racers:** Competitive races require an opponent; solo races in multiplayer rooms are disallowed.
- **Maximum 7 Racers:** Ensures low-latency 60Hz delta compression for Three.js vehicle interpolation.
- **Concurrent Room Overflow Prevention:** Protected by Redis distributed lock:
  ```typescript
  const lockKey = `keyrush:lock:room:${roomId}`;
  await this.redisService.acquireLock(lockKey, 3000);
  ```

---

## 3. Real-Time Packet Protocol

### Client to Server Messages
- `race:join`: `{ roomId: string, carId: string }`
- `race:ready`: `{ roomId: string, isReady: boolean }`
- `race:typing`: `{ roomId: string, textBuffer: string, sequenceNumber: number, clientTimestamp: number }`
- `race:leave`: `{ roomId: string }`
- `race:spectate`: `{ roomId: string }`

### Server Broadcast Messages
- `race:joined`: Acknowledges player connection, returns reconnect token.
- `race:state`: Broadcasts room state updates (`WAITING`, `COUNTDOWN`, `IN_PROGRESS`, `FINISHED`).
- `race:countdown`: Emitted every 1s during countdown.
- `race:update`: 60Hz delta containing all participant progress percentages, WPMs, positions, and car speeds.
- `race:finished`: Broadcasts official podium, final Net WPM, accuracy, and ELO rating adjustments.

---

## 4. Disconnect Grace Period & Reconnection

- When a racer experiences a transient network drop during an active race:
  1. The server flags the participant: `disconnectedAt = new Date()`.
  2. Emits `race:playerDisconnected` with a 15-second grace window.
  3. If the client reconnects within 15 seconds using their cryptographically signed `reconnectToken`, their active race state, typed index, and lane position are fully restored without penalty!
  4. If 15 seconds lapse without reconnection, the player is marked as DNF / left.

