import { randomInt } from 'crypto';
import { prisma } from '@/lib/prisma';
import {
  CareerEventType,
  EmploymentStatus,
  OrganisationUnitType,
  PlayerStatus,
  type CareerHistory,
  type CareerTrack,
  type Employee,
  type JobRole,
  type OrganisationUnit,
  type Player,
  type PlayerProfile,
  type SalaryBand
} from '@prisma/client';
import { buildOfferLetterNotificationData } from './notification.service';

export type HydratedEmployee = Employee & {
  organisationUnit: OrganisationUnit;
  jobRole: JobRole & {
    careerTrack: CareerTrack;
    salaryBand: SalaryBand;
  };
  careerHistories: CareerHistory[];
};

export type HydratedPlayerRecord = Player & {
  profile: PlayerProfile | null;
  employees: HydratedEmployee[];
};

const PLAYER_CACHE_TTL_MS = 60 * 1000;
const playerRecordCache = new Map<string, { data: HydratedPlayerRecord | null; expiresAt: number }>();

export function invalidatePlayerCache(supabaseAuthId?: string) {
  if (supabaseAuthId) {
    playerRecordCache.delete(supabaseAuthId);
  } else {
    playerRecordCache.clear();
  }
}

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
   * Fetch a player's full hydrated record by verified Supabase Auth user ID.
   * Uses a single SQL JOIN roundtrip (instead of 7 sequential Prisma sub-queries)
   * paired with a 60s in-memory TTL cache invalidated on any player mutation.
   */
  public static async getPlayerByAuthId(supabaseAuthId: string): Promise<HydratedPlayerRecord | null> {
    const now = Date.now();
    const cached = playerRecordCache.get(supabaseAuthId);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }

    const rows = await prisma.$queryRaw<Array<{ payload: unknown }>>`
      SELECT json_build_object(
        'id', p.id,
        'supabaseAuthId', p.supabase_auth_id,
        'fullName', p.full_name,
        'username', p.username,
        'emailSnapshot', p.email_snapshot,
        'status', p.status,
        'lastSeenAt', p.last_seen_at,
        'archivedAt', p.archived_at,
        'createdAt', p.created_at,
        'updatedAt', p.updated_at,
        'profile', CASE WHEN pr.id IS NULL THEN NULL ELSE json_build_object(
          'id', pr.id,
          'playerId', pr.player_id,
          'displayName', pr.display_name,
          'genderPresentation', pr.gender_presentation,
          'avatarModelKey', pr.avatar_model_key,
          'skinTone', pr.skin_tone,
          'hairstyle', pr.hairstyle,
          'outfitKey', pr.outfit_key,
          'outfitColor', pr.outfit_color,
          'accessories', pr.accessories,
          'avatarThumbnailUrl', pr.avatar_thumbnail_url,
          'absenceProtectionUntil', pr.absence_protection_until,
          'createdAt', pr.created_at,
          'updatedAt', pr.updated_at
        ) END,
        'employees', CASE WHEN e.id IS NULL THEN '[]'::json ELSE json_build_array(
          json_build_object(
            'id', e.id,
            'playerId', e.player_id,
            'organisationUnitId', e.organisation_unit_id,
            'careerTrackId', e.career_track_id,
            'jobRoleId', e.job_role_id,
            'currentSalary', e.current_salary,
            'performanceScore', e.performance_score,
            'experiencePoints', e.experience_points,
            'warningCount', e.warning_count,
            'status', e.status,
            'isCurrent', e.is_current,
            'hiredAt', e.hired_at,
            'hiredGameDay', e.hired_game_day,
            'terminatedAt', e.terminated_at,
            'updatedAt', e.updated_at,
            'organisationUnit', json_build_object(
              'id', ou.id,
              'code', ou.code,
              'name', ou.name,
              'unitType', ou.unit_type,
              'description', ou.description,
              'isActive', ou.is_active,
              'createdAt', ou.created_at
            ),
            'jobRole', json_build_object(
              'id', jr.id,
              'careerTrackId', jr.career_track_id,
              'level', jr.level,
              'gradeLevel', jr.grade_level,
              'title', jr.title,
              'description', jr.description,
              'salaryBandId', jr.salary_band_id,
              'promotionCriteria', jr.promotion_criteria,
              'careerTrack', json_build_object(
                'id', ct.id,
                'code', ct.code,
                'name', ct.name,
                'description', ct.description,
                'isActive', ct.is_active
              ),
              'salaryBand', json_build_object(
                'id', sb.id,
                'code', sb.code,
                'label', sb.label,
                'minSalary', sb.min_salary,
                'maxSalary', sb.max_salary,
                'currency', sb.currency,
                'effectiveFrom', sb.effective_from
              )
            ),
            'careerHistories', COALESCE((
              SELECT json_agg(
                json_build_object(
                  'id', ch.id,
                  'employeeId', ch.employee_id,
                  'eventType', ch.event_type,
                  'roleTitleSnapshot', ch.role_title_snapshot,
                  'levelSnapshot', ch.level_snapshot,
                  'unitNameSnapshot', ch.unit_name_snapshot,
                  'salarySnapshot', ch.salary_snapshot,
                  'notes', ch.notes,
                  'effectiveAt', ch.effective_at,
                  'effectiveGameDay', ch.effective_game_day
                )
                ORDER BY ch.effective_at DESC
              )
              FROM career_histories ch
              WHERE ch.employee_id = e.id
            ), '[]'::json)
          )
        ) END
      ) AS payload
      FROM players p
      LEFT JOIN player_profiles pr ON pr.player_id = p.id
      LEFT JOIN LATERAL (
        SELECT * FROM employees emp
        WHERE emp.player_id = p.id AND emp.is_current = true
        LIMIT 1
      ) e ON true
      LEFT JOIN organisation_units ou ON ou.id = e.organisation_unit_id
      LEFT JOIN job_roles jr ON jr.id = e.job_role_id AND jr.career_track_id = e.career_track_id
      LEFT JOIN career_tracks ct ON ct.id = jr.career_track_id
      LEFT JOIN salary_bands sb ON sb.id = jr.salary_band_id
      WHERE p.supabase_auth_id = ${supabaseAuthId}::uuid
      LIMIT 1
    `;

    const raw = rows[0]?.payload as HydratedPlayerRecord | undefined;
    if (!raw) {
      return null;
    }

    // Rehydrate Date timestamps from JSON
    raw.lastSeenAt = new Date(raw.lastSeenAt);
    raw.createdAt = new Date(raw.createdAt);
    raw.updatedAt = new Date(raw.updatedAt);
    if (raw.archivedAt) raw.archivedAt = new Date(raw.archivedAt);
    if (raw.profile) {
      raw.profile.createdAt = new Date(raw.profile.createdAt);
      raw.profile.updatedAt = new Date(raw.profile.updatedAt);
      if (raw.profile.absenceProtectionUntil) {
        raw.profile.absenceProtectionUntil = new Date(raw.profile.absenceProtectionUntil);
      }
    }
    for (const emp of raw.employees) {
      emp.hiredAt = new Date(emp.hiredAt);
      emp.updatedAt = new Date(emp.updatedAt);
      if (emp.terminatedAt) emp.terminatedAt = new Date(emp.terminatedAt);
      emp.organisationUnit.createdAt = new Date(emp.organisationUnit.createdAt);
      emp.jobRole.salaryBand.effectiveFrom = new Date(emp.jobRole.salaryBand.effectiveFrom);
      for (const ch of emp.careerHistories) {
        ch.effectiveAt = new Date(ch.effectiveAt);
      }
    }

    if (playerRecordCache.size > 300) playerRecordCache.clear();
    playerRecordCache.set(supabaseAuthId, {
      data: raw,
      expiresAt: now + PLAYER_CACHE_TTL_MS
    });

    return raw;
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

    const updated = await prisma.player.upsert({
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

    playerRecordCache.set(authUser.id, {
      data: updated,
      expiresAt: Date.now() + PLAYER_CACHE_TTL_MS
    });
    return updated;
  }

  /**
   * Ensure a base `Player` record exists for an authenticated Supabase user.
   * Updates `lastSeenAt` and `emailSnapshot` (non-authoritative cache).
   */
  public static async ensurePlayerRecord(authUser: AuthUserIdentity) {
    invalidatePlayerCache(authUser.id);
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

  private static readonly FALLBACK_ONBOARDING_OPTIONS = {
    careerTracks: [
      {
        code: 'COPYWRITING',
        name: 'Copywriting',
        description:
          'Craft sharp campaign headlines, scripts, brand manifestos, and witty African storytelling.',
        entryRole: {
          title: 'Junior Copywriter',
          level: 1,
          gradeLevel: 'Ignite',
          description: 'Entry-level creative writer supporting flagship brand briefs.',
          salaryBand: { minSalary: 150000, maxSalary: 220000, currency: 'NGN' }
        }
      },
      {
        code: 'ART_DIRECTION',
        name: 'Art Direction',
        description:
          'Shape visual identities, key art, layout systems, and bold campaign aesthetics.',
        entryRole: {
          title: 'Junior Art Director',
          level: 1,
          gradeLevel: 'Ignite',
          description: 'Entry-level visual designer crafting campaign boards and social art.',
          salaryBand: { minSalary: 150000, maxSalary: 220000, currency: 'NGN' }
        }
      },
      {
        code: 'BRAND_STRATEGY',
        name: 'Brand Strategy',
        description:
          'Uncover Lagos consumer insights, sharpen brand positioning, and anchor winning pitch decks.',
        entryRole: {
          title: 'Junior Brand Strategist',
          level: 1,
          gradeLevel: 'Ignite',
          description: 'Entry-level strategist conducting audience research and creative briefs.',
          salaryBand: { minSalary: 160000, maxSalary: 230000, currency: 'NGN' }
        }
      },
      {
        code: 'DIGITAL_STRATEGY',
        name: 'Digital & Social Strategy',
        description:
          'Lead viral rollouts, social storytelling, creator campaigns, and performance growth.',
        entryRole: {
          title: 'Junior Digital Strategist',
          level: 1,
          gradeLevel: 'Ignite',
          description: 'Entry-level digital planner driving social campaigns and analytics.',
          salaryBand: { minSalary: 150000, maxSalary: 220000, currency: 'NGN' }
        }
      },
      {
        code: 'ACCOUNT_MANAGEMENT',
        name: 'Account Management',
        description:
          'Bridge clients and creative teams, champion bold ideas, and keep every brief on schedule.',
        entryRole: {
          title: 'Junior Account Executive',
          level: 1,
          gradeLevel: 'Ignite',
          description: 'Entry-level client partner coordinating agency deliverables.',
          salaryBand: { minSalary: 150000, maxSalary: 220000, currency: 'NGN' }
        }
      }
    ],
    businessUnits: [
      { code: 'BU1', name: 'Business Unit 1', description: 'Flagship Creative & Brand Campaigns' },
      { code: 'BU2', name: 'Business Unit 2', description: 'Fintech, Strategy & Growth Pitches' },
      { code: 'BU3', name: 'Business Unit 3', description: 'Digital, Social & Motion Studio' },
      { code: 'BU4', name: 'Business Unit 4', description: 'Experiential & Brand Activations' }
    ]
  };

  /**
   * Load configurable onboarding options from PostgreSQL with an in-memory TTL cache
   * and fast 3s timeout fallback so `/onboarding` never hangs or fails with "track not found".
   */
  public static async getOnboardingOptions() {
    const now = Date.now();
    if (
      PlayerService.onboardingOptionsCache &&
      PlayerService.onboardingOptionsCache.expiresAt > now
    ) {
      return PlayerService.onboardingOptionsCache.data;
    }

    try {
      const dbPromise = PlayerService.fetchOnboardingOptionsFromDb();
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('DB_OPTIONS_TIMEOUT')), 3000)
      );
      const data = await Promise.race([dbPromise, timeoutPromise]);
      if (data.careerTracks.length > 0) {
        PlayerService.onboardingOptionsCache = {
          data,
          expiresAt: now + PlayerService.ONBOARDING_OPTIONS_TTL_MS
        };
        return data;
      }
    } catch (err) {
      console.warn('[PlayerService.getOnboardingOptions] Falling back to canonical tracks:', err);
    }

    // Cache fallback briefly (30s) so live DB resumes automatically once reachable
    PlayerService.onboardingOptionsCache = {
      data: PlayerService.FALLBACK_ONBOARDING_OPTIONS,
      expiresAt: now + 30 * 1000
    };
    return PlayerService.FALLBACK_ONBOARDING_OPTIONS;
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
    const onboardingResult = await prisma.$transaction(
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

        await tx.wallet.upsert({
          where: { playerId: player.id },
          update: {},
          create: {
            playerId: player.id,
            balance: 50000,
            currency: 'NGN'
          }
        });

        await tx.gameClockState.upsert({
          where: { playerId: player.id },
          update: {},
          create: {
            playerId: player.id,
            accelerationMultiplier: 2.0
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

    invalidatePlayerCache(authUser.id);
    return onboardingResult;
  }
}

