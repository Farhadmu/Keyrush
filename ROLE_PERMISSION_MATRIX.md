# Role & Permission Matrix (RBAC)
## Project: KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

---

## 1. Roles Definition

1. **GUEST**: Public visitor.
2. **PLAYER**: Authenticated racer.
3. **TEAM_CAPTAIN**: Player leading a registered esports team.
4. **ORGANIZATION_ADMIN**: Administrator of an institution (e.g. University, School, Club).
5. **ORGANIZATION_MODERATOR**: Moderator for an organization's internal events.
6. **COMPETITION_ADMIN**: Creator and manager of esports championships.
7. **PLATFORM_MODERATOR**: Community moderation, dispute resolution, anti-cheat reviews.
8. **SUPER_ADMIN**: Root platform owner.

---

## 2. Resource-Level Permission Matrix

| Capability / Action | GUEST | PLAYER | TEAM_CAPTAIN | ORG_ADMIN | COMP_ADMIN | PLATFORM_MOD | SUPER_ADMIN |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Public Practice (Offline/Solo)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **View Leaderboards & Profiles** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Join Multiplayer Rooms (2-7 players)** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Create Private Rooms** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Register for Events (20-300 players)** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Customize Car Skins & Trails** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Create & Manage Team** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Create Organization** | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Manage Own Organization Members** | ❌ | ❌ | ❌ | ✅ (Scoped) | ❌ | ❌ | ✅ |
| **Host Org-Branded Competitions** | ❌ | ❌ | ❌ | ✅ (Scoped) | ✅ | ❌ | ✅ |
| **Create Global Esports Competitions** | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ |
| **Generate Event Heats & Brackets** | ❌ | ❌ | ❌ | ✅ (Own) | ✅ | ❌ | ✅ |
| **Issue Verified Digital Certificates** | ❌ | ❌ | ❌ | ✅ (Own) | ✅ | ❌ | ✅ |
| **Review Anti-Cheat & Ban Flags** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Global System Config & DB Audit** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 3. Scoped Authorization Rules

- **Organization Scope:** An `ORGANIZATION_ADMIN` token encodes or verifies `organizationId`. Any attempt to modify, read private rosters of, or delete another organization’s competition must return `403 FORBIDDEN` via NestJS `OwnershipGuard`.
- **Race Room Authority:** In private multiplayer lobbies, only the room host can manually trigger early start (if $\ge 2$ players). No user can trigger a race with 1 player.
