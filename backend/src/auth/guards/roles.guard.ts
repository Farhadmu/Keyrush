import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole, normalizeRole } from '../roles.enum';

const ROLE_HIERARCHY: Record<string, number> = {
  GUEST: 0,
  [UserRole.PLAYER]: 10,
  [UserRole.ADMIN]: 100,
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user || !user.roles || user.roles.length === 0) {
      throw new ForbiddenException('User lacks necessary permissions');
    }

    const userCanonicalRoles = user.roles.map((r: string) => normalizeRole(r));
    const requiredCanonicalRoles = requiredRoles.map((r) => normalizeRole(r));

    // Admin bypasses all checks
    if (userCanonicalRoles.includes(UserRole.ADMIN)) {
      return true;
    }

    // Direct role match or canonical match
    const hasDirectRole = requiredRoles.some((role) => user.roles.includes(role));
    const hasCanonicalRole = requiredCanonicalRoles.some((role) => userCanonicalRoles.includes(role));
    if (hasDirectRole || hasCanonicalRole) return true;

    const userMaxLevel = Math.max(...userCanonicalRoles.map((r: string) => ROLE_HIERARCHY[r] || 0));
    const minRequiredLevel = Math.min(...requiredCanonicalRoles.map((r) => ROLE_HIERARCHY[r] || 100));

    if (userMaxLevel >= minRequiredLevel && minRequiredLevel <= 10) {
      return true;
    }

    throw new ForbiddenException(`Access denied. Required role(s): ${requiredRoles.join(', ')}`);
  }
}
