import { Prisma, TransactionDirection, TransactionType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { GameClockService, type GameClockState } from './clock.service';
import { EconomyService } from './economy.service';
import {
  adjustEmployeeEngagementInTx,
  getEmployeeHrState
} from './hr-state.service';
import { invalidatePlayerCache } from './player.service';

export class OfficeEventError extends Error {
  constructor(
    message: string,
    public readonly status: number = 400
  ) {
    super(message);
    this.name = 'OfficeEventError';
  }
}

interface OfficeEventSpec {
  label: string;
  amount: number;
  direction: TransactionDirection;
  type: TransactionType;
  description: string;
  engagementDelta: number;
  claimGroup: string;
  periodKey: (clock: GameClockState) => string;
  isAvailable: (clock: GameClockState) => boolean;
}

const dayBucket = (clock: GameClockState) => `d${clock.currentDay}`;
const halfHourBucket = (clock: GameClockState) =>
  `slot:${Math.floor(GameClockService.toGameMinutes(clock) / 30)}`;

const weekdayWorkHours = (clock: GameClockState) => {
  const minutes = clock.currentHour * 60 + clock.currentMinute;
  return !clock.isWeekend && minutes >= 8 * 60 && minutes < 19 * 60;
};

const OFFICE_EVENT_SPECS: Record<string, OfficeEventSpec> = {
  bu_brainstorm: {
    label: 'BU Brainstorm Session',
    amount: 5000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'BU Brainstorm Session Contribution Bonus',
    engagementDelta: 8,
    claimGroup: 'bu_brainstorm',
    periodKey: halfHourBucket,
    isAvailable: weekdayWorkHours
  },
  bu_brainstorm_miss: {
    label: 'Missed BU Brainstorm Session',
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed or Ignored BU Brainstorm Session Deduction',
    engagementDelta: -10,
    claimGroup: 'bu_brainstorm',
    periodKey: halfHourBucket,
    isAvailable: weekdayWorkHours
  },
  bu_alignment_attend: {
    label: 'BU Morning Alignment',
    amount: 5000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'BU Morning Alignment Attendance Bonus',
    engagementDelta: 8,
    claimGroup: 'morning_alignment',
    periodKey: dayBucket,
    isAvailable: (clock) => {
      const minutes = clock.currentHour * 60 + clock.currentMinute;
      return !clock.isWeekend && minutes >= 10 * 60 && minutes < 14 * 60;
    }
  },
  bu_alignment_miss: {
    label: 'Missed BU Morning Alignment',
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed BU Morning Alignment Deduction',
    engagementDelta: -10,
    claimGroup: 'morning_alignment',
    periodKey: dayBucket,
    isAvailable: (clock) => {
      const minutes = clock.currentHour * 60 + clock.currentMinute;
      return !clock.isWeekend && minutes >= 10 * 60 && minutes < 14 * 60;
    }
  },
  tgit_attend: {
    label: 'TGIT Session',
    amount: 5000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: "TGIT (Thank God It's Thursday) Participation Bonus",
    engagementDelta: 0,
    claimGroup: 'tgit',
    periodKey: dayBucket,
    isAvailable: (clock) => {
      const minutes = clock.currentHour * 60 + clock.currentMinute;
      return clock.dayOfWeek === 'Thursday' && minutes >= 16 * 60 && minutes < 20 * 60;
    }
  },
  tgit_miss: {
    label: 'Missed TGIT Session',
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed TGIT Agency Session Deduction',
    engagementDelta: 0,
    claimGroup: 'tgit',
    periodKey: dayBucket,
    isAvailable: (clock) => {
      const minutes = clock.currentHour * 60 + clock.currentMinute;
      return clock.dayOfWeek === 'Thursday' && minutes >= 16 * 60 && minutes < 20 * 60;
    }
  },
  weekend_work_agree: {
    label: 'Weekend Client Shift',
    amount: 20000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'Weekend Client Request Delivery Bonus',
    engagementDelta: 0,
    claimGroup: 'weekend_work',
    periodKey: dayBucket,
    isAvailable: (clock) => clock.isWeekend
  },
  weekend_work_refuse: {
    label: 'Declined Weekend Client Shift',
    amount: 10000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Declined Weekend Client Request Deduction',
    engagementDelta: 0,
    claimGroup: 'weekend_work',
    periodKey: dayBucket,
    isAvailable: (clock) => clock.isWeekend
  },
  weekend_work_miss: {
    label: 'Missed Weekend Client Shift',
    amount: 20000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed Urgent Weekend Work Call Deduction',
    engagementDelta: 0,
    claimGroup: 'weekend_work',
    periodKey: dayBucket,
    isAvailable: (clock) => clock.isWeekend
  },
  work_review_attend: {
    label: 'Lead Work Review',
    amount: 0,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'Lead Work Review Attendance',
    engagementDelta: 8,
    claimGroup: 'work_review',
    periodKey: halfHourBucket,
    isAvailable: weekdayWorkHours
  },
  work_review_miss: {
    label: 'Missed Lead Work Review',
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed or Ignored Lead Work Review Deduction',
    engagementDelta: -10,
    claimGroup: 'work_review',
    periodKey: halfHourBucket,
    isAvailable: weekdayWorkHours
  }
};

export class OfficeEventService {
  /**
   * Server-authoritative missed-check-in deduction. Idempotent per player/game day
   * and capped at the player's available wallet balance.
   */
  public static async applyMissedCheckInPenalty(
    playerId: string,
    employeeId: string,
    gameDay: number
  ) {
    const idempotencyKey = `office:${playerId}:missed_checkin:d${gameDay}`;
    return await prisma.$transaction(async (tx) => {
      const wallet = await EconomyService.ensureWallet(playerId, tx);
      const locked = await EconomyService.lockWallet(tx, wallet.id);
      const amount = Math.min(locked.balance, 50000);
      if (amount <= 0) {
        return {
          walletBalance: locked.balance,
          penaltyAmount: 0,
          idempotencyHit: false
        };
      }
      const txResult = await EconomyService.executeTransaction(
        {
          walletId: wallet.id,
          amount,
          type: TransactionType.ADJUSTMENT,
          direction: TransactionDirection.DEBIT,
          description: 'Missed Daily Check-In Deduction',
          idempotencyKey,
          referenceType: 'OFFICE_EVENT',
          referenceId: employeeId
        },
        tx
      );
      return {
        walletBalance: txResult.newBalance,
        penaltyAmount: txResult.idempotencyHit ? 0 : txResult.transaction.amount,
        idempotencyHit: txResult.idempotencyHit
      };
    });
  }

  public static async claim(
    playerId: string,
    eventType: string,
    now: Date = new Date()
  ) {
    const spec = OFFICE_EVENT_SPECS[eventType];
    if (!spec) {
      throw new OfficeEventError('Invalid event type', 400);
    }

    const player = await prisma.player.findUnique({
      where: { id: playerId },
      select: {
        id: true,
        supabaseAuthId: true,
        employees: {
          where: { isCurrent: true },
          select: { id: true },
          take: 1
        }
      }
    });
    if (!player) {
      throw new OfficeEventError('Player record not found', 404);
    }
    const employeeId = player.employees[0]?.id ?? null;

    const context = await GameClockService.getCurrentContext(playerId, now);
    if (!spec.isAvailable(context.clock)) {
      throw new OfficeEventError(
        `${spec.label} is not available at the current in-game time.`,
        400
      );
    }

    const periodKey = spec.periodKey(context.clock);
    const claimKey = `office:${playerId}:${spec.claimGroup}:${periodKey}`;

    try {
      const result = await prisma.$transaction(async (tx) => {
        const claim = await tx.officeEventClaim.create({
          data: {
            playerId,
            employeeId,
            eventType,
            claimGroup: spec.claimGroup,
            periodKey,
            gameDay: context.clock.currentDay,
            amount: spec.amount,
            engagementDelta: spec.engagementDelta
          }
        });

        const wallet = await EconomyService.ensureWallet(playerId, tx);
        let balance = wallet.balance;
        let effectiveAmount = 0;
        let transactionId: string | null = null;

        if (spec.amount > 0) {
          effectiveAmount = spec.amount;
          if (spec.direction === TransactionDirection.DEBIT) {
            const locked = await EconomyService.lockWallet(tx, wallet.id);
            effectiveAmount = Math.min(locked.balance, spec.amount);
          }
          if (effectiveAmount > 0) {
            const txResult = await EconomyService.executeTransaction(
              {
                walletId: wallet.id,
                amount: effectiveAmount,
                type: spec.type,
                direction: spec.direction,
                description: spec.description,
                idempotencyKey: claimKey,
                referenceType: 'OFFICE_EVENT',
                referenceId: employeeId ?? undefined
              },
              tx
            );
            balance = txResult.newBalance;
            transactionId = txResult.transaction.id;
          }
        }

        if (effectiveAmount !== claim.amount || transactionId) {
          await tx.officeEventClaim.update({
            where: { id: claim.id },
            data: { amount: effectiveAmount, transactionId }
          });
        }

        let engagementScore: number | null = null;
        if (employeeId && spec.engagementDelta !== 0) {
          const hrState = await adjustEmployeeEngagementInTx(
            tx,
            employeeId,
            spec.engagementDelta
          );
          engagementScore = hrState.officeEngagementScore;
        }

        return {
          claimId: claim.id,
          effectiveAmount,
          balance,
          engagementScore,
          idempotencyHit: false
        };
      });

      invalidatePlayerCache(player.supabaseAuthId);
      return {
        success: true,
        eventType,
        amount: result.effectiveAmount,
        direction: spec.direction,
        balance: result.balance,
        engagementScore: result.engagementScore,
        idempotencyHit: false
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        const [existing, wallet, hrState] = await Promise.all([
          prisma.officeEventClaim.findUnique({
            where: {
              playerId_claimGroup_periodKey: {
                playerId,
                claimGroup: spec.claimGroup,
                periodKey
              }
            }
          }),
          EconomyService.ensureWallet(playerId),
          employeeId ? getEmployeeHrState(employeeId) : Promise.resolve(null)
        ]);
        return {
          success: true,
          eventType,
          amount: existing?.amount ?? 0,
          direction: spec.direction,
          balance: wallet.balance,
          engagementScore: hrState?.officeEngagementScore ?? null,
          idempotencyHit: true
        };
      }
      throw err;
    }
  }
}
