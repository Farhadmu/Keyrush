import { getCurrentUser, UserSession } from './api';

export type AppRole = 'PLAYER' | 'ADMIN';

export function normalizeRole(role?: string): AppRole {
  if (!role) return 'PLAYER';
  const r = role.toUpperCase();
  if (r === 'ADMIN') return 'ADMIN';
  return 'PLAYER';
}

export function getUserRole(user?: UserSession | null): AppRole {
  if (!user) return 'PLAYER';
  const roles = user.roles || [];
  if (roles.some((r) => r.toUpperCase() === 'ADMIN')) {
    return 'ADMIN';
  }
  return 'PLAYER';
}

/**
 * Checks whether the current user is permitted to access racer/player gameplay
 * (e.g. Practice, Multiplayer, 3D Garage, Battle Pass, Player Dashboard).
 * Admins manage platform governance and cannot compete in player gameplay.
 */
export function checkGamingAccess(): {
  allowed: boolean;
  redirectUrl?: string;
  role: AppRole;
  reason?: string;
} {
  const user = getCurrentUser();
  if (!user) return { allowed: true, role: 'PLAYER' };

  const role = getUserRole(user);
  if (role === 'ADMIN') {
    return {
      allowed: false,
      redirectUrl: '/admin',
      role: 'ADMIN',
      reason: 'Platform Admins manage governance and cannot enter player gameplay. Redirected to Admin Console.',
    };
  }

  return { allowed: true, role: 'PLAYER' };
}

