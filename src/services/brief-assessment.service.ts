import {
  AssignmentOutcome,
  AssignmentStatus,
  BriefCategory,
  BriefStatus,
  EvaluationMethod,
  EvaluatorType,
  HRActionType,
  HRRecordStatus,
  PerformanceSourceType,
  Prisma,
  TransactionDirection,
  TransactionType
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  BRIEF_PROMPT_VERSION,
  DEFAULT_GEMINI_MODEL,
  evaluateBriefSubmission,
  type SupportingReference
} from '@/lib/ai/gemini';
import { RagService, type RetrievedChunkDTO } from '@/services/rag.service';
import { recordRagRetrieval } from '@/services/ai-audit.service';
import { EconomyService } from './economy.service';
import { GameClockService } from './clock.service';
import { GameSettingsService } from './game-settings.service';

export type { SupportingReference };

export interface QuestionOptionDTO {
  key: string;
  label: string;
}

export interface SanitizedBriefQuestionDTO {
  id: string;
  orderIndex: number;
  questionType: 'mcq' | 'true_false' | 'fill_gap';
  prompt: string;
  options: QuestionOptionDTO[];
  points: number;
}

export interface BriefSubmissionAttemptDTO {
  id: string;
  attemptNumber: number;
  isLate: boolean;
  submittedAt: string;
  writtenResponse: string | null;
  objectiveAnswers: Record<string, string> | null;
  evaluation: {
    score: number;
    evaluatorType: EvaluatorType;
    summary: string;
    feedback: string;
    strengths: string | null;
    improvements: string | null;
    supportingReferences: SupportingReference[];
    evaluatedAt: string;
  } | null;
}

export interface PlayerBriefAssignmentDTO {
  assignmentId: string;
  briefId: string;
  briefVersionId: string;
  assessmentSetItemId: string | null;
  slug: string;
  title: string;
  introduction: string;
  instructions: string;
  category: string;
  format: string;
  evaluationMethod: EvaluationMethod;
  difficulty: number;
  baseReward: number;
  xpReward: number;
  isMandatory: boolean;
  isMidweek: boolean;
  weight: number;
  orderIndex: number;
  status: AssignmentStatus;
  outcome: AssignmentOutcome | null;
  assignedAt: string;
  dueAt: string;
  latestScore: number | null;
  attemptsUsed: number;
  maxAttempts: number;
  minRequiredScore: number;
  canSubmit: boolean;
  canRetry: boolean;
  questions: SanitizedBriefQuestionDTO[];
  submissions: BriefSubmissionAttemptDTO[];
}

export interface EmployeeAssessmentOverviewDTO {
  assessmentSet: {
    id: string;
    title: string;
    description: string | null;
    versionNumber: number;
    passingAggregateScore: number;
    minAttendancePercent: number;
    roleTitle: string;
    gradeLevel: string;
    level: number;
  } | null;
  summary: {
    mandatoryCompleted: number;
    mandatoryRequired: number;
    allMandatoryCompleted: boolean;
    aggregateScore: number | null;
    meetsAggregateThreshold: boolean;
    passingAggregateScore: number;
  };
  assignments: PlayerBriefAssignmentDTO[];
}

function parseSupportingReferences(raw: unknown): SupportingReference[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && typeof (item as Record<string, unknown>).sourceTitle === 'string'
    )
    .map((item) => ({
      documentId: typeof item.documentId === 'string' ? item.documentId : null,
      sourceTitle: item.sourceTitle as string,
      section: typeof item.section === 'string' ? item.section : null,
      similarity: typeof item.similarity === 'number' ? item.similarity : 0
    }));
}

function parseQuestionOptions(raw: unknown): QuestionOptionDTO[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is { key: string; label: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).key === 'string' &&
        typeof (item as Record<string, unknown>).label === 'string'
    )
    .map((item) => ({ key: item.key, label: item.label }));
}

function detectQuestionType(options: QuestionOptionDTO[]): 'mcq' | 'true_false' | 'fill_gap' {
  if (options.length === 0) return 'fill_gap';
  if (
    options.length === 2 &&
    options.some((o) => o.key.toLowerCase() === 'true') &&
    options.some((o) => o.key.toLowerCase() === 'false')
  ) {
    return 'true_false';
  }
  return 'mcq';
}

function normalizeObjectiveAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.\-_,!?'"()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveOutcome(score: number, minRequiredScore: number): AssignmentOutcome {
  if (score >= 90) return AssignmentOutcome.EXCELLENT;
  if (score >= minRequiredScore) return AssignmentOutcome.SUCCESS;
  if (score >= 60) return AssignmentOutcome.PARTIAL;
  return AssignmentOutcome.UNSUCCESSFUL;
}

