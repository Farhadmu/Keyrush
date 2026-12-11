# KEYRUSH EVENT SYSTEM ARCHITECTURE & TOURNAMENT LIFECYCLE REPORT

**Document:** KEYRUSH Event System Architectural Report  
**Release:** KEYRUSH 3.0 Enterprise Esports  
**Target:** Multi-University Competitive Championships  

---

## 1. Overview

The KEYRUSH Event System manages competitive typing esports tournaments from initial organizer drafting through public registration, student athlete check-in, automated heat dispatch, bracket progression, and podium certification.

---

## 2. 12-State Canonical Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED: Organizer Publishes Event
    PUBLISHED --> REGISTRATION_OPEN: now >= registrationStart
    REGISTRATION_OPEN --> REGISTRATION_CLOSED: now >= registrationEnd OR capacity met
    REGISTRATION_CLOSED --> CHECK_IN_OPEN: now >= checkInStart
    CHECK_IN_OPEN --> CHECK_IN_CLOSED: now >= checkInEnd
    CHECK_IN_CLOSED --> READY: checkIns >= minParticipants (20)
    READY --> HEATS_GENERATED: Organizer / Scheduler Dispatches Partition
    HEATS_GENERATED --> IN_PROGRESS: First Heat Dispatched
    IN_PROGRESS --> PAUSED: Emergency Director Halt
    PAUSED --> IN_PROGRESS: Resume Heats
    IN_PROGRESS --> COMPLETED: Grand Final Concluded
    PUBLISHED --> CANCELLED: Organizer Cancellation
    PUBLISHED --> POSTPONED: Schedule Rescheduled
    COMPLETED --> [*]
```

### State Definitions & Transitions
1. **`DRAFT`**: Tournament configuration created by organizer; visible only to organizer and administrators.
2. **`PUBLISHED`**: Tournament public listing live; participants can view rules and schedule.
3. **`REGISTRATION_OPEN`**: Participants submit student esports registration; slot reserved atomically (`$lt: maxParticipants`).
4. **`REGISTRATION_CLOSED`**: Registration window closes; rosters locked.
5. **`CHECK_IN_OPEN`**: Registered participants confirm physical or virtual attendance.
6. **`CHECK_IN_CLOSED`**: Attendance confirmed; no-show policy evaluated.
7. **`READY`**: System validates $\ge 20$ participants checked in; event ready for heat generation.
8. **`HEATS_GENERATED`**: Heats partitioned into 2–7 racer groups and rooms provisioned in `RoomManager`.
9. **`IN_PROGRESS`**: Real-time racing underway across parallel heat rooms.
10. **`PAUSED`**: Emergency Director Halt engaged; active races frozen.
11. **`COMPLETED`**: Grand Final finished, champion declared, digital certificates issued.
12. **`CANCELLED` / `POSTPONED`**: Event aborted or rescheduled.

---

## 3. Mathematical Heat Partitioning Model

Tournament integrity requires that:
1. Total participants $N \in [20, 300]$ for initial heats.
2. Every heat size $S_h \in [2, 7]$.
3. Number of heats $H = \lceil N / 7 \rceil$.
4. Base heat size $B = \lfloor N / H \rfloor$.
5. Remainder $R = N \pmod H$.
6. Exactly $R$ heats contain $B + 1$ racers, and $H - R$ heats contain $B$ racers.

### Sizing Table for Common Participant Counts
| Registered ($N$) | Number of Heats ($H$) | Heat Sizing Breakdown | Zero Solo Heats? | Compliant with $[2, 7]$? |
| :---: | :---: | :--- | :---: | :---: |
| **20** | 3 | Two 7-player heats, one 6-player heat | Yes | Yes |
| **32** | 5 | Two 7-player heats, three 6-player heats | Yes | Yes |
| **50** | 8 | Two 7-player heats, six 6-player heats | Yes | Yes |
| **64** | 10 | Four 7-player heats, six 6-player heats | Yes | Yes |
| **100** | **15** | **Ten 7-player heats, five 6-player heats** | **Yes** | **Yes** |
| **150** | 22 | Eighteen 7-player heats, four 6-player heats | Yes | Yes |
| **300** | 43 | Forty-two 7-player heats, one 6-player heat | Yes | Yes |

---

## 4. Seeding Algorithms

1. **`INSTITUTION_BALANCED` (Default for University Championships)**:
   - Groups participants by `institutionName`.
   - Distributes competitors from the same university across different heats round-robin.
   - Prevents university peers from knocking each other out in Round 1.
2. **`RANKED_ELO` (Snake Draft)**:
   - Sorts participants by ELO rating or qualifying speed descending.
   - Snake draft: Heat $1 \to H \to H \to 1$ balances aggregate skill level across heats.
3. **`RANDOM`**:
   - Cryptographically random Fisher-Yates shuffle.

---

## 5. Live Dispute Resolution System

Every tournament heat document maintains an authoritative `disputeState`:
```typescript
disputeState: {
  hasDispute: boolean;
  reason: string;
  resolvedBy: string;
  resolvedAt: Date | null;
}
```
- **Intervention Options**:
  - `RERUN`: Resets heat status to `READY`, clears finish metrics, and allows participants to reconnect and race again.
  - `VALIDATE`: Overrules dispute, sets heat to `COMPLETED`, and commits recorded telemetry to the official bracket.

