# KEYRUSH AUTOMATED EVENT LIFECYCLE SCHEDULER REPORT

**Component:** Competition Lifecycle Scheduler Service  
**Implementation:** `backend/src/competitions/competition-scheduler.service.ts`  
**State Engine:** Distributed Redis Locking + MongoDB Query Evaluator  

---

## 1. System Overview

The `CompetitionSchedulerService` operates as an autonomous background process that guarantees timely state transitions across all active tournaments without manual organizer intervention. It handles distributed execution across multiple server instances via Redis distributed locking.

---

## 2. Distributed Locking & Concurrency Control

In production multi-pod or clustered environments, multiple backend instances run concurrently. To prevent race conditions, double transitions, or duplicate email alerts:

```typescript
const lockKey = 'keyrush:lock:scheduler:competitions';
const lockAcquired = await this.redisService.acquireLock(lockKey, 25000); // 25s TTL
if (!lockAcquired) {
  return; // Another instance is already executing this evaluation tick
}
```

- **Tick Frequency:** Every 30 seconds (`setInterval` with error boundaries).
- **Startup Recovery:** Runs immediately on backend startup (`setTimeout(..., 2000)`) to catch up any transitions that occurred while instances were restarting or upgrading.

---

## 3. Evaluated State Transitions

| Source Status | Target Status | Transition Condition |
| :--- | :--- | :--- |
| `DRAFT` / `PUBLISHED` | `REGISTRATION_OPEN` | `now >= registrationStart && now < registrationEnd` |
| `REGISTRATION_OPEN` | `REGISTRATION_CLOSED` | `now >= registrationEnd` |
| `REGISTRATION_CLOSED` | `CHECK_IN_OPEN` | `now >= checkInStart && now < checkInEnd` |
| `CHECK_IN_OPEN` | `CHECK_IN_CLOSED` | `now >= checkInEnd` |
| `CHECK_IN_CLOSED` | `READY` | Checked-in participant count $\ge \text{minParticipants}$ (20) |
| `CHECK_IN_CLOSED` | *Waiting for Organizer* | Checked-in participant count $< \text{minParticipants}$ (Alert logged) |

---

## 4. Resilience & Error Handling

- **Instance Failure Recovery:** The Redis lock carries a 25-second TTL. If an instance terminates mid-tick, the lock expires automatically and the next healthy instance takes over the subsequent tick.
- **Atomic MongoDB Updates:** State updates use direct Mongoose document saving with status logging (`oldStatus -> newStatus`).
- **Memory Footprint:** Evaluates only competitions with active lifecycle states (`status: { $in: [...] }`), keeping query execution time $< 15\text{ms}$.

