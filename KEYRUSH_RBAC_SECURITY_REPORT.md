# KEYRUSH RBAC SECURITY & ROLE ISOLATION AUDIT REPORT

**Specification:** Three-Role RBAC Security Architecture  
**Canonical Roles:** `USER`, `ORGANIZER`, `SUPER_ADMIN`  
**Security Status:** PASSED (Zero Privilege Leaks)  

---

## 1. Role Matrix & Privilege Boundaries

| Application Feature | `USER` (Player) | `ORGANIZER` (Management) | `SUPER_ADMIN` (Executive) | Guest (Unauthenticated) |
| :--- | :---: | :---: | :---: | :---: |
| **Solo Practice (`/practice`)** | Allowed | **DENIED** | **DENIED** | Allowed |
| **Multiplayer Racing (`/multiplayer`)** | Allowed | **DENIED** | **DENIED** | **DENIED** |
| **Player Garage & Customization (`/garage`)** | Allowed | **DENIED** | **DENIED** | **DENIED** |
| **Battle Pass Progression (`/battlepass`)** | Allowed | **DENIED** | **DENIED** | **DENIED** |
| **Player Dashboard (`/dashboard`)** | Allowed | **DENIED** | **DENIED** | **DENIED** |
| **Esports Tournament Registration** | Allowed | **DENIED** | **DENIED** | **DENIED** |
| **Organizer Portal (`/organizer`)** | **DENIED** | Allowed | Allowed | **DENIED** |
| **Heat Dispatch & Dispute Control** | **DENIED** | Allowed | Allowed | **DENIED** |
| **Global Admin Console (`/admin`)** | **DENIED** | **DENIED** | Allowed | **DENIED** |
| **Public Competition Schedules & Brackets** | Allowed | Allowed | Allowed | Allowed |
| **Certificate Verification (`/certificates/*`)** | Allowed | Allowed | Allowed | Allowed |

---

## 2. Enforcement Mechanisms

### 2.1 Backend Route Guards
- `RolesGuard` and `@Roles(AppRole.SUPER_ADMIN, AppRole.ORGANIZER)` inspect the verified JWT claims on every incoming HTTP request.
- `currentUser.roles` are normalized centrally using `normalizeRole(r)` to prevent legacy strings (`PLAYER`, `ORGANIZATION_ADMIN`, `COMPETITION_ADMIN`) from bypassing checks.

### 2.2 WebSocket Handshake Isolation
In `backend/src/multiplayer/multiplayer.gateway.ts`:
```typescript
const userRoles = (user.roles || []).map((r: string) => normalizeRole(r));
if (userRoles.includes('ORGANIZER') || userRoles.includes('SUPER_ADMIN')) {
  return client.emit('race:error', {
    code: 'ROLE_RESTRICTION',
    message: 'Organizers and Administrators cannot participate in competitive gameplay. Please use an authorized USER account to race.',
  });
}
```

### 2.3 Privilege Escalation Protections
- A `USER` cannot modify their own roles or promote themselves.
- An `ORGANIZER` cannot assign the `SUPER_ADMIN` role or access the global `/admin` audit stream.
- Only verified `SUPER_ADMIN` accounts can elevate or downgrade canonical user roles.
- All role alterations generate an immutable audit log record in MongoDB.

