import { prisma } from '@/lib/prisma';
import { invalidatePlayerCache } from './player.service';
import { BriefAssessmentService } from './brief-assessment.service';
import {
  CareerEventType,
  SalaryNegotiationContext,
  SalaryNegotiationStatus
} from '@prisma/client';

export interface Phase1PromotionCriteria {
  minPerformanceScore: number;
  minTenureGameDays: number;
}

export interface PromotionEligibility {
  isEligible: boolean;
  currentLevel: number;
  nextLevel: number | null;
  nextGradeLevel: string | null;
  nextRoleTitle: string | null;
  nextSalaryBand: {
    minSalary: number;
    maxSalary: number;
    currency: string;
  } | null;
  gradeBreakdown: {
    briefsScore: number;
    briefsWeight: number;
    attendanceScore: number;
    attendanceWeight: number;
    engagementScore: number;
    engagementWeight: number;
    compositeScore: number;
  };
  requirements: {
    performanceScore: { current: number; required: number; met: boolean };
    tenureGameDays: { current: number; required: number; met: boolean };
    mandatoryBriefs: { completed: number; required: number; met: boolean };
    attendance: { current: number; required: number; met: boolean };
  };
  summary: string;
}

const REQUIRED_PROMOTION_AGGREGATE_SCORE = 90;
const REQUIRED_PROMOTION_ATTENDANCE_PERCENT = 75;
const PROMOTION_WEIGHT_BRIEFS = 0.6;
const PROMOTION_WEIGHT_ATTENDANCE = 0.25;
const PROMOTION_WEIGHT_ENGAGEMENT = 0.15;

const MINIMUM_PROMOTION_TENURE_DAYS = 45;

const DEFAULT_PHASE1_THRESHOLDS: Record<number, Phase1PromotionCriteria> = {
  2: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS },
  3: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS },
  4: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS },
  5: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS },
  6: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS },
  7: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS },
  8: { minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE, minTenureGameDays: 60 }
};

function parseCriteria(raw: unknown, nextLevel: number): Phase1PromotionCriteria {
  const fallback = DEFAULT_PHASE1_THRESHOLDS[nextLevel] ?? {
    minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE,
    minTenureGameDays: MINIMUM_PROMOTION_TENURE_DAYS
  };
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const rawTenure =
    typeof obj.minTenureGameDays === 'number' ? obj.minTenureGameDays : fallback.minTenureGameDays;
  return {
    minPerformanceScore: REQUIRED_PROMOTION_AGGREGATE_SCORE,
    minTenureGameDays: Math.max(MINIMUM_PROMOTION_TENURE_DAYS, rawTenure)
  };
}

/**
 * Phase 1 Career Service
 * Aligned strictly with Phase 1 foundational models:
 * Employee, OrganisationUnit, CareerTrack, JobRole, SalaryBand, CareerHistory.
 *
 * Note: Brief-completion counts and HR commendation records will be layered in during Phase 2.
 */
export class CareerService {
  /**
   * Fetch an employee's current career overview including role, track, unit, salary band, and history.
   */
  public static async getEmployeeCareerOverview(employeeId: string) {
    return await prisma.employee.findUnique({
      where: { id: employeeId },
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
    });
  }

