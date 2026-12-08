import { randomInt } from 'crypto';
import { prisma } from '@/lib/prisma';
import { CareerEventType, EmploymentStatus, OrganisationUnitType } from '@prisma/client';
import { buildOfferLetterNotificationData } from './notification.service';

export interface AuthUserIdentity {
  id: string;
  email?: string | null;
  fullName?: string | null;
  username?: string | null;
}

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

export function normalizeUsername(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, '').toLowerCase();
  return USERNAME_PATTERN.test(cleaned) ? cleaned : null;
}

export function extractAuthIdentity(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): AuthUserIdentity {
  const meta = user.user_metadata ?? {};
  const rawFullName = typeof meta.full_name === 'string' ? meta.full_name.trim() : null;
  const rawUsername = typeof meta.username === 'string' ? meta.username : null;
  return {
    id: user.id,
    email: user.email ?? null,
    fullName: rawFullName && rawFullName.length >= 2 ? rawFullName.slice(0, 120) : null,
    username: normalizeUsername(rawUsername)
  };
}

export interface CompleteOnboardingInput {
  displayName: string;
  genderPresentation: string;
  skinTone: string;
  hairstyle: string;
  outfitKey: string;
  outfitColor?: string;
  accessories?: string[];
  careerTrackCode: string;
  organisationUnitCode?: string;
}

/**
 * Server-Authoritative Player & Onboarding Service (Phase 1 / Phase 2 Auth & Onboarding)
 *
 * Security Invariants:
 * - Always resolves player ownership via verified Supabase Auth `user.id` -> `players.supabase_auth_id`.
 * - Never trusts client-submitted playerId, salary, role level, or employment status.
 * - All onboarding writes execute atomically inside a single `prisma.$transaction`.
 */
export class PlayerService {
  private static onboardingOptionsCache: {
    data: Awaited<ReturnType<typeof PlayerService.fetchOnboardingOptionsFromDb>>;
    expiresAt: number;
  } | null = null;

  private static readonly ONBOARDING_OPTIONS_TTL_MS = 5 * 60 * 1000;

  /**
   * Fetch a player's full Phase 1 record by verified Supabase Auth user ID.
   */
  public static async getPlayerByAuthId(supabaseAuthId: string) {
    return await prisma.player.findUnique({
      where: { supabaseAuthId },
      include: {
        profile: true,
        employees: {
          where: { isCurrent: true },
          take: 1,
          include: {
            organisationUnit: true,
            jobRole: {
              include: {
                careerTrack: true,
                salaryBand: true
              }
            },
            careerHistories: {
              orderBy: { effectiveAt: 'desc' }
            }
          }
        }
      }
    });
  }

  /**
   * Check whether a requested username is valid and not yet taken (case-insensitive).
   */
  public static async isUsernameAvailable(rawUsername: string): Promise<{
    available: boolean;
    normalized: string | null;
    reason?: string;
  }> {
    const normalized = normalizeUsername(rawUsername);
    if (!normalized) {
      return {
        available: false,
        normalized: null,
        reason: 'Username must be 3–30 characters using only letters, numbers, and underscores.'
      };
    }

    const existing = await prisma.player.findFirst({
      where: {
        username: {
          equals: normalized,
          mode: 'insensitive'
        }
      },
      select: { id: true }
    });

    if (existing) {
      return {
        available: false,
        normalized,
        reason: 'That username is already taken. Please choose another.'
      };
    }

    const pendingAuthClaim = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id::text AS id
      FROM auth.users
      WHERE deleted_at IS NULL
        AND LOWER(raw_user_meta_data->>'username') = ${normalized}
      LIMIT 1
    `;

    if (pendingAuthClaim.length > 0) {
      return {
        available: false,
        normalized,
        reason: 'That username is already taken. Please choose another.'
      };
    }

    return { available: true, normalized };
  }

  /**
   * Server-only helper to resolve a player's email snapshot from a username for login.
   * Falls back to `auth.users` metadata for recently registered accounts awaiting first sync.
   * Never expose the returned email to unauthenticated clients.
   */
  public static async findEmailByUsername(rawUsername: string): Promise<string | null> {
    const normalized = normalizeUsername(rawUsername);
    if (!normalized) return null;

    const player = await prisma.player.findFirst({
      where: {
        username: {
          equals: normalized,
          mode: 'insensitive'
        }
      },
      select: { emailSnapshot: true }
    });

    if (player?.emailSnapshot) {
      return player.emailSnapshot;
    }

    const authRows = await prisma.$queryRaw<Array<{ email: string | null }>>`
      SELECT email
      FROM auth.users
      WHERE deleted_at IS NULL
        AND LOWER(raw_user_meta_data->>'username') = ${normalized}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    return authRows[0]?.email ?? null;
  }

