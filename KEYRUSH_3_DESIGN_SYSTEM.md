# KEYRUSH 3.0 — DESIGN SYSTEM SPECIFICATION

## 1. Executive Aesthetic Philosophy
KEYRUSH 3.0 introduces an art-directed, high-contrast, editorial cyberpunk aesthetic engineered specifically for high-velocity competitive esports typing. The interface strikes a delicate balance between visual adrenaline and laser-sharp competitive legibility.

---

## 2. Core Color Hierarchy

| Token Name | Hex Code | Purpose & Application | Contrast Ratio (vs Background) |
|---|---|---|---|
| **Deep Midnight** | `#070A12` | Root platform canvas, viewport background | Canonical Root |
| **Elevated Surface** | `#101625` | Glass panels, cards, modal backdrops | 1.8:1 elevation |
| **Electric Blue** | `#3B82F6` | Primary accents, interactive buttons, player focus | 5.2:1 (WCAG AA compliant) |
| **Ice Cyan** | `#55E6F2` | High-frequency telemetry, live heat badges, ghost vehicle | 12.8:1 (WCAG AAA compliant) |
| **Neon Violet** | `#8B5CF6` | Super Admin badges, season tiers, replay scrubbers | 6.4:1 (WCAG AA compliant) |
| **Amber Gold** | `#F59E0B` | Organizer portal, tournament medals, podium accents | 9.6:1 (WCAG AAA compliant) |
| **Signal Emerald** | `#10B981` | Verification ticks, online indicators, approved status | 7.8:1 (WCAG AA compliant) |
| **Alert Rose** | `#EF4444` | Anti-cheat quarantine flags, emergency halt, errors | 4.9:1 (WCAG AA compliant) |

---

## 3. Typography System

### Display Font: Orbitron / Space Grotesk
- **Usage:** Hero titles, speed gauges, tournament podiums, heat identification numbers.
- **Weights:** Black (900), Bold (700).
- **Tracking:** Widest (`tracking-wider` to `tracking-widest`).

### Monospace Font: JetBrains Mono / Fira Code
- **Usage:** Live WPM meters, accuracy percentages, cryptographic SHA-256 certificate hashes, heat telemetry, console logs.
- **Features:** Tabular numerals enabled (`tnum`), zero-width alignment.

### Body & Interface Font: Inter
- **Usage:** Navigation links, dashboard statistics labels, table cells, descriptions, form fields.
- **Weights:** Medium (500), SemiBold (600), Regular (400).

---

## 4. Key Component Architecture

### A. Global Command Palette (`⌘K` / `Ctrl+K`)
- Accessible anywhere via hotkey or navbar search pill.
- Role-scoped filter: Dynamically surfaces only routes the authenticated role is authorized to access.
- Arrow keys and Enter keyboard navigation with instantaneous fuzzy search.

### B. Slide-Over Notification Drawer
- High-priority real-time alerts for tournament check-ins, heat dispatch, squad invitations, and security warnings.
- Unread filter with 1-click batch read dismissal.

### C. 3D WebGL Esports Arena Viewport
- Responsive Three.js canvas dynamically scaling across desktop, tablet, and mobile displays without aspect distortion.
- Dual competitive camera modes: Strictly locked to racer's vehicle (`Chase` third-person vs `Hood` cockpit).
- Holographic Ghost Racer: Semi-transparent cyan silhouette displaying personal best or target pace.
- Replay Timeline Scrubber: Seekable 0–100% slider with 0.5x, 1x, and 2x playback speed controls.

### D. 8-Step Tournament Studio Wizard
- Multi-step guided modal for esports directors.
- Enforces strict platform constraints: 20–300 participant bounds, 2–7 racers per heat, server-authoritative heat intervals.

### E. Cryptographic Diploma Certificate Studio
- High-fidelity merit diploma preview with gold crest, dynamic issuer metadata, HMAC-SHA256 verification hash, and QR code.
- Dedicated `@media print` layout formatting cleanly for A4 landscape printing and PDF export.

---

## 5. Responsive Breakpoint Guidelines

- **Mobile (< 640px):** Compact HUD, stacked single-column tables, simplified bottom navigation.
- **Tablet (640px – 1024px):** 2-column card grids, flexible 3D arena viewport (420px height), drawer menus.
- **Desktop (> 1024px):** Full 4-column telemetry grids, extended 500px 3D arena canvas, side-by-side management consoles.

