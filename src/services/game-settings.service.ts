import { prisma } from '@/lib/prisma';

export interface WorkHoursSetting {
  startHour: number;
  endHour: number;
  accelerationMultiplier: number;
}

export interface PayrollCycleSetting {
  paydayDayOfMonth: number;
  daysPerMonth: number;
}

export interface HrWarningThresholdsSetting {
  informalWarningBelowScore: number;
  formalWarningAfterWarnings: number;
  terminationAfterWarnings: number;
}

export interface AbsenceGraceSetting {
  graceGameHours: number;
}

const DEFAULTS = {
  workHours: { startHour: 8, endHour: 17.5, accelerationMultiplier: 1.5 } satisfies WorkHoursSetting,
  payrollCycle: { paydayDayOfMonth: 25, daysPerMonth: 30 } satisfies PayrollCycleSetting,
  hrWarnings: {
    informalWarningBelowScore: 55,
    formalWarningAfterWarnings: 2,
    terminationAfterWarnings: 3
  } satisfies HrWarningThresholdsSetting,
  absenceGrace: { graceGameHours: 6 } satisfies AbsenceGraceSetting
};

const CACHE_TTL_MS = 60_000;
let cachedAt = 0;
let cachedSettings: typeof DEFAULTS | null = null;

export class GameSettingsService {
  public static async getAll(): Promise<typeof DEFAULTS> {
    if (cachedSettings && Date.now() - cachedAt < CACHE_TTL_MS) {
      return cachedSettings;
    }

    try {
      const rows = await prisma.gameSetting.findMany({
        where: {
          key: {
            in: [
              'clock.work_hours',
              'payroll.cycle_days',
              'hr.warning_thresholds',
              'absence.grace_hours'
            ]
          }
        }
      });

      const byKey = new Map(rows.map((r) => [r.key, r.value as Record<string, unknown>]));
      const wh = byKey.get('clock.work_hours');
      const pc = byKey.get('payroll.cycle_days');
      const hw = byKey.get('hr.warning_thresholds');
      const ag = byKey.get('absence.grace_hours');

      cachedSettings = {
        workHours: {
          startHour: typeof wh?.startHour === 'number' ? wh.startHour : DEFAULTS.workHours.startHour,
          endHour: typeof wh?.endHour === 'number' ? wh.endHour : DEFAULTS.workHours.endHour,
          accelerationMultiplier:
            typeof wh?.accelerationMultiplier === 'number'
              ? wh.accelerationMultiplier
              : DEFAULTS.workHours.accelerationMultiplier
        },
        payrollCycle: {
          paydayDayOfMonth:
            typeof pc?.paydayDayOfMonth === 'number'
              ? pc.paydayDayOfMonth
              : DEFAULTS.payrollCycle.paydayDayOfMonth,
          daysPerMonth:
            typeof pc?.daysPerMonth === 'number' ? pc.daysPerMonth : DEFAULTS.payrollCycle.daysPerMonth
        },
        hrWarnings: {
          informalWarningBelowScore:
            typeof hw?.informalWarningBelowScore === 'number'
              ? hw.informalWarningBelowScore
              : DEFAULTS.hrWarnings.informalWarningBelowScore,
          formalWarningAfterWarnings:
            typeof hw?.formalWarningAfterWarnings === 'number'
              ? hw.formalWarningAfterWarnings
              : DEFAULTS.hrWarnings.formalWarningAfterWarnings,
          terminationAfterWarnings:
            typeof hw?.terminationAfterWarnings === 'number'
              ? hw.terminationAfterWarnings
              : DEFAULTS.hrWarnings.terminationAfterWarnings
        },
        absenceGrace: {
          graceGameHours:
            typeof ag?.graceGameHours === 'number'
              ? ag.graceGameHours
              : DEFAULTS.absenceGrace.graceGameHours
        }
      };
      cachedAt = Date.now();
      return cachedSettings;
    } catch {
      return DEFAULTS;
    }
  }
}