  /**
   * Ensure a base `Player` record exists and return the full hydrated player record.
   * Uses a fast read-only lookup first to avoid unnecessary write locks on every render.
   */
  public static async ensureAndGetPlayer(authUser: AuthUserIdentity) {
    const normalizedUsername = normalizeUsername(authUser.username);
    const trimmedName = authUser.fullName?.trim() || null;

    const existing = await PlayerService.getPlayerByAuthId(authUser.id);
    const needsSync =
      !existing ||
      (authUser.email != null && existing.emailSnapshot !== authUser.email) ||
      (trimmedName != null && existing.fullName !== trimmedName) ||
      (normalizedUsername != null && existing.username !== normalizedUsername);

    if (!needsSync && existing) {
      return existing;
    }

    return await prisma.player.upsert({
      where: { supabaseAuthId: authUser.id },
      update: {
        emailSnapshot: authUser.email ?? undefined,
        ...(trimmedName ? { fullName: trimmedName } : {}),
        ...(normalizedUsername ? { username: normalizedUsername } : {}),
        lastSeenAt: new Date()
      },
      create: {
        supabaseAuthId: authUser.id,
        fullName: trimmedName,
        username: normalizedUsername,
        emailSnapshot: authUser.email ?? null,
        lastSeenAt: new Date()
      },
      include: {
        profile: true,
        employees: {
          where: { isCurrent: true },
          take: 1,
          include: {
            organisationUnit: true,
            jobRole: {
              include: {
                careerTrack: true,
                salaryBand: true
              }
            },
            careerHistories: {
              orderBy: { effectiveAt: 'desc' }
            }
          }
        }
      }
    });
  }

  /**
   * Ensure a base `Player` record exists for an authenticated Supabase user.
   * Updates `lastSeenAt` and `emailSnapshot` (non-authoritative cache).
   */
  public static async ensurePlayerRecord(authUser: AuthUserIdentity) {
    return await prisma.player.upsert({
      where: { supabaseAuthId: authUser.id },
      update: {
        emailSnapshot: authUser.email ?? undefined,
        lastSeenAt: new Date()
      },
      create: {
        supabaseAuthId: authUser.id,
        emailSnapshot: authUser.email ?? null,
        lastSeenAt: new Date()
      }
    });
  }

  /**
   * Load configurable onboarding options from PostgreSQL with a 5-minute in-memory TTL cache
   * so repeated visits to `/onboarding` do not incur remote database latency.
   */
  public static async getOnboardingOptions() {
    const now = Date.now();
    if (
      PlayerService.onboardingOptionsCache &&
      PlayerService.onboardingOptionsCache.expiresAt > now
    ) {
      return PlayerService.onboardingOptionsCache.data;
    }

    const data = await PlayerService.fetchOnboardingOptionsFromDb();
    PlayerService.onboardingOptionsCache = {
      data,
      expiresAt: now + PlayerService.ONBOARDING_OPTIONS_TTL_MS
    };
    return data;
  }