/**
 * 3-Layer Brief & Assessment Service
 * - Layer 1 (Content): Brief -> BriefVersion (immutable) -> BriefQuestion (JSONB options)
 * - Layer 2 (Structure): AssessmentSet -> AssessmentSetItem (mandatory, weight, maxAttempts = 2)
 * - Layer 3 (Player): BriefAssignment (pinned to BriefVersion + SetItem) -> BriefSubmission (attempts 1..2) -> Evaluation
 *
 * Scoring & Retry Rules:
 * - Up to 2 attempts per brief.
 * - A 2nd attempt is ONLY allowed if attempt 1 did not meet the minimum required score.
 * - The latest attempt's score (`latestScore`) counts toward the 90% career-level aggregate.
 */
export class BriefAssessmentService {
  /**
   * Ensure all active AssessmentSetItems for the employee's current JobRole
   * have a BriefAssignment pinned to the current BriefVersion.
   */
  public static async ensureLevelAssignments(employeeId: string, now = new Date()) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { jobRole: true }
    });
    if (!employee) {
      throw new Error('Employee not found');
    }

    const [{ currentGameTimestamp }, settings] = await Promise.all([
      BriefAssessmentService.getAuthoritativeGameTime(employee.playerId),
      GameSettingsService.getAll()
    ]);
    const graceCutoff = new Date(
      currentGameTimestamp.getTime() - settings.absenceGrace.graceGameHours * 60 * 60 * 1000
    );
    await prisma.briefAssignment.updateMany({
      where: {
        employeeId: employee.id,
        status: AssignmentStatus.PENDING,
        attemptsUsed: 0,
        dueGameTimestamp: { lt: graceCutoff }
      },
      data: {
        status: AssignmentStatus.EXPIRED,
        outcome: AssignmentOutcome.MISSED_DEADLINE,
        latestScore: 0
      }
    });

    const activeSet = await prisma.assessmentSet.findFirst({
      where: {
        jobRoleId: employee.jobRoleId,
        isCurrent: true,
        status: BriefStatus.ACTIVE
      },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
          include: {
            brief: {
              include: {
                versions: {
                  where: { isCurrent: true },
                  take: 1
                }
              }
            }
          }
        }
      }
    });

    if (!activeSet || activeSet.items.length === 0) {
      return null;
    }

    const existingAssignments = await prisma.briefAssignment.findMany({
      where: {
        employeeId: employee.id,
        assessmentSetItemId: { in: activeSet.items.map((i) => i.id) }
      },
      select: { assessmentSetItemId: true }
    });
    const assignedItemIds = new Set(
      existingAssignments
        .map((a) => a.assessmentSetItemId)
        .filter((id): id is string => Boolean(id))
    );

    const toCreate: Prisma.BriefAssignmentCreateManyInput[] = [];
    for (const item of activeSet.items) {
      if (assignedItemIds.has(item.id)) continue;
      const currentVersion = item.brief.versions[0];
      if (!currentVersion) continue;

      const deadlineHours = item.deadlineGameHoursOverride ?? currentVersion.deadlineGameHours;
      const { currentGameMinutes } = await BriefAssessmentService.getAuthoritativeGameTime(employee.playerId);
      const dueAt = GameClockService.encodeGameTimestamp(
        currentGameMinutes + Math.max(1, deadlineHours) * 60
      );

      toCreate.push({
        employeeId: employee.id,
        briefVersionId: currentVersion.id,
        assessmentSetItemId: item.id,
        status: AssignmentStatus.PENDING,
        assignedAt: now,
        dueAt,
        dueGameTimestamp: dueAt,
        maxAttempts: item.maxAttempts
      });
    }

    if (toCreate.length > 0) {
      await prisma.briefAssignment.createMany({
        data: toCreate,
        skipDuplicates: true
      });
    }

    return activeSet.id;
  }

  private static async getAuthoritativeGameTime(playerId: string) {
    const { clock } = await GameClockService.syncPlayerClock(playerId);
    const currentGameMinutes =
      (clock.currentDay - 1) * 1440 + clock.currentHour * 60 + clock.currentMinute;
    const currentGameTimestamp = GameClockService.encodeGameTimestamp(currentGameMinutes);
    return { clock, currentGameMinutes, currentGameTimestamp };
  }

  /**
   * Weekly Monday Brief Drop (11 AM - 1 PM, 7 in-game days deadline).
   * Ensures the employee has their active weekly track brief(s) assigned and returns the headline brief for the inbox alert.
   */
  public static async dropWeeklyTrackBrief(employeeId: string, now = new Date()) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { playerId: true }
    });
    if (!employee) {
      return { dropped: false, assignmentId: null, title: null, reward: 0, deadlineDays: 7 };
    }
    const { clock } = await BriefAssessmentService.getAuthoritativeGameTime(employee.playerId);
    if (clock.dayOfWeek !== 'Monday') {
      return { dropped: false, assignmentId: null, title: null, reward: 0, deadlineDays: 7 };
    }

    await BriefAssessmentService.ensureLevelAssignments(employeeId, now);

    const pendingWeekly = await prisma.briefAssignment.findFirst({
      where: {
        employeeId,
        assessmentSetItemId: { not: null },
        status: AssignmentStatus.PENDING
      },
      include: {
        briefVersion: true
      },
      orderBy: { assignedAt: 'desc' }
    });

    if (pendingWeekly) {
      return {
        dropped: true,
        assignmentId: pendingWeekly.id,
        title: pendingWeekly.briefVersion.title,
        reward: pendingWeekly.briefVersion.baseReward,
        deadlineDays: 7
      };
    }

    return { dropped: false, assignmentId: null, title: null, reward: 0, deadlineDays: 7 };
  }

  /**
   * Mid-Week Generic Brief Drop (Ad Industry & X3M Ideas agency quiz).
   * Picks an unassigned GENERAL brief (or rotates cleanly if all 6 were completed),
   * sets reward = ₦20,000, pass mark = 75%, maxAttempts = 3, and contributes to performance review.
   */
  public static async dropMidweekGenericBrief(employeeId: string, now = new Date()) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { playerId: true }
    });
    if (!employee) {
      return { dropped: false, alreadyPending: false, assignmentId: null, title: null, reward: 20000 };
    }
    const { clock, currentGameMinutes } = await BriefAssessmentService.getAuthoritativeGameTime(
      employee.playerId
    );
    if (!['Tuesday', 'Wednesday', 'Thursday'].includes(clock.dayOfWeek)) {
      return { dropped: false, alreadyPending: false, assignmentId: null, title: null, reward: 20000 };
    }

    // If the employee already has an unattempted/pending mid-week brief, surface it instead of stacking duplicates
    const existingPending = await prisma.briefAssignment.findFirst({
      where: {
        employeeId,
        assessmentSetItemId: null,
        status: AssignmentStatus.PENDING,
        briefVersion: {
          brief: { category: BriefCategory.GENERAL }
        }
      },
      include: { briefVersion: true },
      orderBy: { assignedAt: 'desc' }
    });

    if (existingPending) {
      return {
        dropped: true,
        alreadyPending: true,
        assignmentId: existingPending.id,
        title: existingPending.briefVersion.title,
        reward: existingPending.briefVersion.baseReward
      };
    }

    const allMidweekVersions = await prisma.briefVersion.findMany({
      where: {
        isCurrent: true,
        brief: {
          category: BriefCategory.GENERAL,
          status: BriefStatus.ACTIVE
        }
      },
      include: { brief: true }
    });

    if (allMidweekVersions.length === 0) {
      return { dropped: false, alreadyPending: false, assignmentId: null, title: null, reward: 20000 };
    }

    const previousAssignments = await prisma.briefAssignment.findMany({
      where: {
        employeeId,
        assessmentSetItemId: null
      },
      select: { briefVersionId: true }
    });
    const seenIds = new Set(previousAssignments.map((a) => a.briefVersionId));
    const unseen = allMidweekVersions.filter((v) => !seenIds.has(v.id));
    const pool = unseen.length > 0 ? unseen : allMidweekVersions;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    const dueAt = GameClockService.encodeGameTimestamp(
      currentGameMinutes + Math.max(24, picked.deadlineGameHours) * 60
    );
    const created = await prisma.briefAssignment.create({
      data: {
        employeeId,
        briefVersionId: picked.id,
        assessmentSetItemId: null,
        status: AssignmentStatus.PENDING,
        assignedAt: now,
        dueAt,
        dueGameTimestamp: dueAt,
        maxAttempts: 3
      }
    });

    return {
      dropped: true,
      alreadyPending: false,
      assignmentId: created.id,
      title: picked.title,
      reward: picked.baseReward
    };
  }

  /**
   * Read the employee's active AssessmentSet, pinned BriefAssignments, sanitized questions
   * (never exposing `correctOptionKey`), past attempts, and weighted aggregate score.
   */
  public static async getEmployeeAssessmentOverview(
    employeeId: string
  ): Promise<EmployeeAssessmentOverviewDTO> {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { jobRole: true }
    });
    if (!employee) {
      throw new Error('Employee not found');
    }

    const [{ currentGameTimestamp }, settings] = await Promise.all([
      BriefAssessmentService.getAuthoritativeGameTime(employee.playerId),
      GameSettingsService.getAll()
    ]);
    const graceCutoff = new Date(
      currentGameTimestamp.getTime() - settings.absenceGrace.graceGameHours * 60 * 60 * 1000
    );
    await prisma.briefAssignment.updateMany({
      where: {
        employeeId: employee.id,
        status: AssignmentStatus.PENDING,
        attemptsUsed: 0,
        dueGameTimestamp: { lt: graceCutoff }
      },
      data: {
        status: AssignmentStatus.EXPIRED,
        outcome: AssignmentOutcome.MISSED_DEADLINE,
        latestScore: 0
      }
    });

    const activeSet = await prisma.assessmentSet.findFirst({
      where: {
        jobRoleId: employee.jobRoleId,
        isCurrent: true,
        status: BriefStatus.ACTIVE
      },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' }
        }
      }
    });

    const itemIds = activeSet?.items.map((i) => i.id) ?? [];
    const assignments = await prisma.briefAssignment.findMany({
      where: {
        employeeId: employee.id,
        OR: [
          ...(itemIds.length > 0 ? [{ assessmentSetItemId: { in: itemIds } }] : []),
          {
            assessmentSetItemId: null,
            briefVersion: {
              brief: { category: BriefCategory.GENERAL }
            }
          }
        ]
      },
      include: {
        assessmentSetItem: true,
        briefVersion: {
          include: {
            brief: true,
            questions: {
              orderBy: { orderIndex: 'asc' }
            }
          }
        },
        submissions: {
          orderBy: { attemptNumber: 'asc' },
          include: {
            evaluation: true
          }
        }
      },
      orderBy: { assignedAt: 'asc' }
    });

    const passingThreshold = activeSet?.passingAggregateScore ?? 90;

    const mapped: PlayerBriefAssignmentDTO[] = assignments
      .map((a) => {
        const setItem = a.assessmentSetItem;
        const isMidweek = !setItem && a.briefVersion.brief.category === BriefCategory.GENERAL;
        const minRequiredScore = setItem?.minPassingScore ?? 75;
        const metMinScore = a.latestScore !== null && a.latestScore >= minRequiredScore;
        const canRetry = a.attemptsUsed > 0 && a.attemptsUsed < a.maxAttempts && !metMinScore;
        const canSubmit = a.attemptsUsed === 0 || canRetry;

        return {
          assignmentId: a.id,
          briefId: a.briefVersion.briefId,
          briefVersionId: a.briefVersionId,
          assessmentSetItemId: a.assessmentSetItemId,
          slug: a.briefVersion.brief.slug,
          title: a.briefVersion.title,
          introduction: a.briefVersion.introduction,
          instructions: a.briefVersion.instructions,
          category: a.briefVersion.brief.category,
          format: a.briefVersion.format,
          evaluationMethod: a.briefVersion.evaluationMethod,
          difficulty: a.briefVersion.difficulty,
          baseReward: a.briefVersion.baseReward,
          xpReward: a.briefVersion.xpReward,
          isMandatory: isMidweek ? false : (setItem?.isMandatory ?? true),
          isMidweek,
          weight: isMidweek ? 0.5 : (setItem?.weight ?? 1.0),
          orderIndex: isMidweek ? 100 : (setItem?.orderIndex ?? 0),
          status: a.status,
          outcome: a.outcome,
          assignedAt: a.assignedAt.toISOString(),
          dueAt: a.dueAt.toISOString(),
          latestScore: a.latestScore,
          attemptsUsed: a.attemptsUsed,
          maxAttempts: a.maxAttempts,
          minRequiredScore,
          canSubmit,
          canRetry,
          questions: a.briefVersion.questions.map((q) => {
            const parsedOpts = parseQuestionOptions(q.options);
            return {
              id: q.id,
              orderIndex: q.orderIndex,
              questionType: detectQuestionType(parsedOpts),
              prompt: q.prompt,
              options: parsedOpts,
              points: q.points
            };
          }),
          submissions: a.submissions.map((s) => ({
            id: s.id,
            attemptNumber: s.attemptNumber,
            isLate: s.isLate,
            submittedAt: s.submittedAt.toISOString(),
            writtenResponse: s.writtenResponse,
            objectiveAnswers:
              s.objectiveAnswers && typeof s.objectiveAnswers === 'object'
                ? (s.objectiveAnswers as Record<string, string>)
                : null,
            evaluation: s.evaluation
              ? {
                  score: s.evaluation.score,
                  evaluatorType: s.evaluation.evaluatorType,
                  summary: s.evaluation.summary,
                  feedback: s.evaluation.feedback,
                  strengths: s.evaluation.strengths,
                  improvements: s.evaluation.improvements,
                  supportingReferences: parseSupportingReferences(s.evaluation.supportingReferences),
                  evaluatedAt: s.evaluation.evaluatedAt.toISOString()
                }
              : null
          }))
        };
      })
      .sort((a, b) => a.orderIndex - b.orderIndex);

    const mandatoryItems = activeSet?.items.filter((i) => i.isMandatory) ?? [];
    const mandatoryRequired = mandatoryItems.length;
    const mandatoryAssignments = mapped.filter((a) => a.isMandatory);
    const completedMandatory = mandatoryAssignments.filter(
      (a) => a.status === AssignmentStatus.EVALUATED && a.latestScore !== null
    );
    const completedEvaluated = mapped.filter(
      (a) => a.status === AssignmentStatus.EVALUATED && a.latestScore !== null
    );

    let aggregateScore: number | null = null;
    if (completedEvaluated.length > 0) {
      const totalWeight = completedEvaluated.reduce((sum, a) => sum + Math.max(0.01, a.weight), 0);
      const weightedSum = completedEvaluated.reduce(
        (sum, a) => sum + (a.latestScore ?? 0) * Math.max(0.01, a.weight),
        0
      );
      aggregateScore = Math.round(weightedSum / totalWeight);
    }

    const allMandatoryCompleted =
      mandatoryRequired > 0
        ? completedMandatory.length >= mandatoryRequired
        : true;

    return {
      assessmentSet: activeSet
        ? {
            id: activeSet.id,
            title: activeSet.title,
            description: activeSet.description,
            versionNumber: activeSet.versionNumber,
            passingAggregateScore: activeSet.passingAggregateScore,
            minAttendancePercent: activeSet.minAttendancePercent,
            roleTitle: employee.jobRole.title,
            gradeLevel: employee.jobRole.gradeLevel,
            level: employee.jobRole.level
          }
        : null,
      summary: {
        mandatoryCompleted: completedMandatory.length,
        mandatoryRequired,
        allMandatoryCompleted,
        aggregateScore,
        meetsAggregateThreshold:
          allMandatoryCompleted &&
          aggregateScore !== null &&
          aggregateScore >= passingThreshold,
        passingAggregateScore: passingThreshold
      },
      assignments: mapped
    };
  }

  /**
   * Lightweight mandatory-brief gate consumed by CareerService.evaluatePromotionEligibility.
   * Returns null if no active AssessmentSet exists yet (or tables not yet migrated).
   */
  public static async getMandatoryBriefsGate(
    employeeId: string
  ): Promise<{ completed: number; required: number } | null> {
    try {
      const employee = await prisma.employee.findUnique({
        where: { id: employeeId },
        select: { id: true, jobRoleId: true }
      });
      if (!employee) return null;

      const activeSet = await prisma.assessmentSet.findFirst({
        where: {
          jobRoleId: employee.jobRoleId,
          isCurrent: true,
          status: BriefStatus.ACTIVE
        },
        include: {
          items: {
            where: { isMandatory: true },
            select: { id: true }
          }
        }
      });

      if (!activeSet || activeSet.items.length === 0) return null;

      const completedCount = await prisma.briefAssignment.count({
        where: {
          employeeId: employee.id,
          assessmentSetItemId: { in: activeSet.items.map((i) => i.id) },
          status: AssignmentStatus.EVALUATED,
          latestScore: { not: null }
        }
      });

      return {
        completed: completedCount,
        required: activeSet.items.length
      };
    } catch {
      // Graceful fallback before DB migration is applied
      return null;
    }
  }

  /**
   * Submit and grade an attempt on a player's BriefAssignment.
   * Enforces ownership, maxAttempts (2), retry-only-when-below-min-score,
   * latestScore tracking, immutable submission/evaluation history, and idempotent reward payout.
   */
  public static async submitAttempt(params: {
    employeeId: string;
    playerId: string;
    assignmentId: string;
    objectiveAnswers?: Record<string, string>;
    writtenResponse?: string;
    now?: Date;
  }) {
    const now = params.now ?? new Date();

    const assignment = await prisma.briefAssignment.findUnique({
      where: { id: params.assignmentId },
      include: {
        employee: {
          include: {
            jobRole: { include: { careerTrack: true } }
          }
        },
        assessmentSetItem: {
          include: { assessmentSet: true }
        },
        briefVersion: {
          include: {
            brief: true,
            questions: { orderBy: { orderIndex: 'asc' } }
          }
        }
      }
    });

    if (!assignment || assignment.employeeId !== params.employeeId) {
      throw new Error('Brief assignment not found');
    }

    const minRequiredScore =
      assignment.assessmentSetItem?.minPassingScore ?? 75;

    if (assignment.attemptsUsed >= assignment.maxAttempts) {
      throw new Error(
        `Maximum attempts (${assignment.maxAttempts}) reached for this brief.`
      );
    }

    if (
      assignment.attemptsUsed > 0 &&
      assignment.latestScore !== null &&
      assignment.latestScore >= minRequiredScore
    ) {
      throw new Error(
        `Minimum required score (${minRequiredScore}%) already achieved — no retry allowed.`
      );
    }

    const version = assignment.briefVersion;
    const method = version.evaluationMethod;

    // 1. Evaluate Objective Component (if applicable)
    let objectiveScore: number | null = null;
    let objectiveStrengths: string[] = [];
    let objectiveImprovements: string[] = [];

    if (
      method === EvaluationMethod.OBJECTIVE_DETERMINISTIC ||
      method === EvaluationMethod.HYBRID
    ) {
      const answers = params.objectiveAnswers ?? {};
      if (version.questions.length === 0) {
        throw new Error('This brief version has no objective questions configured.');
      }
      let earnedPoints = 0;
      let totalPoints = 0;
      for (const q of version.questions) {
        totalPoints += q.points;
        const chosen = normalizeObjectiveAnswer(answers[q.id] || '');
        const acceptedKeys = q.correctOptionKey
          .split('|')
          .map(normalizeObjectiveAnswer)
          .filter(Boolean);
        if (chosen && acceptedKeys.includes(chosen)) {
          earnedPoints += q.points;
          objectiveStrengths.push(`Q${q.orderIndex}: Correct — ${q.explanation}`);
        } else {
          objectiveImprovements.push(`Q${q.orderIndex}: Review needed — ${q.explanation}`);
        }
      }
      objectiveScore = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    }

    // 2. Evaluate Subjective / AI Component (if applicable)
    let aiResult: {
      score: number;
      summary: string;
      feedback: string;
      strengths: string;
      areasForImprovement: string;
      criteriaScores?: Array<{ criterion: string; score: number; comment: string }>;
      supportingReferences?: SupportingReference[];
    } | null = null;

    if (
      method === EvaluationMethod.SUBJECTIVE_AI_RUBRIC ||
      method === EvaluationMethod.HYBRID
    ) {
      const written = (params.writtenResponse ?? '').trim();
      if (written.length < 10) {
        throw new Error('Written response must be at least 10 characters.');
      }
      const careerTrack = assignment.employee.jobRole.careerTrack;

      // Ground the evaluation: retrieve top approved agency reference chunks for the
      // brief prompt + player's written scenario response BEFORE calling the AI evaluator.
      let retrievedChunks: RetrievedChunkDTO[] = [];
      try {
        const grounding = await RagService.retrieveBriefGrounding({
          briefPrompt: [version.title, version.introduction, version.instructions]
            .filter(Boolean)
            .join('\n'),
          writtenResponse: written,
          briefVersionId: version.id,
          careerTrackId: careerTrack.id,
          accessScopes: ['assessment_and_learning', 'evaluator_only'],
          topK: 4,
          minSimilarity: 0.15
        });
        retrievedChunks = grounding.chunks;
        await recordRagRetrieval({
          playerId: params.playerId,
          briefVersionId: version.id,
          careerTrackId: careerTrack.id,
          queryText: grounding.queryText,
          topK: grounding.topK,
          minSimilarity: grounding.minSimilarity,
          accessScopes: grounding.accessScopes,
          latencyMs: grounding.latencyMs,
          chunks: grounding.chunks,
          promptVersion: BRIEF_PROMPT_VERSION
        });
      } catch (ragError) {
        console.warn(
          '[BriefAssessment] RAG grounding retrieval failed; grading without RAG context:',
          ragError
        );
      }

      aiResult = await evaluateBriefSubmission({
        playerId: params.playerId,
        briefVersionId: version.id,
        briefTitle: version.title,
        briefDescription: `${version.introduction}\n\n${version.instructions}`,
        careerTrack: careerTrack.name,
        careerTrackId: careerTrack.id,
        roleLevel: assignment.employee.jobRole.level,
        gradeLevel: assignment.employee.jobRole.gradeLevel,
        rubric:
          version.rubricSnapshot && typeof version.rubricSnapshot === 'object'
            ? (version.rubricSnapshot as Record<string, unknown>)
            : { strategy: 35, craft: 35, clarity: 30 },
        submissionContent: written,
        retrievedChunks
      });
    }

    // 3. Combine Final Score & Feedback Metadata
    let finalScore = 0;
    let evaluatorType: EvaluatorType = EvaluatorType.DETERMINISTIC_ENGINE;
    let modelName: string | null = null;
    let summary = '';
    let feedback = '';
    let strengths: string | null = null;
    let improvements: string | null = null;

    const rubricBreakdownLines =
      aiResult?.criteriaScores && aiResult.criteriaScores.length > 0
        ? aiResult.criteriaScores
            .map((c) => `• ${c.criterion}: ${c.score}% — ${c.comment}`)
            .join('\n')
        : null;

    if (method === EvaluationMethod.OBJECTIVE_DETERMINISTIC) {
      finalScore = objectiveScore ?? 0;
      evaluatorType = EvaluatorType.DETERMINISTIC_ENGINE;
      summary = `Scored ${finalScore}% across ${version.questions.length} objective question${version.questions.length === 1 ? '' : 's'}.`;
      feedback =
        finalScore >= minRequiredScore
          ? 'Strong agency judgment! You met the 75% pass mark for this brief.'
          : `You scored ${finalScore}% (pass mark: ${minRequiredScore}%). Review the explanations and use a retry attempt if available.`;
      strengths = objectiveStrengths.length > 0 ? objectiveStrengths.join('\n') : null;
      improvements = objectiveImprovements.length > 0 ? objectiveImprovements.join('\n') : null;
    } else if (method === EvaluationMethod.SUBJECTIVE_AI_RUBRIC && aiResult) {
      finalScore = aiResult.score;
      evaluatorType = EvaluatorType.GEMINI_AI;
      modelName = DEFAULT_GEMINI_MODEL;
      summary = aiResult.summary;
      feedback = rubricBreakdownLines
        ? `${aiResult.feedback}\n\nRubric Breakdown:\n${rubricBreakdownLines}`
        : aiResult.feedback;
      strengths = aiResult.strengths;
      improvements = aiResult.areasForImprovement;
    } else {
      // 60% Objective + 40% Gemini Scenario
      finalScore = Math.round((objectiveScore ?? 0) * 0.6 + (aiResult?.score ?? 0) * 0.4);
      evaluatorType = EvaluatorType.HYBRID;
      modelName = DEFAULT_GEMINI_MODEL;
      summary = `Hybrid score: ${objectiveScore ?? 0}% Objective (60%) + ${aiResult?.score ?? 0}% Scenario (40%) = ${finalScore}%.`;
      feedback = rubricBreakdownLines
        ? `${aiResult?.feedback ?? summary}\n\nScenario Rubric Breakdown:\n${rubricBreakdownLines}`
        : (aiResult?.feedback ?? summary);
      strengths = [objectiveStrengths.join('\n'), aiResult?.strengths].filter(Boolean).join('\n') || null;
      improvements =
        [objectiveImprovements.join('\n'), aiResult?.areasForImprovement].filter(Boolean).join('\n') ||
        null;
    }

    const nextAttemptNumber = assignment.attemptsUsed + 1;
    const [{ currentGameTimestamp }, settings] = await Promise.all([
      BriefAssessmentService.getAuthoritativeGameTime(assignment.employee.playerId),
      GameSettingsService.getAll()
    ]);
    const deadlineTs = assignment.dueGameTimestamp ?? assignment.dueAt;
    const graceMs = settings.absenceGrace.graceGameHours * 60 * 60 * 1000;
    const isLate = currentGameTimestamp.getTime() > deadlineTs.getTime() + graceMs;
    if (isLate) {
      finalScore = Math.max(0, finalScore - 10);
      summary = `${summary} (Late submission: -10% penalty)`;
    }
    const outcome = resolveOutcome(finalScore, minRequiredScore);

    // 4. Atomic Transaction: Record Submission, Evaluation, Assignment Update, Employee Aggregate & Reward
    const result = await prisma.$transaction(async (tx) => {
      const submission = await tx.briefSubmission.create({
        data: {
          assignmentId: assignment.id,
          attemptNumber: nextAttemptNumber,
          objectiveAnswers: params.objectiveAnswers
            ? (params.objectiveAnswers as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          writtenResponse: params.writtenResponse?.trim() || null,
          isLate,
          submittedAt: now
        }
      });

      const evaluation = await tx.evaluation.create({
        data: {
          submissionId: submission.id,
          evaluatorType,
          modelName,
          score: finalScore,
          summary,
          feedback,
          strengths,
          improvements,
          supportingReferences:
            aiResult?.supportingReferences && aiResult.supportingReferences.length > 0
              ? (aiResult.supportingReferences as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          rubricVersionSnapshot: version.rubricSnapshot ?? Prisma.JsonNull,
          rawAiResponse: aiResult ? (aiResult as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
          evaluatedAt: now
        }
      });

      const updatedAssignment = await tx.briefAssignment.update({
        where: { id: assignment.id },
        data: {
          status: AssignmentStatus.EVALUATED,
          outcome,
          latestScore: finalScore,
          attemptsUsed: nextAttemptNumber
        }
      });

      // Recompute employee aggregate from latestScore across evaluated mandatory weekly briefs (weight 1.0)
      // AND evaluated Mid-Week Generic Briefs (weight 0.5) so mid-week briefs contribute to performance review
      let newPerformanceScore = finalScore;
      const evaluatedAssignments = await tx.briefAssignment.findMany({
        where: {
          employeeId: assignment.employeeId,
          status: AssignmentStatus.EVALUATED,
          latestScore: { not: null },
          OR: [
            ...(assignment.assessmentSetItem
              ? [
                  {
                    assessmentSetItem: {
                      assessmentSetId: assignment.assessmentSetItem.assessmentSetId,
                      isMandatory: true
                    }
                  }
                ]
              : [
                  {
                    assessmentSetItem: {
                      assessmentSet: {
                        jobRoleId: assignment.employee.jobRoleId,
                        isCurrent: true
                      },
                      isMandatory: true
                    }
                  }
                ]),
            {
              assessmentSetItemId: null,
              briefVersion: {
                brief: { category: BriefCategory.GENERAL }
              }
            }
          ]
        },
        include: { assessmentSetItem: true }
      });

      if (evaluatedAssignments.length > 0) {
        const totalW = evaluatedAssignments.reduce(
          (sum, row) => sum + Math.max(0.01, row.assessmentSetItem?.weight ?? 0.5),
          0
        );
        const weighted = evaluatedAssignments.reduce(
          (sum, row) =>
            sum + (row.latestScore ?? 0) * Math.max(0.01, row.assessmentSetItem?.weight ?? 0.5),
          0
        );
        newPerformanceScore = Math.round(weighted / totalW);
      }

      const prevScore = assignment.employee.performanceScore;
      await tx.employee.update({
        where: { id: assignment.employeeId },
        data: {
          performanceScore: newPerformanceScore,
          experiencePoints: { increment: finalScore >= minRequiredScore ? version.xpReward : 5 }
        }
      });

      await tx.performanceRecord.create({
        data: {
          employeeId: assignment.employeeId,
          sourceType: PerformanceSourceType.BRIEF_EVALUATION,
          sourceReferenceId: evaluation.id,
          scoreDelta: newPerformanceScore - prevScore,
          scoreAfter: newPerformanceScore,
          reason: `Brief "${version.title}" (Attempt ${nextAttemptNumber}): ${finalScore}%`
        }
      });

      // Automatic HR Commendation for standout brief performance (90%+)
      if (finalScore >= 90) {
        const existingComm = await tx.hRRecord.findFirst({
          where: {
            employeeId: assignment.employeeId,
            actionType: HRActionType.COMMENDATION,
            triggerReferenceId: evaluation.id
          },
          select: { id: true }
        });
        if (!existingComm) {
          await tx.hRRecord.create({
            data: {
              employeeId: assignment.employeeId,
              actionType: HRActionType.COMMENDATION,
              severity: 1,
              status: HRRecordStatus.ACKNOWLEDGED,
              triggerReferenceId: evaluation.id,
              reason: `HR Commendation: Outstanding ${finalScore}% score on "${version.title}".`
            }
          });
        }
      }

      // Idempotent reward payout when player meets minimum required score
      let rewardCredited = 0;
      let newWalletBalance: number | null = null;
      if (finalScore >= minRequiredScore && version.baseReward > 0) {
        const wallet = await EconomyService.ensureWallet(params.playerId, tx);
        const txRes = await EconomyService.executeTransaction(
          {
            walletId: wallet.id,
            type: TransactionType.BRIEF_REWARD,
            direction: TransactionDirection.CREDIT,
            amount: version.baseReward,
            description: `Brief Completed: ${version.title}`,
            referenceType: 'BriefAssignment',
            referenceId: assignment.id,
            idempotencyKey: `brief_reward_${assignment.id}`
          },
          tx
        );
        if (!txRes.idempotencyHit) {
          rewardCredited = version.baseReward;
        }
        newWalletBalance = txRes.newBalance;
      }

      return {
        submission,
        evaluation,
        updatedAssignment,
        newPerformanceScore,
        rewardCredited,
        newWalletBalance
      };
    }, { maxWait: 10_000, timeout: 30_000 });

    const canRetryAfter =
      result.updatedAssignment.attemptsUsed < result.updatedAssignment.maxAttempts &&
      finalScore < minRequiredScore;
    const supportingReferences = aiResult?.supportingReferences ?? [];

    return {
      assignmentId: assignment.id,
      attemptNumber: nextAttemptNumber,
      maxAttempts: assignment.maxAttempts,
      score: finalScore,
      minRequiredScore,
      passed: finalScore >= minRequiredScore,
      canRetry: canRetryAfter,
      outcome,
      summary,
      feedback,
      strengths,
      improvements,
      supportingReferences,
      newPerformanceScore: result.newPerformanceScore,
      rewardCredited: result.rewardCredited,
      newWalletBalance: result.newWalletBalance
    };
  }
}
