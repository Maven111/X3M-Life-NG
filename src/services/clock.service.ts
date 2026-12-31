/**
 * X3M Life NG Simulation - Authoritative Game Clock Service
 *
 * Requirements:
 * - Server-authoritative time progression.
 * - Workday time acceleration: x1.5 (1 real minute = 1.5 in-game minutes; 570 game mins = 380 real mins / 6h 20m).
 * - Out-of-work overnight time (5:30 PM to 8:00 AM = 870 game mins) compressed to 45 real mins.
 * - Work hours: Mon-Fri 08:00 - 17:30 (8:00 AM - 5:30 PM).
 * - Payday: 25th day of every game month.
 */

import { prisma } from '@/lib/prisma';
import { EconomyService } from './economy.service';
import { GameSettingsService } from './game-settings.service';

export interface GameClockState {
  currentDay: number;
  currentMonth: number;
  dayOfMonth: number;
  currentHour: number;
  currentMinute: number;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  isWorkHours: boolean;
  isOvertime: boolean;
  isWeekend: boolean;
  isPayday: boolean;
  isPaused: boolean;
  accelerationMultiplier: number;
  formattedTime: string; // "09:30 AM"
  formattedDate: string; // "Day 12 (Monday)"
}

export interface GameClockContext {
  clock: GameClockState;
  clockRecord: {
    id: string;
    baselineRealTime: Date;
    isPaused: boolean;
    pausedAt: Date | null;
  };
}

const GAME_TIMESTAMP_EPOCH_MS = Date.UTC(2000, 0, 1, 0, 0, 0);

export const TIME_CONFIG = {
  // Active workday (8:00 AM - 5:30 PM = 570 game mins) runs at x1.5 acceleration (380 real mins = 6h 20m = 22,800s).
  // Overnight after-hours (5:30 PM - 8:00 AM = 870 game mins) compresses into 45 real mins (2,700s).
  // Full 24h game day cycle = 7h 05m real time (425 real mins).
  TIME_SCALE_RATIO: 1.5,
  WORK_START_HOUR: 8, // 08:00 AM (480 mins)
  WORK_START_MINUTE: 0,
  WORK_END_HOUR: 17, // 05:30 PM (1050 mins)
  WORK_END_MINUTE: 30,
  WORKDAY_GAME_MINUTES: 570, // 8:00 AM -> 5:30 PM
  OVERNIGHT_GAME_MINUTES: 870, // 5:30 PM -> 8:00 AM next day
  WORKDAY_REAL_SECONDS: 380 * 60, // 6h 20m real time at 1.5x speed (22,800s)
  OVERNIGHT_REAL_SECONDS: 45 * 60, // 45 real minutes (2,700s)
  PAYDAY_DAY_OF_MONTH: 25,
  DAYS_PER_MONTH: 30,
  DAYS_OF_WEEK: [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday'
  ] as const
};