  private static async fetchOnboardingOptionsFromDb() {
    const [tracks, businessUnits] = await Promise.all([
      prisma.careerTrack.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        include: {
          jobRoles: {
            where: { level: 1 },
            include: { salaryBand: true },
            take: 1
          }
        }
      }),
      prisma.organisationUnit.findMany({
        where: {
          isActive: true,
          unitType: OrganisationUnitType.BUSINESS_UNIT
        },
        orderBy: { code: 'asc' }
      })
    ]);

    return {
      careerTracks: tracks.map((t) => ({
        code: t.code,
        name: t.name,
        description: t.description,
        entryRole: t.jobRoles[0]
          ? {
              title: t.jobRoles[0].title,
              level: t.jobRoles[0].level,
              gradeLevel: t.jobRoles[0].gradeLevel,
              description: t.jobRoles[0].description,
              salaryBand: {
                minSalary: t.jobRoles[0].salaryBand.minSalary,
                maxSalary: t.jobRoles[0].salaryBand.maxSalary,
                currency: t.jobRoles[0].salaryBand.currency
              }
            }
          : null
      })),
      businessUnits: businessUnits.map((u) => ({
        code: u.code,
        name: u.name,
        description: u.description
      }))
    };
  }

  /**
   * Complete character creation & entry-level recruitment atomically.
   * Performs read-only catalog & BU headcount lookups before the transaction so
   * only atomic writes run inside `prisma.$transaction`.
   */
  public static async completeOnboarding(
    authUser: AuthUserIdentity,
    input: CompleteOnboardingInput
  ) {
    // 1. Read-only lookups in parallel outside the transaction to minimize lock/round-trip time
    const [track, activeBusinessUnits, roleHeadcounts] = await Promise.all([
      prisma.careerTrack.findUnique({
        where: { code: input.careerTrackCode, isActive: true },
        include: {
          jobRoles: {
            where: { level: 1 },
            include: { salaryBand: true },
            take: 1
          }
        }
      }),
      prisma.organisationUnit.findMany({
        where: {
          isActive: true,
          unitType: OrganisationUnitType.BUSINESS_UNIT
        },
        orderBy: { code: 'asc' }
      }),
      prisma.employee.groupBy({
        by: ['organisationUnitId', 'careerTrackId'],
        where: { isCurrent: true },
        _count: { _all: true }
      })
    ]);

    if (!track) {
      throw new Error(`Invalid or inactive career track: ${input.careerTrackCode}`);
    }

    const entryRole = track.jobRoles[0];
    if (!entryRole) {
      throw new Error(`Entry-level role not configured for track: ${track.code}`);
    }

    if (activeBusinessUnits.length === 0) {
      throw new Error('No active business units are configured for placement.');
    }

    // Build per-BU role headcounts; Brand Management deliberately trails other roles by >= 2 in a BU
    const brandMgmtTrackId = track.code === 'BRAND_MANAGEMENT' ? track.id : null;

    const unitMetrics = activeBusinessUnits.map((u) => {
      const unitRows = roleHeadcounts.filter((r) => r.organisationUnitId === u.id);
      let brandMgmtCount = 0;
      let maxOtherRoleCount = 0;
      let otherRolesTotal = 0;

      for (const r of unitRows) {
        if (brandMgmtTrackId && r.careerTrackId === brandMgmtTrackId) {
          brandMgmtCount += r._count._all;
        } else {
          otherRolesTotal += r._count._all;
          if (r._count._all > maxOtherRoleCount) {
            maxOtherRoleCount = r._count._all;
          }
        }
      }

      return {
        unit: u,
        brandMgmtCount,
        maxOtherRoleCount,
        otherRolesTotal,
        totalCount: brandMgmtCount + otherRolesTotal
      };
    });

    let candidateUnits: typeof activeBusinessUnits;

    if (track.code === 'BRAND_MANAGEMENT') {
      // Prefer BUs where Brand Management trails the highest other role count by at least 2 (-2 rule)
      const trailingEligible = unitMetrics.filter(
        (m) => m.brandMgmtCount <= m.maxOtherRoleCount - 2
      );

      if (trailingEligible.length > 0) {
        const minBm = Math.min(...trailingEligible.map((m) => m.brandMgmtCount));
        candidateUnits = trailingEligible
          .filter((m) => m.brandMgmtCount <= minBm + 1)
          .map((m) => m.unit);
      } else {
        // Bootstrap fallback when no BU has >=2 in another role yet: lowest Brand Management, then highest other roles
        const minBm = Math.min(...unitMetrics.map((m) => m.brandMgmtCount));
        const leastBm = unitMetrics.filter((m) => m.brandMgmtCount === minBm);
        const maxOther = Math.max(...leastBm.map((m) => m.otherRolesTotal));
        candidateUnits = leastBm
          .filter((m) => m.otherRolesTotal === maxOther)
          .map((m) => m.unit);
      }
    } else {
      const minHeadcount = Math.min(...unitMetrics.map((m) => m.totalCount));
      candidateUnits = unitMetrics
        .filter((m) => m.totalCount <= minHeadcount + 1)
        .map((m) => m.unit);
    }

    const pool = candidateUnits.length > 0 ? candidateUnits : activeBusinessUnits;
    const orgUnit = pool[randomInt(pool.length)];
    const startingSalary = entryRole.salaryBand.minSalary;

    // 2. Atomic all-or-nothing writes inside a single transaction (15s timeout for remote DB latency)
    return await prisma.$transaction(
      async (tx) => {
        const normalizedUsername = normalizeUsername(authUser.username);
        const trimmedName = authUser.fullName?.trim() || null;

        const player = await tx.player.upsert({
          where: { supabaseAuthId: authUser.id },
          update: {
            emailSnapshot: authUser.email ?? undefined,
            ...(trimmedName ? { fullName: trimmedName } : {}),
            ...(normalizedUsername ? { username: normalizedUsername } : {}),
            lastSeenAt: new Date()
          },
          create: {
            supabaseAuthId: authUser.id,
            fullName: trimmedName,
            username: normalizedUsername,
            emailSnapshot: authUser.email ?? null,
            lastSeenAt: new Date()
          },
          include: {
            profile: true,
            employees: { where: { isCurrent: true } }
          }
        });

        if (player.profile && player.employees.length > 0) {
          throw new Error('Player onboarding has already been completed.');
        }

        const profile = player.profile
          ? player.profile
          : await tx.playerProfile.create({
              data: {
                playerId: player.id,
                displayName: input.displayName.trim(),
                genderPresentation: input.genderPresentation,
                avatarModelKey: 'player-character',
                skinTone: input.skinTone,
                hairstyle: input.hairstyle,
                outfitKey: input.outfitKey,
                outfitColor: input.outfitColor ?? 'x3m_crimson',
                accessories: input.accessories ?? []
              }
            });

        const employee = await tx.employee.create({
          data: {
            playerId: player.id,
            organisationUnitId: orgUnit.id,
            careerTrackId: track.id,
            jobRoleId: entryRole.id,
            currentSalary: startingSalary,
            status: EmploymentStatus.PROBATION,
            isCurrent: true,
            hiredGameDay: 1
          }
        });

        const historyEntry = await tx.careerHistory.create({
          data: {
            employeeId: employee.id,
            eventType: CareerEventType.HIRED,
            roleTitleSnapshot: entryRole.title,
            levelSnapshot: entryRole.level,
            unitNameSnapshot: orgUnit.code,
            salarySnapshot: startingSalary,
            effectiveGameDay: 1,
            notes: `Joined X3M Ideas as ${entryRole.title} (${entryRole.gradeLevel} grade); assigned to ${orgUnit.name}.`
          }
        });

        const offerData = buildOfferLetterNotificationData({
          playerName: player.fullName || profile.displayName,
          jobTitle: entryRole.title,
          businessUnit: orgUnit.name,
          careerLevel: entryRole.gradeLevel,
          salary: startingSalary,
          hiredAt: employee.hiredAt
        });

        await tx.notification.create({
          data: {
            playerId: player.id,
            type: offerData.type,
            title: offerData.title,
            message: offerData.message,
            payload: offerData.payload,
            isRead: false
          }
        });

        return {
          player: {
            id: player.id,
            supabaseAuthId: player.supabaseAuthId,
            status: player.status
          },
          profile,
          employee: {
            ...employee,
            organisationUnit: orgUnit,
            jobRole: {
              ...entryRole,
              careerTrack: track
            }
          },
          historyEntry
        };
      },
      { maxWait: 10000, timeout: 15000 }
    );
  }
}

