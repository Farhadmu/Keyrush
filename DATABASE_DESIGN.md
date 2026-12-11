# Database Design Specification
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

---

## 1. Overview & Database Philosophy

KEYRUSH utilizes **MongoDB Atlas** with Mongoose ODM for persistence, paired with **Redis** for ephemeral state (active rooms, keystroke buffers, and real-time leaderboards).

### Design Rules:
1. **Never persist individual keystrokes in MongoDB.** Real-time telemetry lives in server memory / Redis; only verified final race summaries and tournament checkpoints are stored.
2. **Enforce Atomic Registration Limits.** All participant additions use atomic increments with compound condition queries (`$inc: { participantCount: 1 }` where `$lt: maxParticipants`) to guarantee that the 300 participant cap is never breached.
3. **Multi-Tenant Isolation.** Organization IDs and User IDs are indexed in compound indexes to enforce data partitioning.

---

## 2. Core Schemas & Collections

### 2.1 `users` Collection
Stores authentication, global identity, and account credentials.
```json
{
  "_id": "ObjectId",
  "username": "String (unique, indexed, 3-20 chars)",
  "email": "String (unique, indexed, lowercase)",
  "passwordHash": "String (Argon2id)",
  "status": "String (enum: ACTIVE, SUSPENDED, BANNED, PENDING_VERIFICATION)",
  "country": "String (ISO-3166-1 alpha-2, e.g. 'BD', 'US')",
  "languagePreference": "String (enum: 'EN', 'BN')",
  "roles": ["String (enum: GUEST, PLAYER, TEAM_CAPTAIN, ORGANIZATION_ADMIN, COMPETITION_ADMIN, SUPER_ADMIN)"],
  "twoFactorEnabled": "Boolean (default: false)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
**Indexes:**
- `{ username: 1 }` (unique)
- `{ email: 1 }` (unique)
- `{ status: 1 }`

---

### 2.2 `profiles` Collection
Gaming persona, progression stats, and cosmetic preferences.
```json
{
  "_id": "ObjectId",
  "userId": "ObjectId (ref: User, unique, indexed)",
  "displayName": "String",
  "avatarUrl": "String",
  "bio": "String",
  "level": "Number (default: 1)",
  "xp": "Number (default: 0)",
  "rank": "String (enum: ROOKIE, RACER, PRO, ELITE, GRANDMASTER)",
  "selectedCarId": "String (e.g. 'car_cyber_phantom')",
  "stats": {
    "totalRaces": "Number (default: 0)",
    "wins": "Number (default: 0)",
    "topThree": "Number (default: 0)",
    "bestWpm": "Number (default: 0)",
    "averageWpm": "Number (default: 0)",
    "averageAccuracy": "Number (default: 0)",
    "totalPracticeTimeMs": "Number (default: 0)"
  },
  "updatedAt": "Date"
}
```

---

### 2.3 `competitions` Collection
Official tournaments and community championships (20 to 300 participants).
```json
{
  "_id": "ObjectId",
  "title": "String (indexed)",
  "slug": "String (unique, indexed)",
  "description": "String",
  "organizerId": "ObjectId (ref: User, indexed)",
  "organizationId": "ObjectId (ref: Organization, optional, indexed)",
  "visibility": "String (enum: PUBLIC, PRIVATE, INVITE_ONLY, ORG_ONLY)",
  "status": "String (enum: DRAFT, REGISTRATION_OPEN, REGISTRATION_CLOSED, HEATS_GENERATED, IN_PROGRESS, COMPLETED, CANCELLED)",
  "settings": {
    "language": "String (enum: EN, BN, MIXED)",
    "difficulty": "String (enum: BEGINNER, INTERMEDIATE, ADVANCED, EXPERT)",
    "passageId": "ObjectId (ref: TypingPassage)",
    "raceDurationSeconds": "Number (default: 60)",
    "minParticipants": "Number (default: 20, min: 20)",
    "maxParticipants": "Number (default: 300, max: 300)",
    "roomMinPlayers": "Number (default: 2, min: 2)",
    "roomMaxPlayers": "Number (default: 7, max: 7)",
    "tournamentFormat": "String (enum: SINGLE_ELIMINATION, DOUBLE_ELIMINATION, TIME_QUALIFYING, ROUND_ROBIN)"
  },
  "currentParticipantCount": "Number (default: 0)",
  "schedule": {
    "registrationStart": "Date",
    "registrationEnd": "Date",
    "eventStart": "Date",
    "eventEnd": "Date"
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
**Indexes:**
- `{ slug: 1 }` (unique)
- `{ status: 1, "schedule.eventStart": 1 }`
- `{ organizationId: 1, createdAt: -1 }`

---

### 2.4 `competitionRegistrations` Collection
Atomic registry of participants joining an event.
```json
{
  "_id": "ObjectId",
  "competitionId": "ObjectId (ref: Competition, indexed)",
  "userId": "ObjectId (ref: User, indexed)",
  "status": "String (enum: CONFIRMED, WAITLISTED, CANCELLED)",
  "seedNumber": "Number (optional)",
  "registeredAt": "Date (default: Date.now)"
}
```
**Indexes:**
- `{ competitionId: 1, userId: 1 }` (unique compound index — prevents duplicate registrations)

---

### 2.5 `eventHeats` Collection
Calculated brackets and racing heats of 2 to 7 racers.
```json
{
  "_id": "ObjectId",
  "competitionId": "ObjectId (ref: Competition, indexed)",
  "roundNumber": "Number (1: Qualifying, 2: Semifinal, 3: Grand Final)",
  "heatNumber": "Number",
  "status": "String (enum: PENDING, RACING, FINISHED, CANCELLED)",
  "passageId": "ObjectId (ref: TypingPassage)",
  "participants": [
    {
      "userId": "ObjectId (ref: User)",
      "username": "String",
      "carId": "String",
      "position": "Number",
      "netWpm": "Number",
      "accuracy": "Number",
      "disqualified": "Boolean (default: false)"
    }
  ],
  "startedAt": "Date",
  "completedAt": "Date"
}
```
**Indexes:**
- `{ competitionId: 1, roundNumber: 1, heatNumber: 1 }` (unique)

---

### 2.6 `raceResults` Collection
Persisted, server-verified race outcome.
```json
{
  "_id": "ObjectId",
  "raceType": "String (enum: PRACTICE, MULTIPLAYER_ROOM, COMPETITION_HEAT)",
  "roomId": "String (optional)",
  "competitionId": "ObjectId (optional, indexed)",
  "heatId": "ObjectId (optional, indexed)",
  "userId": "ObjectId (ref: User, indexed)",
  "username": "String",
  "metrics": {
    "rawWpm": "Number",
    "netWpm": "Number",
    "accuracy": "Number",
    "correctCharacters": "Number",
    "incorrectCharacters": "Number",
    "totalCharacters": "Number",
    "maxStreak": "Number",
    "nitroActivations": "Number",
    "durationMs": "Number"
  },
  "rankPosition": "Number",
  "verifiedByServer": "Boolean (default: true)",
  "completedAt": "Date (default: Date.now, indexed)"
}
```
**Indexes:**
- `{ userId: 1, completedAt: -1 }`
- `{ competitionId: 1, rankPosition: 1 }`

---

### 2.7 `organizations` Collection
```json
{
  "_id": "ObjectId",
  "name": "String (indexed)",
  "slug": "String (unique, indexed)",
  "type": "String (enum: UNIVERSITY, COLLEGE, SCHOOL, CLUB, COMMUNITY, COMPANY)",
  "country": "String",
  "logoUrl": "String",
  "website": "String",
  "isVerified": "Boolean (default: false)",
  "ownerId": "ObjectId (ref: User, indexed)",
  "memberCount": "Number (default: 1)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