export class GameClockService {
  /**
   * Calculate current game clock state from simulation start timestamp and current elapsed time.
   *
   * @param realSecondsElapsed Total elapsed real-world seconds since game start
   * @param startingDay Initial game day (defaults to Day 1, Monday)
   * @param startingHour Initial starting hour (defaults to 9 AM)
   * @param startingMinute Initial starting minute (defaults to 0)
   */
  public static calculateState(
    realSecondsElapsed: number,
    startingDay: number = 1,
    startingHour: number = 8,
    startingMinute: number = 0
  ): GameClockState {
    const workStartMinutes = TIME_CONFIG.WORK_START_HOUR * 60 + TIME_CONFIG.WORK_START_MINUTE; // 480 (8:00 AM)
    const workEndMinutes = TIME_CONFIG.WORK_END_HOUR * 60 + TIME_CONFIG.WORK_END_MINUTE; // 1050 (5:30 PM)
    const fullCycleRealSeconds =
      TIME_CONFIG.WORKDAY_REAL_SECONDS + TIME_CONFIG.OVERNIGHT_REAL_SECONDS; // 330 real mins = 1 full game day

    const safeElapsed = Math.max(0, realSecondsElapsed);
    const completedDays = Math.floor(safeElapsed / fullCycleRealSeconds);
    const secondsIntoCycle = safeElapsed % fullCycleRealSeconds;

    let offsetMinutesFromWorkStart: number;
    if (secondsIntoCycle < TIME_CONFIG.WORKDAY_REAL_SECONDS) {
      // Active workday (8:00 AM -> 5:30 PM = 570 game mins) at x1.5 acceleration
      offsetMinutesFromWorkStart = Math.floor(
        (secondsIntoCycle * TIME_CONFIG.TIME_SCALE_RATIO) / 60
      );
    } else {
      // Compressed overnight after-hours (5:30 PM -> 8:00 AM next day) over 45 real minutes
      const overnightRatio =
        (secondsIntoCycle - TIME_CONFIG.WORKDAY_REAL_SECONDS) /
        TIME_CONFIG.OVERNIGHT_REAL_SECONDS;
      offsetMinutesFromWorkStart =
        TIME_CONFIG.WORKDAY_GAME_MINUTES +
        Math.floor(overnightRatio * TIME_CONFIG.OVERNIGHT_GAME_MINUTES);
    }

    const baseStartMinutes = startingHour * 60 + startingMinute;
    const totalMinutesSinceDay1 =
      (startingDay - 1 + completedDays) * 1440 +
      baseStartMinutes +
      offsetMinutesFromWorkStart;

    const currentDay = Math.floor(totalMinutesSinceDay1 / 1440) + 1;
    const currentMonth = Math.floor((currentDay - 1) / TIME_CONFIG.DAYS_PER_MONTH) + 1;
    const minutesInDay = totalMinutesSinceDay1 % 1440;
    const currentHour = Math.floor(minutesInDay / 60);
    const currentMinute = minutesInDay % 60;

    // Day 1 = Monday (index 0)
    const dayIndex = (currentDay - 1) % 7;
    const dayOfWeek = TIME_CONFIG.DAYS_OF_WEEK[dayIndex];
    const isWeekend = dayIndex >= 5; // Saturday or Sunday

    const isWorkHours = !isWeekend && minutesInDay >= workStartMinutes && minutesInDay < workEndMinutes;
    const isOvertime = !isWeekend && minutesInDay >= workEndMinutes && currentHour < 22;

    const dayOfMonth = ((currentDay - 1) % TIME_CONFIG.DAYS_PER_MONTH) + 1;
    const isPayday = dayOfMonth === TIME_CONFIG.PAYDAY_DAY_OF_MONTH;

    return {
      currentDay,
      currentMonth,
      dayOfMonth,
      currentHour,
      currentMinute,
      dayOfWeek,
      isWorkHours,
      isOvertime,
      isWeekend,
      isPayday,
      isPaused: false,
      accelerationMultiplier: TIME_CONFIG.TIME_SCALE_RATIO,
      formattedTime: this.formatTime(currentHour, currentMinute),
      formattedDate: `Day ${currentDay} (${dayOfWeek})`
    };
  }

  /**
   * Ensure a player has a 1:1 per-player GameClockState row in PostgreSQL.
   */
  public static async ensureClockState(playerId: string) {
    return await prisma.gameClockState.upsert({
      where: { playerId },
      update: {},
      create: {
        playerId,
        accelerationMultiplier: TIME_CONFIG.TIME_SCALE_RATIO
      }
    });
  }

  /**
   * Compute the authoritative clock context without triggering payroll side effects.
   */
  public static async getCurrentContext(
    playerId: string,
    now: Date = new Date()
  ): Promise<GameClockContext> {
    const clockRecord = await GameClockService.ensureClockState(playerId);
    const effectiveEnd =
      clockRecord.isPaused && clockRecord.pausedAt ? clockRecord.pausedAt : now;
    const realSecondsElapsed = Math.max(
      0,
      Math.floor((effectiveEnd.getTime() - clockRecord.baselineRealTime.getTime()) / 1000)
    );
    const clock = GameClockService.calculateState(realSecondsElapsed, 1, 8, 0);
    clock.isPaused = clockRecord.isPaused;
    clock.accelerationMultiplier = TIME_CONFIG.TIME_SCALE_RATIO;
    return {
      clock,
      clockRecord: {
        id: clockRecord.id,
        baselineRealTime: clockRecord.baselineRealTime,
        isPaused: clockRecord.isPaused,
        pausedAt: clockRecord.pausedAt
      }
    };
  }