  /**
   * Evaluate Phase 1 promotion eligibility using performance score and in-game tenure days.
   */
  public static async evaluatePromotionEligibility(
    employeeId: string,
    currentGameDay: number,
    mandatoryBriefsOverride?: { completed: number; required: number },
    attendancePercentOverride?: number,
    engagementScoreOverride?: number
  ): Promise<PromotionEligibility> {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        organisationUnit: true,
        jobRole: {
          include: {
            careerTrack: true,
            salaryBand: true
          }
        }
      }
    });

    if (!employee) {
      throw new Error(`Employee not found: ${employeeId}`);
    }

    const currentLevel = employee.jobRole.level;
    const nextRole = await prisma.jobRole.findUnique({
      where: {
        careerTrackId_level: {
          careerTrackId: employee.careerTrackId,
          level: currentLevel + 1
        }
      },
      include: { salaryBand: true }
    });

    const briefsScore = Math.max(0, Math.min(100, Math.round(employee.performanceScore)));
    const attendanceScore =
      typeof attendancePercentOverride === 'number'
        ? Math.max(0, Math.min(100, Math.round(attendancePercentOverride)))
        : 100;
    const engagementScore =
      typeof engagementScoreOverride === 'number'
        ? Math.max(0, Math.min(100, Math.round(engagementScoreOverride)))
        : 100;
    const compositeScore = Math.round(
      briefsScore * PROMOTION_WEIGHT_BRIEFS +
        attendanceScore * PROMOTION_WEIGHT_ATTENDANCE +
        engagementScore * PROMOTION_WEIGHT_ENGAGEMENT
    );
    const gradeBreakdown = {
      briefsScore,
      briefsWeight: 60,
      attendanceScore,
      attendanceWeight: 25,
      engagementScore,
      engagementWeight: 15,
      compositeScore
    };

    if (!nextRole) {
      return {
        isEligible: false,
        currentLevel,
        nextLevel: null,
        nextGradeLevel: null,
        nextRoleTitle: null,
        nextSalaryBand: null,
        gradeBreakdown,
        requirements: {
          performanceScore: { current: compositeScore, required: 0, met: true },
          tenureGameDays: { current: Math.max(0, currentGameDay - employee.hiredGameDay), required: 0, met: true },
          mandatoryBriefs: { completed: 0, required: 0, met: true },
          attendance: { current: attendanceScore, required: REQUIRED_PROMOTION_ATTENDANCE_PERCENT, met: true }
        },
        summary: 'Maximum career level achieved in this track.'
      };
    }

    const criteria = parseCriteria(employee.jobRole.promotionCriteria, nextRole.level);
    const currentPerformance = compositeScore;
    const currentTenureGameDays = Math.max(0, currentGameDay - employee.hiredGameDay);

    const perfMet = currentPerformance >= criteria.minPerformanceScore;
    const tenureMet = currentTenureGameDays >= criteria.minTenureGameDays;
    const resolvedMandatory =
      mandatoryBriefsOverride ??
      (await BriefAssessmentService.getMandatoryBriefsGate(employee.id));
    const mandatoryBriefs = resolvedMandatory
      ? {
          completed: resolvedMandatory.completed,
          required: resolvedMandatory.required,
          met: resolvedMandatory.completed >= resolvedMandatory.required
        }
      : { completed: 0, required: 0, met: true };
    const attendance =
      typeof attendancePercentOverride === 'number'
        ? {
            current: attendanceScore,
            required: REQUIRED_PROMOTION_ATTENDANCE_PERCENT,
            met: attendanceScore >= REQUIRED_PROMOTION_ATTENDANCE_PERCENT
          }
        : {
            current: attendanceScore,
            required: REQUIRED_PROMOTION_ATTENDANCE_PERCENT,
            met: true
          };
    const isEligible = perfMet && tenureMet && mandatoryBriefs.met && attendance.met;

    const unmetReasons: string[] = [];
    if (!perfMet) {
      unmetReasons.push(
        `composite promotion grade (${compositeScore}%) must reach ${criteria.minPerformanceScore}% (Briefs 60%, Attendance 25%, Office Engagement 15%)`
      );
    }
    if (!mandatoryBriefs.met) {
      unmetReasons.push('all mandatory briefs for this level must be completed');
    }
    if (!attendance.met) {
      unmetReasons.push(`attendance must be at least ${REQUIRED_PROMOTION_ATTENDANCE_PERCENT}%`);
    }
    if (!tenureMet) {
      unmetReasons.push(`minimum tenure of ${criteria.minTenureGameDays} days required`);
    }

    return {
      isEligible,
      currentLevel,
      nextLevel: nextRole.level,
      nextGradeLevel: nextRole.gradeLevel,
      nextRoleTitle: nextRole.title,
      nextSalaryBand: {
        minSalary: nextRole.salaryBand.minSalary,
        maxSalary: nextRole.salaryBand.maxSalary,
        currency: nextRole.salaryBand.currency
      },
      gradeBreakdown,
      requirements: {
        performanceScore: {
          current: currentPerformance,
          required: criteria.minPerformanceScore,
          met: perfMet
        },
        tenureGameDays: {
          current: currentTenureGameDays,
          required: criteria.minTenureGameDays,
          met: tenureMet
        },
        mandatoryBriefs,
        attendance
      },
      summary: isEligible
        ? `Ready for promotion to ${nextRole.title} (${nextRole.gradeLevel})!`
        : `Not eligible yet for ${nextRole.title} (${nextRole.gradeLevel}): ${unmetReasons.join('; ')}.`
    };
  }

  /**
   * Execute an authoritative Phase 1 promotion transaction.
   * Clamps negotiatedSalary strictly within the target role's fictional game salary band
   * and records an immutable CareerHistory snapshot.
   */
  public static async executePromotion(
    employeeId: string,
    currentGameDay: number,
    negotiatedSalary?: number,
    fromNegotiation = false
  ) {
    const eligibility = await this.evaluatePromotionEligibility(employeeId, currentGameDay);
    if (!eligibility.isEligible || !eligibility.nextLevel) {
      throw new Error(`Employee is not eligible for promotion: ${eligibility.summary}`);
    }

    const result = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id: employeeId },
        include: {
          organisationUnit: true,
          jobRole: true
        }
      });

      if (!employee) {
        throw new Error('Employee not found');
      }

      const nextRole = await tx.jobRole.findUnique({
        where: {
          careerTrackId_level: {
            careerTrackId: employee.careerTrackId,
            level: eligibility.nextLevel!
          }
        },
        include: { salaryBand: true }
      });

      if (!nextRole) {
        throw new Error(`Target role for level ${eligibility.nextLevel} not found in track.`);
      }

      // Server-authoritative salary determination (exact agreed HR offer if from negotiation, else band-clamped)
      const requested = negotiatedSalary ?? nextRole.salaryBand.minSalary;
      const approvedSalary = fromNegotiation
        ? Math.max(employee.currentSalary, Math.round(requested))
        : Math.min(
            nextRole.salaryBand.maxSalary,
            Math.max(nextRole.salaryBand.minSalary, Math.round(requested))
          );

      // 1. Update employee to next role in the same career track (respecting composite FK)
      const updatedEmployee = await tx.employee.update({
        where: { id: employee.id },
        data: {
          jobRoleId: nextRole.id,
          currentSalary: approvedSalary
        },
        include: {
          player: { select: { supabaseAuthId: true } },
          organisationUnit: true,
          jobRole: {
            include: {
              careerTrack: true,
              salaryBand: true
            }
          }
        }
      });

      // 2. Record SalaryNegotiation audit snapshot
      const now = new Date();
      await tx.salaryNegotiation.create({
        data: {
          employeeId: employee.id,
          targetJobRoleId: nextRole.id,
          context: SalaryNegotiationContext.PROMOTION,
          bandMinSnapshot: nextRole.salaryBand.minSalary,
          bandMaxSnapshot: nextRole.salaryBand.maxSalary,
          initialOffer: nextRole.salaryBand.minSalary,
          playerRequestedSalary: negotiatedSalary != null ? Math.round(negotiatedSalary) : null,
          finalAgreedSalary: approvedSalary,
          status: SalaryNegotiationStatus.ACCEPTED,
          transcript: [
            {
              speaker: 'HR',
              message: `Opening promotion offer for ${nextRole.title} (${nextRole.gradeLevel}): ₦${nextRole.salaryBand.minSalary.toLocaleString()}/mo.`
            },
            ...(negotiatedSalary != null
              ? [
                  {
                    speaker: 'PLAYER',
                    message: `Requested ₦${Math.round(negotiatedSalary).toLocaleString()}/mo.`
                  }
                ]
              : []),
            {
              speaker: 'HR',
              message: `Final approved salary within ${nextRole.gradeLevel} band: ₦${approvedSalary.toLocaleString()}/mo.`
            }
          ],
          resolvedAt: now
        }
      });

      // 3. Append immutable CareerHistory snapshot
      await tx.careerHistory.create({
        data: {
          employeeId: employee.id,
          eventType: CareerEventType.PROMOTED,
          roleTitleSnapshot: nextRole.title,
          levelSnapshot: nextRole.level,
          unitNameSnapshot: employee.organisationUnit.code,
          salarySnapshot: approvedSalary,
          effectiveGameDay: currentGameDay,
          notes: `Promoted from ${employee.jobRole.title} to ${nextRole.title} (${nextRole.gradeLevel} grade).`
        }
      });

      return {
        success: true,
        promotedRole: nextRole.title,
        newSalary: approvedSalary,
        employee: updatedEmployee
      };
    });

    if (result.employee.player?.supabaseAuthId) {
      invalidatePlayerCache(result.employee.player.supabaseAuthId);
    }
    return result;
  }
}
