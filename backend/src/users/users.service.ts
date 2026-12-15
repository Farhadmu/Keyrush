import { Injectable, NotFoundException, BadRequestException, ForbiddenException, OnModuleInit, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as argon2 from '@node-rs/argon2';
import * as crypto from 'crypto';
import { User, UserDocument, UserStatus } from './schemas/user.schema';
import { Profile, ProfileDocument } from './schemas/profile.schema';
import { BlockedEmail, BlockedEmailDocument } from './schemas/blocked-email.schema';
import { Session, SessionDocument } from '../auth/schemas/session.schema';
import { UserRole, normalizeRole } from '../auth/roles.enum';
import { AuditService } from '../common/audit/audit.service';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Profile.name) private profileModel: Model<ProfileDocument>,
    @InjectModel(BlockedEmail.name) private blockedEmailModel: Model<BlockedEmailDocument>,
    @InjectModel(Session.name) private sessionModel: Model<SessionDocument>,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  async onModuleInit() {
    await this.migrateLegacyRoles();
    await this.seedDefaultRoles();
  }

  async migrateLegacyRoles() {
    try {
      await this.userModel.updateMany(
        { roles: { $in: ['SUPER_ADMIN', 'PLATFORM_MODERATOR'] } },
        { $set: { roles: [UserRole.ADMIN] } },
      );
      await this.userModel.updateMany(
        { roles: { $nin: [UserRole.ADMIN, UserRole.PLAYER] } },
        { $set: { roles: [UserRole.PLAYER] } },
      );
      await this.userModel.updateMany(
        { roles: { $in: ['USER', 'ORGANIZER', 'ORGANIZATION_ADMIN', 'ORGANIZATION_MODERATOR', 'COMPETITION_ADMIN', 'TEAM_CAPTAIN'] } },
        { $set: { roles: [UserRole.PLAYER] } },
      );
    } catch (err: any) {
      this.logger.warn(`Role migration notice: ${err.message}`);
    }
  }

  async seedDefaultRoles() {
    const defaultAccounts = [
      {
        username: 'admin',
        email: 'admin@keyrush.io',
        password: process.env.ADMIN_DEFAULT_PASSWORD || 'AdminKeyrush2026!',
        roles: [UserRole.ADMIN],
        displayName: 'KEYRUSH Master Admin',
        rank: 'GRANDMASTER',
        level: 50,
      },
      {
        username: 'pro_player',
        email: 'player@keyrush.io',
        password: process.env.PLAYER_DEFAULT_PASSWORD || 'PlayerKeyrush2026!',
        roles: [UserRole.PLAYER],
        displayName: 'Pro Racer Alpha',
        rank: 'ROOKIE',
        level: 10,
      },
    ];

    for (const acc of defaultAccounts) {
      try {
        const existing = await this.userModel.findOne({
          $or: [{ email: acc.email.toLowerCase() }, { username: acc.username }],
        });

        if (!existing) {
          const passwordHash = await argon2.hash(acc.password, {
            memoryCost: 19456,
            timeCost: 2,
            outputLen: 32,
            parallelism: 1,
          });

          const user = new this.userModel({
            username: acc.username,
            email: acc.email.toLowerCase(),
            passwordHash,
            country: 'BD',
            languagePreference: 'EN',
            roles: acc.roles,
            status: UserStatus.ACTIVE,
            isEmailVerified: true,
            lastLoginAt: new Date(),
          });
          await user.save();

          await this.profileModel.findOneAndUpdate(
            { userId: user._id },
            {
              $setOnInsert: {
                userId: user._id,
                displayName: acc.displayName,
                rank: acc.rank,
                level: acc.level,
                xp: acc.level * 1000,
                selectedCarId: 'car_cyber_phantom',
                stats: {
                  totalRaces: 0,
                  wins: 0,
                  losses: 0,
                  bestWpm: 0,
                  averageWpm: 0,
                  averageAccuracy: 0,
                  totalPracticeTimeMs: 0,
                },
              },
            },
            { upsert: true },
          );

          this.logger.log(`Seeded default role account: ${acc.email} (${acc.roles.join(', ')})`);
        } else {
          const missingRole = acc.roles.some((r) => !existing.roles.includes(r));
          if (missingRole) {
            existing.roles = Array.from(new Set([...existing.roles, ...acc.roles]));
            await existing.save();
            this.logger.log(`Updated roles for existing account: ${acc.email} -> ${existing.roles.join(', ')}`);
          }
        }
      } catch (err: any) {
        this.logger.warn(`Could not seed role account ${acc.username}: ${err.message}`);
      }
    }
  }

  async getProfileByUsername(username: string) {
    const user = await this.userModel.findOne({ username }).select('-passwordHash');
    if (!user) throw new NotFoundException('Player not found');
    const profile = await this.profileModel.findOne({ userId: user._id });
    return { user, profile };
  }

  async getProfileByUserId(userId: string) {
    const user = await this.userModel.findById(userId).select('-passwordHash');
    if (!user) throw new NotFoundException('User not found');
    const profile = await this.profileModel.findOne({ userId: user._id });
    return { user, profile };
  }

  async updateProfile(
    userId: string,
    data: {
      displayName?: string;
      bio?: string;
      avatarUrl?: string;
      country?: string;
      university?: string;
      languagePreference?: string;
      selectedCarId?: string;
    },
  ) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (data.country) user.country = data.country;
    if (data.university !== undefined) {
      user.university = String(data.university || '').trim().slice(0, 140);
    }
    if (data.languagePreference) user.languagePreference = data.languagePreference;
    await user.save();

    const updateFields: any = {};
    if (data.displayName !== undefined) updateFields.displayName = String(data.displayName).slice(0, 40);
    if (data.bio !== undefined) updateFields.bio = String(data.bio).slice(0, 300);
    if (data.avatarUrl !== undefined) {
      const cleaned = String(data.avatarUrl || '').trim();
      const isValidAvatar =
        cleaned === '' ||
        cleaned.startsWith('https://') ||
        cleaned.startsWith('http://') ||
        cleaned.startsWith('/assets/') ||
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(cleaned);
      if (!isValidAvatar || cleaned.length > 450000) {
        throw new BadRequestException('Invalid profile image format or size exceeds limit (~300KB).');
      }
      if (cleaned) updateFields.avatarUrl = cleaned;
    }
    if (data.selectedCarId !== undefined) updateFields.selectedCarId = data.selectedCarId;

    const profile = await this.profileModel.findOneAndUpdate(
      { userId: user._id },
      { $set: updateFields },
      { new: true },
    );

    const safeUser = user.toObject();
    delete (safeUser as any).passwordHash;
    return { user: safeUser, profile };
  }

  async updateCarSelection(userId: string, carId: string) {
    const profile = await this.profileModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { selectedCarId: carId },
      { new: true },
    );
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  // Admin User Management
  async getAllUsers(options: { search?: string; role?: string; status?: string; limit?: number; page?: number }) {
    const query: any = {};
    if (options.search) {
      query.$or = [
        { username: { $regex: options.search, $options: 'i' } },
        { email: { $regex: options.search, $options: 'i' } },
      ];
    }
    if (options.role) query.roles = options.role;
    if (options.status) query.status = options.status;

    const limit = options.limit || 50;
    const page = options.page || 1;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.userModel.find(query).select('-passwordHash').skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.userModel.countDocuments(query),
    ]);

    return {
      users,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateUserStatus(userId: string, status: string, actor?: { userId?: string; username?: string }) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    const oldStatus = user.status;
    user.status = status;
    const saved = await user.save();

    if (this.auditService) {
      await this.auditService.logAction({
        actorId: actor?.userId,
        actorUsername: actor?.username || 'ADMIN',
        action: 'USER_STATUS_UPDATED',
        resource: 'USER',
        resourceId: user._id.toString(),
        details: { oldStatus, newStatus: status, username: user.username },
      });
    }

    return saved;
  }

  async updateUserRoles(userId: string, roles: string[], actor?: { userId?: string; username?: string }) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    // Canonical two-role validation (PLAYER & ADMIN only)
    const validRoles = [UserRole.PLAYER, UserRole.ADMIN];
    const normalized = Array.from(new Set(roles.map((r) => normalizeRole(r))));
    for (const r of normalized) {
      if (!validRoles.includes(r as UserRole)) {
        throw new BadRequestException(`Invalid canonical role specified: ${r}`);
      }
    }
    const oldRoles = [...user.roles];
    user.roles = normalized;
    const saved = await user.save();

    if (this.auditService) {
      await this.auditService.logAction({
        actorId: actor?.userId,
        actorUsername: actor?.username || 'ADMIN',
        action: 'USER_ROLES_UPDATED',
        resource: 'USER',
        resourceId: user._id.toString(),
        details: { oldRoles, newRoles: normalized, username: user.username },
      });
    }

    return saved;
  }

  /**
   * Self-service account deletion from user Settings (requires current password confirmation).
   */
  async deleteMyAccount(userId: string, password: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User account not found');
    if (user.roles?.includes(UserRole.ADMIN)) {
      throw new BadRequestException('Administrator accounts cannot be self-deleted via user settings.');
    }
    if (!password) {
      throw new BadRequestException('Current password is required to delete your account.');
    }

    let isMatch = false;
    if (user.passwordHash?.startsWith('$argon2')) {
      try {
        isMatch = await argon2.verify(user.passwordHash, password);
      } catch {
        isMatch = false;
      }
    } else if (user.passwordHash?.includes(':')) {
      const [salt, key] = user.passwordHash.split(':');
      if (salt && key) {
        const testHash = crypto.scryptSync(password, salt, 64).toString('hex');
        isMatch = crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(testHash, 'hex'));
      }
    }

    if (!isMatch) {
      throw new ForbiddenException('Incorrect password. Account deletion canceled.');
    }

    const deletedUsername = user.username;
    const deletedEmail = user.email;
    await Promise.all([
      this.sessionModel.deleteMany({ userId: user._id }),
      this.profileModel.deleteMany({ userId: user._id }),
      this.userModel.deleteOne({ _id: user._id }),
    ]);

    if (this.auditService) {
      await this.auditService.logAction({
        actorId: userId,
        actorUsername: deletedUsername,
        action: 'USER_SELF_DELETED_ACCOUNT',
        resource: 'USER',
        resourceId: userId,
        details: { username: deletedUsername, email: deletedEmail },
      });
    }

    return { success: true, message: 'Your account has been permanently deleted.' };
  }

  /**
   * Admin permanent user deletion + optional permanent email block.
   */
  async deleteUserByAdmin(
    targetUserId: string,
    options: { blockEmail?: boolean; reason?: string } = {},
    actor?: { userId?: string; username?: string },
  ) {
    if (actor?.userId && String(actor.userId) === String(targetUserId)) {
      throw new BadRequestException('Administrators cannot delete their own active account.');
    }

    const user = await this.userModel.findById(targetUserId);
    if (!user) throw new NotFoundException('User not found');

    const normalizedEmail = user.email.toLowerCase().trim();
    const deletedUsername = user.username;

    if (options.blockEmail) {
      await this.blockedEmailModel.findOneAndUpdate(
        { email: normalizedEmail },
        {
          $set: {
            email: normalizedEmail,
            reason: options.reason || 'Deleted & email blocked by platform administrator',
            blockedByAdminId: actor?.userId ? new Types.ObjectId(actor.userId) : null,
            blockedByUsername: actor?.username || 'ADMIN',
          },
        },
        { upsert: true, new: true },
      );
    }

    await Promise.all([
      this.sessionModel.deleteMany({ userId: user._id }),
      this.profileModel.deleteMany({ userId: user._id }),
      this.userModel.deleteOne({ _id: user._id }),
    ]);

    if (this.auditService) {
      await this.auditService.logAction({
        actorId: actor?.userId,
        actorUsername: actor?.username || 'ADMIN',
        action: options.blockEmail ? 'ADMIN_DELETE_AND_BLOCK_EMAIL' : 'ADMIN_DELETE_USER',
        resource: 'USER',
        resourceId: targetUserId,
        details: {
          username: deletedUsername,
          email: normalizedEmail,
          emailBlocked: !!options.blockEmail,
          reason: options.reason || '',
        },
      });
    }

    return {
      success: true,
      deletedUserId: targetUserId,
      emailBlocked: !!options.blockEmail,
      email: normalizedEmail,
    };
  }

  async getBlockedEmails() {
    return this.blockedEmailModel.find().sort({ createdAt: -1 }).lean();
  }

  async blockEmailByAdmin(
    email: string,
    reason?: string,
    actor?: { userId?: string; username?: string },
  ) {
    const normalized = String(email || '').toLowerCase().trim();
    if (!normalized || !normalized.includes('@')) {
      throw new BadRequestException('A valid email address is required.');
    }

    // Prevent blocking the requesting admin's own email
    const actorUser = actor?.userId ? await this.userModel.findById(actor.userId) : null;
    if (actorUser && actorUser.email.toLowerCase() === normalized) {
      throw new BadRequestException('You cannot block your own administrator email address.');
    }

    const blockedDoc = await this.blockedEmailModel.findOneAndUpdate(
      { email: normalized },
      {
        $set: {
          email: normalized,
          reason: reason || 'Email permanently blocked by platform administrator',
          blockedByAdminId: actor?.userId ? new Types.ObjectId(actor.userId) : null,
          blockedByUsername: actor?.username || 'ADMIN',
        },
      },
      { upsert: true, new: true },
    );

    // If an active account currently holds this email, ban it and revoke sessions immediately
    const existing = await this.userModel.findOne({ email: normalized });
    if (existing) {
      existing.status = UserStatus.BANNED;
      await existing.save();
      await this.sessionModel.updateMany({ userId: existing._id }, { isRevoked: true });
    }

    if (this.auditService) {
      await this.auditService.logAction({
        actorId: actor?.userId,
        actorUsername: actor?.username || 'ADMIN',
        action: 'ADMIN_BLOCK_EMAIL',
        resource: 'BLOCKED_EMAIL',
        resourceId: normalized,
        details: { email: normalized, reason: blockedDoc.reason, bannedExistingUser: !!existing },
      });
    }

    return blockedDoc;
  }

  async unblockEmailByAdmin(email: string, actor?: { userId?: string; username?: string }) {
    const normalized = decodeURIComponent(String(email || '')).toLowerCase().trim();
    const res = await this.blockedEmailModel.deleteOne({ email: normalized });
    if (res.deletedCount === 0) {
      throw new NotFoundException('Blocked email record not found');
    }

    if (this.auditService) {
      await this.auditService.logAction({
        actorId: actor?.userId,
        actorUsername: actor?.username || 'ADMIN',
        action: 'ADMIN_UNBLOCK_EMAIL',
        resource: 'BLOCKED_EMAIL',
        resourceId: normalized,
        details: { email: normalized },
      });
    }

    return { success: true, unblockedEmail: normalized };
  }
}