  /**
   * Convert a clock state to absolute game minutes since Day 1 00:00.
   */
  public static toGameMinutes(clock: Pick<GameClockState, 'currentDay' | 'currentHour' | 'currentMinute'>): number {
    return (clock.currentDay - 1) * 1440 + clock.currentHour * 60 + clock.currentMinute;
  }

  /**
   * Encode game-calendar minutes as a stable Date value for persistence.
   * The encoded year starts at 2000 so it is distinguishable from legacy real-date deadlines.
   */
  public static encodeGameTimestamp(gameMinutes: number): Date {
    return new Date(GAME_TIMESTAMP_EPOCH_MS + Math.floor(gameMinutes) * 60 * 1000);
  }

  public static decodeGameTimestamp(timestamp: Date): number {
    return Math.floor((timestamp.getTime() - GAME_TIMESTAMP_EPOCH_MS) / 60000);
  }

  private static projectGameOffsetToRealTime(baselineRealTime: Date, offsetMinutes: number): Date {
    const fullCycleGameMinutes = 1440;
    const fullCycleRealSeconds =
      TIME_CONFIG.WORKDAY_REAL_SECONDS + TIME_CONFIG.OVERNIGHT_REAL_SECONDS;
    let remaining = Math.max(0, offsetMinutes);
    const fullCycles = Math.floor(remaining / fullCycleGameMinutes);
    remaining -= fullCycles * fullCycleGameMinutes;

    let realSeconds = fullCycles * fullCycleRealSeconds;
    if (remaining <= TIME_CONFIG.WORKDAY_GAME_MINUTES) {
      realSeconds += remaining * (TIME_CONFIG.WORKDAY_REAL_SECONDS / TIME_CONFIG.WORKDAY_GAME_MINUTES);
    } else {
      realSeconds +=
        TIME_CONFIG.WORKDAY_REAL_SECONDS +
        (remaining - TIME_CONFIG.WORKDAY_GAME_MINUTES) *
          (TIME_CONFIG.OVERNIGHT_REAL_SECONDS / TIME_CONFIG.OVERNIGHT_GAME_MINUTES);
    }

    return new Date(baselineRealTime.getTime() + Math.round(realSeconds * 1000));
  }

  /**
   * Convert a duration in game minutes (from the current clock state) into the
   * projected real deadline plus the authoritative game-calendar deadline.
   */
  public static computeDeadlineFromContext(
    context: GameClockContext,
    deadlineGameHours: number
  ): { dueAt: Date; dueGameTimestamp: Date } {
    const durationMinutes = Math.max(1, Math.round(deadlineGameHours * 60));
    const currentGameMinutes = GameClockService.toGameMinutes(context.clock);
    const currentOffsetMinutes =
      currentGameMinutes -
      (TIME_CONFIG.WORK_START_HOUR * 60 + TIME_CONFIG.WORK_START_MINUTE);
    return {
      dueAt: GameClockService.projectGameOffsetToRealTime(
        context.clockRecord.baselineRealTime,
        currentOffsetMinutes + durationMinutes
      ),
      dueGameTimestamp: GameClockService.encodeGameTimestamp(currentGameMinutes + durationMinutes)
    };
  }

  public static async computeDeadline(
    playerId: string,
    deadlineGameHours: number,
    now: Date = new Date()
  ): Promise<{ dueAt: Date; dueGameTimestamp: Date; clock: GameClockState }> {
    const context = await GameClockService.getCurrentContext(playerId, now);
    return {
      ...GameClockService.computeDeadlineFromContext(context, deadlineGameHours),
      clock: context.clock
    };
  }

