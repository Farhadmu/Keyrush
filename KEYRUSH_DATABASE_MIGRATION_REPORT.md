# KEYRUSH DATABASE MIGRATION & DATA INTEGRITY REPORT

**Database:** MongoDB 8.0 / Mongoose 8.9  
**Caching & Locks:** Redis 7.2 / ioredis 5.4  
**Data Integrity:** 100% Backward Compatible (Zero Production Data Loss)  

---

## 1. Schema Evolution & Migration Strategy

All schema updates in KEYRUSH 3.0 adhere to additive, backward-compatible design principles:
- No existing collections were dropped or renamed.
- Existing user profiles, race records, tournament brackets, and vehicle customizations remain intact.
- New fields feature robust defaults or optional types so legacy documents require no destructive data mutations.

---

## 2. Updated & Newly Created Collections

### 2.1 `competitions` Collection
- **Additive Schedule Fields:** `registrationStart`, `registrationEnd`, `checkInStart`, `checkInEnd`, `eventStart`, `eventEnd`, `timezone` (default: `'Asia/Dhaka'`), `breakIntervalSeconds`.
- **Institutional Fields:** `institution`, `contactPerson`, `contactEmail`, `contactPhone`, `country`, `city`, `rules`, `termsAndConditions`.
- **Expanded Status Enum:** 12 canonical states (`DRAFT`, `PUBLISHED`, `REGISTRATION_OPEN`, `REGISTRATION_CLOSED`, `CHECK_IN_OPEN`, `CHECK_IN_CLOSED`, `READY`, `HEATS_GENERATED`, `IN_PROGRESS`, `PAUSED`, `COMPLETED`, `CANCELLED`).
- **Indexes:**
  ```javascript
  db.competitions.createIndex({ slug: 1 }, { unique: true });
  db.competitions.createIndex({ status: 1, eventStart: 1 });
  db.competitions.createIndex({ organizerId: 1 });
  ```

### 2.2 `competitionregistrations` Collection
- **New Fields:** `registrationId` (unique index), `institutionName`, `department`, `studentId`, `academicBatch`, `currentSemester`, `graduationYear`, `verificationStatus`, `checkInStatus`, `assignedHeat`.
- **Indexes:**
  ```javascript
  db.competitionregistrations.createIndex({ registrationId: 1 }, { unique: true });
  db.competitionregistrations.createIndex({ competitionId: 1, userId: 1 }, { unique: true });
  db.competitionregistrations.createIndex({ competitionId: 1, checkInStatus: 1 });
  db.competitionregistrations.createIndex({ competitionId: 1, verificationStatus: 1 });
  ```

### 2.3 `eventheats` Collection
- **Structure:** `competitionId`, `roundNumber`, `heatNumber`, `roomId`, `status`, `participants`, `disputeState`, `disconnectionRecords`, `scheduledStartTime`, `actualStartTime`, `completedAt`.
- **Indexes:**
  ```javascript
  db.eventheats.createIndex({ competitionId: 1, roundNumber: 1, heatNumber: 1 }, { unique: true });
  db.eventheats.createIndex({ roomId: 1 });
  ```

---

## 3. Redis Key Taxonomy

| Key Pattern | Data Type | Purpose | TTL |
| :--- | :--- | :--- | :--- |
| `keyrush:room:<roomId>` | String (JSON) | Authoritative room state snapshot | 1 Hour |
| `keyrush:lock:room:<roomId>` | String | Distributed room capacity lock | 3 Seconds |
| `keyrush:lock:user:<userId>` | String | Active race exclusivity lock (no multi-racing) | 10 Minutes |
| `keyrush:lock:scheduler:competitions` | String | Distributed scheduler evaluation lock | 25 Seconds |
| `keyrush:active_rooms` | Set | Active room IDs for lobby aggregation | Ephemeral |

