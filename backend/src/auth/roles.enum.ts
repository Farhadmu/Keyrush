/**
 * KEYRUSH Strict Two-Role System
 * Canonical Application Roles:
 * - PLAYER: Standard typing esports competitor & contest room host
 * - ADMIN: Global platform & tournament administrator
 */
export enum UserRole {
  PLAYER = 'PLAYER',
  ADMIN = 'ADMIN',
}

/**
 * Normalizes any role string strictly into PLAYER, ADMIN, or GUEST.
 */
export function normalizeRole(role: string): string {
  const r = (role || '').toUpperCase();
  if (r === 'GUEST') {
    return 'GUEST';
  }
  if (r === UserRole.ADMIN) {
    return UserRole.ADMIN;
  }
  return UserRole.PLAYER;
}