  /**
   * Returns true when the authoritative game deadline has passed.
   * Legacy rows whose dueGameTimestamp was stored as a real timestamp fall back to dueAt.
   */
  public static isDeadlinePassed(
    clock: GameClockState,
    dueGameTimestamp: Date,
    dueAt: Date,
    now: Date = new Date()
  ): boolean {
    const isLegacyRealTimestamp = dueGameTimestamp.getUTCFullYear() >= 2024;
    if (isLegacyRealTimestamp) {
      return now.getTime() > dueAt.getTime();
    }
    return GameClockService.toGameMinutes(clock) >= GameClockService.decodeGameTimestamp(dueGameTimestamp);
  }

  /**
   * Server-authoritative clock sync + idempotent Payday salary catch-up.
   * Called on game load / periodic HUD heartbeat.
   */
  public static async syncPlayerClock(playerId: string) {
    const [context, employee, settings] = await Promise.all([
      GameClockService.getCurrentContext(playerId),
      prisma.employee.findFirst({
        where: { playerId, isCurrent: true },
        select: { id: true }
      }),
      GameSettingsService.getAll()
    ]);
    const { clock: state, clockRecord } = context;
    state.accelerationMultiplier = settings.workHours.accelerationMultiplier;
    state.isPayday = state.dayOfMonth === settings.payrollCycle.paydayDayOfMonth;
    const now = new Date();

    const completedPaydays =
      state.dayOfMonth >= settings.payrollCycle.paydayDayOfMonth
        ? state.currentMonth
        : state.currentMonth - 1;

    const payrollPayouts: Array<{ month: number; amount: number; newBalance: number }> = [];

    if (employee && completedPaydays >= 1) {
      // Check which salary months have already been paid so we only trigger missing ones
      const existingSalaryTxs = await prisma.transaction.findMany({
        where: {
          wallet: { playerId },
          idempotencyKey: { startsWith: `salary:${employee.id}:month:` }
        },
        select: { idempotencyKey: true }
      });
      const paidKeys = new Set(existingSalaryTxs.map((t) => t.idempotencyKey));

      for (let m = 1; m <= completedPaydays; m++) {
        const key = `salary:${employee.id}:month:${m}`;
        if (!paidKeys.has(key)) {
          const res = await EconomyService.disburseSalary(employee.id, m);
          if (!res.idempotencyHit && res.transaction) {
            payrollPayouts.push({
              month: m,
              amount: res.transaction.amount,
              newBalance: res.newBalance
            });
          }
        }
      }
    }

    await prisma.gameClockState.update({
      where: { id: clockRecord.id },
      data: { lastCatchupAt: now }
    });

    return {
      clock: state,
      payrollPayouts
    };
  }

  /**
   * Format 24h hour and minute into standard 12h display string.
   */
  public static formatTime(hour: number, minute: number): string {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    const displayMinute = minute < 10 ? `0${minute}` : `${minute}`;
    return `${displayHour}:${displayMinute} ${period}`;
  }

  /**
   * Determine deadline status for an active brief.
   */
  public static checkDeadline(deadlineDay: number, deadlineHour: number, currentDay: number, currentHour: number): {
    isExpired: boolean;
    hoursRemaining: number;
    urgency: 'normal' | 'urgent' | 'critical' | 'expired';
  } {
    const deadlineTotalHours = deadlineDay * 24 + deadlineHour;
    const currentTotalHours = currentDay * 24 + currentHour;
    const hoursRemaining = deadlineTotalHours - currentTotalHours;

    if (hoursRemaining <= 0) {
      return { isExpired: true, hoursRemaining: 0, urgency: 'expired' };
    }
    if (hoursRemaining <= 4) {
      return { isExpired: false, hoursRemaining, urgency: 'critical' };
    }
    if (hoursRemaining <= 12) {
      return { isExpired: false, hoursRemaining, urgency: 'urgent' };
    }
    return { isExpired: false, hoursRemaining, urgency: 'normal' };
  }
}

