# KEYRUSH ESPORTS UI/UX & DESIGN SYSTEM REPORT

**Platform:** Next.js 15.5 App Router + Tailwind CSS 3.4  
**Design Tokens:** Dark Cyber-Esports (`#08090C`, `#00F0FF`, `#A855F7`, `#F59E0B`)  
**Route Coverage:** 23 Static & Dynamic Routes  

---

## 1. Visual Design Philosophy: "Cyber Esports Precision"

KEYRUSH UI avoids the generic flat look by introducing a tailored **high-density esports telemetry design**:
- **Deep Obsidian Surfaces:** `bg-[#08090C]` background with layered glass panels (`backdrop-blur-xl`, `border-white/10`).
- **Precision Neon Highlights:**
  - Primary Electric Cyan: `#00f0ff` for keystroke progress and speed.
  - Accent Ultraviolet: `#a855f7` for nitro boosts and tournament heat identifiers.
  - Emerald Green: `#10b981` for verified credentials and completed races.
  - Solar Amber: `#f59e0b` for organizer control and dispute flags.
- **Monospace Telemetry Accents:** Strict JetBrains Mono typography for milliseconds, WPM, accuracy, seed ranks, and registration IDs.

---

## 2. Key Interface Upgrades

### 2.1 Student Esports Registration Modal
- Glassmorphic modal overlay (`backdrop-blur-md`).
- Structured 4-stage progressive disclosure:
  1. Personal Information (Full Legal Name, Academic Email, Phone, City).
  2. Academic Verification (University Name, Department, Student ID, Batch, Graduation Year).
  3. Competition Preferences (Language: English / Bangla IME, Team / Club Name).
  4. Anticheat & Fair Play Declaration Checkbox.

### 2.2 Athlete Credential Card (`/competitions/[slug]`)
- QR Code icon with alphanumeric Registration Badge (`REG-2026-XXXXX`).
- Live Verification Status Indicator (`VERIFIED`, `PENDING`, `REJECTED`).
- Live Check-In Badge (`CHECKED_IN`, `NOT_CHECKED_IN`).
- Interactive **"Check-In for Event"** CTA button active during `CHECK_IN_OPEN`.
- Direct **"Enter Heat Race"** button active during `RACING` / `READY` states linking directly to the live Three.js racing room.

### 2.3 Live Tournament Control Room (`/organizer`)
- Real-time tournament switcher with live status pills.
- High-level telemetry stat cards (Active Round, Completed Heats, Racing Heats, Disputes).
- Interactive Seeding Selector (`INSTITUTION_BALANCED`, `RANKED_ELO`, `RANDOM`).
- Heat cards showing 2–7 racer slots, real-time WPM, and **"Dispatch / Start Heat"** buttons.
- Prominent Red Alert Banner for active disputes with instant **Force Rerun** and **Validate** resolution buttons.
- Participant Roster Table with filter and one-click **Verify** / **Reject** student controls.
- One-click **Export CSV** button downloading formatted spreadsheets.

---

## 3. Responsive & Device Accessibility
- Grid layouts collapse gracefully from 4 columns (`lg`) to 2 columns (`sm`) and 1 column (`mobile`).
- Touch targets for interactive buttons satisfy WCAG AAA standards ($\ge 44\text{px}$).
- Zero UI shift or layout thrashing during WebSocket 60Hz delta updates.

