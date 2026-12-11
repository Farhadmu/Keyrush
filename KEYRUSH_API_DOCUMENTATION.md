# KEYRUSH 3.0 REST API SPECIFICATION & DOCUMENTATION

**Base URL:** `http://localhost:5000/api` (or configured production domain)  
**Authentication:** Bearer JWT in `Authorization` header  

---

## 1. Competitions & Student Registration Endpoints

### 1.1 `GET /competitions`
- **Description:** Retrieve all public or organization competitions.
- **Query Parameters:** `organizationId?: string`
- **Response:** `200 OK` (Array of competition summaries)

### 1.2 `GET /competitions/:idOrSlug`
- **Description:** Retrieve detailed competition document by ID or slug.
- **Response:** `200 OK` (Full competition details, settings, and schedules)

### 1.3 `POST /competitions`
- **Guards:** `JwtAuthGuard`, `ORGANIZER` or `SUPER_ADMIN`
- **Body:**
  ```json
  {
    "title": "National University Typing Championship",
    "slug": "national-university-typing-2026",
    "description": "Inter-university esports sprint",
    "organizationId": "65b...",
    "category": "UNIVERSITY_ESPORTS",
    "institution": "Dhaka University Esports",
    "minParticipants": 20,
    "maxParticipants": 300,
    "language": "EN",
    "seedingRule": "INSTITUTION_BALANCED",
    "tournamentFormat": "SINGLE_ELIMINATION",
    "registrationStart": "2026-11-10T00:00:00Z",
    "registrationEnd": "2026-11-15T00:00:00Z",
    "checkInStart": "2026-11-15T01:00:00Z",
    "checkInEnd": "2026-11-15T02:00:00Z",
    "eventStart": "2026-11-15T02:30:00Z",
    "eventEnd": "2026-11-15T08:00:00Z",
    "timezone": "Asia/Dhaka",
    "breakIntervalSeconds": 120
  }
  ```
- **Response:** `201 Created`

### 1.4 `POST /competitions/:id/register`
- **Guards:** `JwtAuthGuard`, `USER` role only
- **Body (Student Esports Registration):**
  ```json
  {
    "fullName": "Farhadul Islam",
    "email": "student@du.ac.bd",
    "phone": "+8801700000000",
    "country": "BD",
    "city": "Dhaka",
    "institutionName": "University of Dhaka",
    "department": "Computer Science & Engineering",
    "studentId": "2024-CSE-001",
    "registrationNumber": "REG-88219",
    "academicBatch": "Batch 58",
    "currentSemester": "5th",
    "graduationYear": 2027,
    "preferredLanguage": "EN",
    "teamName": "Dhaka Apex"
  }
  ```
- **Response:** `201 Created` (`{ success: true, registration: { registrationId: "REG-2026-B8E29", ... } }`)

### 1.5 `GET /competitions/:id/my-registration`
- **Guards:** `JwtAuthGuard`, `USER`
- **Response:** `200 OK` (Current user's athlete credential card data)

### 1.6 `POST /competitions/:id/check-in`
- **Guards:** `JwtAuthGuard`, `USER`
- **Response:** `200 OK` (`{ success: true, checkInStatus: "CHECKED_IN" }`)

### 1.7 `GET /competitions/:id/registrations`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Query:** `status`, `verificationStatus`, `checkInStatus`, `search`
- **Response:** `200 OK` (Filtered roster)

### 1.8 `PATCH /competitions/:id/registrations/:regId/verify`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "status": "VERIFIED" | "REJECTED", "notes": "Student ID confirmed" }`
- **Response:** `200 OK`

### 1.9 `GET /competitions/:id/registrations/export-csv`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Response:** `200 OK` (RFC 4180 CSV attachment stream)

---

## 2. Event Heat & Control Room Endpoints

### 2.1 `GET /events/:id/heats`
- **Query:** `round?: number`
- **Response:** `200 OK` (Array of heat documents)

### 2.2 `POST /events/:id/generate-heats`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "seedingRule": "INSTITUTION_BALANCED" | "RANKED_ELO" | "RANDOM" }`
- **Response:** `200 OK` (Heat partitioning result)

### 2.3 `POST /events/:id/heats/:heatNumber/start`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "roundNumber": 1 }`
- **Response:** `200 OK` (Provisions room and sets heat status to `RACING`)

### 2.4 `POST /events/:id/heats/:heatNumber/dispute`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "reason": "Racer packet jitter report", "roundNumber": 1 }`
- **Response:** `200 OK`

### 2.5 `POST /events/:id/heats/:heatNumber/resolve-dispute`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "action": "RERUN" | "VALIDATE", "notes": "Resolved by Director", "roundNumber": 1 }`
- **Response:** `200 OK`

### 2.6 `POST /events/:id/heats/reassign`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "roundNumber": 1, "fromHeat": 1, "toHeat": 2, "userId": "65b..." }`
- **Response:** `200 OK` (Enforces $[2, 7]$ capacity checks)

### 2.7 `POST /events/:id/advance-round`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Body:** `{ "currentRound": 1, "topPerHeat": 2 }`
- **Response:** `200 OK` (Returns qualifiers and generated next round or Grand Final)

### 2.8 `POST /events/:id/complete`
- **Guards:** `JwtAuthGuard`, Organizer/Admin
- **Response:** `200 OK` (Calculates podium, crowns champion, updates event status to `COMPLETED`)

### 2.9 `GET /events/:id/control-room`
- **Response:** `200 OK` (Live 60Hz telemetry aggregation, heats, round progress, and active disputes)

