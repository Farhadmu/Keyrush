# KEYRUSH STUDENT ESPORTS REGISTRATION SYSTEM REPORT

**Component:** Student Athlete Credential & Registration Architecture  
**Release:** KEYRUSH 3.0 Production  

---

## 1. Executive Overview

To serve competitive collegiate esports, KEYRUSH introduces a verified **Student Athlete Registration Subsystem**. This system validates academic credentials, tracks athlete attendance through digital check-in, enforces strict capacity bounds, and exports verifiable rosters.

---

## 2. Student Registration Data Schema

Each registration document (`CompetitionRegistration`) contains complete athlete metadata:

```typescript
@Schema({ timestamps: true })
export class CompetitionRegistration {
  // Unique Global Identifier
  @Prop({ required: true, unique: true, index: true })
  registrationId: string; // e.g. 'REG-2026-B8E29'

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Competition', required: true, index: true })
  competitionId: MongooseSchema.Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true })
  username: string;

  // Personal Information
  @Prop({ default: '' })
  fullName: string;

  @Prop({ default: '' })
  email: string;

  @Prop({ default: '' })
  phone: string;

  @Prop({ default: 'BD' })
  country: string;

  @Prop({ default: 'Dhaka' })
  city: string;

  // Academic Information
  @Prop({ default: '' })
  institutionName: string; // e.g. "University of Dhaka", "BUET"

  @Prop({ default: '' })
  department: string; // e.g. "Computer Science & Engineering"

  @Prop({ default: '' })
  studentId: string; // e.g. "2024-CSE-042"

  @Prop({ default: '' })
  registrationNumber: string;

  @Prop({ default: '' })
  academicBatch: string; // e.g. "Batch 58"

  @Prop({ default: '' })
  currentSemester: string; // e.g. "5th"

  @Prop({ default: null })
  graduationYear: number;

  // Competition Preferences
  @Prop({ default: 'EN', enum: ['EN', 'BN'] })
  preferredLanguage: string;

  @Prop({ default: '' })
  teamName: string;

  // Verification & Attendance State
  @Prop({ default: 'CONFIRMED', enum: ['CONFIRMED', 'WAITLISTED', 'CANCELLED'] })
  status: string;

  @Prop({ default: 'PENDING', enum: ['PENDING', 'VERIFIED', 'REJECTED'] })
  verificationStatus: string;

  @Prop({ default: '' })
  verificationNotes: string;

  @Prop({ default: 'NOT_CHECKED_IN', enum: ['NOT_CHECKED_IN', 'CHECKED_IN'] })
  checkInStatus: string;

  @Prop({ default: null })
  checkInTime: Date;

  @Prop({ default: 0 })
  seedNumber: number;

  @Prop({ default: null })
  assignedHeat: number;
}
```

---

## 3. Athlete Workflow & User Experience

### 3.1 Registration Modal
When an authenticated `USER` navigates to `/competitions/[slug]` and clicks **"Register for Tournament"**, the application displays the **Student Esports Registration Modal**:
- Section 1: Legal Name, Academic Email, Phone Number, City.
- Section 2: University / College Name, Department, Official Student ID Number, Batch, Graduation Year.
- Section 3: Competition Typing Language (English / Bangla), Team Name.
- Section 4: Fair Play Oath & Anticheat Consent Checkbox.

### 3.2 Athlete Credential Card
Once registered, the athlete overview displays a real-time credential card:
- Displays cryptographic `registrationId` (e.g. `REG-2026-F9A1B`).
- Verification badge (`PENDING`, `VERIFIED`, `REJECTED`).
- Check-in status badge (`NOT_CHECKED_IN`, `CHECKED_IN`).
- Assigned Heat & Group.
- Real-time **"Check-In for Event"** CTA button when check-in window opens.

---

## 4. Organizer Roster Management & Verification

Within `/organizer` (Live Control Room tab):
1. **Roster Filtering:** Filter by `status` (`CONFIRMED`, `WAITLISTED`), `verificationStatus` (`PENDING`, `VERIFIED`, `REJECTED`), and `checkInStatus`.
2. **One-Click Athlete Verification:** Organizers can review student IDs and click **Verify** or **Reject** with organizer audit notes.
3. **CSV Roster Export:** The endpoint `GET /competitions/:id/registrations/export-csv` produces an RFC 4180 compliant CSV stream containing all participant personal, academic, seed, and check-in records for offline tournament verification.

