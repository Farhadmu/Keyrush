# KEYRUSH 3.0 — ROLE-BASED ACCESS CONTROL (RBAC) & PERMISSION AUDIT

## 1. Canonical Three-Role Architecture

KEYRUSH 3.0 strictly enforces three canonical application roles. Unauthenticated visitors are treated as unprivileged guests.

```
       ┌─────────────────┐
       │   UNAUTH GUEST  │  -> Public landing page, public brackets, org profiles
       └────────┬────────┘
                │ Authenticates via JWT
                ▼
  ┌────────────────────────────────────────────────────────┐
  │                   CANONICAL ROLES                      │
  ├──────────────────┬──────────────────┬──────────────────┤
  │       USER       │    ORGANIZER     │   SUPER_ADMIN    │
  │  (Racer / Typist)│  (Event Director)│ (Platform Chief) │
  └──────────────────┴──────────────────┴──────────────────┘
```

---

## 2. Role Isolation Matrix

| Capability / Route | USER | ORGANIZER | SUPER_ADMIN | Enforcement Layer |
|---|---|---|---|---|
| **Player Dashboard** (`/dashboard`) | Allowed | **DENIED (403)** | **DENIED (403)** | Frontend RoleGuard + Backend Guard |
| **Solo Practice** (`/practice`) | Allowed | **DENIED (403)** | **DENIED (403)** | Frontend RoleGuard + Backend Guard |
| **Multiplayer Racing** (`/multiplayer`) | Allowed | **DENIED (403)** | **DENIED (403)** | Frontend RoleGuard + Socket.IO Auth |
| **3D Garage** (`/garage`) | Allowed | **DENIED (403)** | **DENIED (403)** | Frontend RoleGuard + Backend Guard |
| **Battle Pass & Rewards** (`/battlepass`) | Allowed | **DENIED (403)** | **DENIED (403)** | Frontend RoleGuard + Backend Guard |
| **Organizer Portal** (`/organizer`) | **DENIED (403)** | Allowed | Allowed (Oversight)| Frontend RoleGuard + Backend Guard |
| **Tournament Management** | View / Register | Create / Manage | Global Oversight | Backend `CompetitionGuard` |
| **Heat Dispatch & Generation** | None | Allowed (Own Org) | Allowed (All) | Backend `CompetitionService` |
| **Super Admin Console** (`/admin`) | **DENIED (403)** | **DENIED (403)** | Allowed | Frontend RoleGuard + Backend RolesGuard |
| **Organization Verification** | None | None | Allowed | Backend `RolesGuard` |
| **Organization Suspension** | None | None | Allowed | Backend `RolesGuard` |
| **User Role Reassignment** | None | None | Allowed | Backend `RolesGuard` + Audit Trail |
| **Security Audit Logs** | None | None | Allowed | Backend `AuditService` |

---

## 3. Strict Architectural Rules & Invariants

1. **Racer Isolation Invariant:**
   - `ORGANIZER` and `SUPER_ADMIN` roles are management roles. They cannot race in competitive matchmaking or earn player ELO rating.
   - Any attempt to access `/practice`, `/multiplayer`, `/garage`, or `/battlepass` renders the `RoleRestrictedScreen` redirecting them to their respective management portal.

2. **Privilege Escalation Prevention:**
   - Normal users (`USER`) cannot update their own roles or promote themselves to `ORGANIZER` or `SUPER_ADMIN`.
   - Organizers cannot modify system permissions or assign `SUPER_ADMIN`.
   - Role updates are guarded at the controller level with `@Roles(UserRole.SUPER_ADMIN)` and logged immutably in `AuditLog`.

3. **Multi-Tenant Organization Boundary:**
   - Organizers can only manage tournaments, heats, and rosters of organizations they own or administer.
   - Cross-organization manipulation is rejected with `ForbiddenException` on the backend.

4. **Socket.IO Real-Time Enforcement:**
   - Connection handshake verifies JWT authentication token.
   - `race:join` checks that the user has the canonical `USER` role.
   - Unauthorized connections are rejected with `WSError: Unauthorized role for live race track`.

