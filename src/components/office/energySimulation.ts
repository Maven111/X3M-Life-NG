/**
 * Player attribute + end-of-workday energy simulation (pure, side-effect free).
 *
 * Attributes live on the client and are persisted by the office scene. Every weekday
 * workday accumulates a ledger of work performed, office interactions and restorative
 * breaks. When the server-authoritative clock reaches 5:30 PM (or when a player returns
 * after a workday has already ended), the ledger is settled once and energy is reduced.
 */

export interface PlayerAttributes {
  energy: number;
  creativity: number;
  criticalThinking: number;
  communication: number;
  mentalHealth: number;
}

export const DEFAULT_PLAYER_ATTRIBUTES: PlayerAttributes = {
  energy: 88,
  creativity: 74,
  criticalThinking: 70,
  communication: 72,
  mentalHealth: 82
};

export const PLAYER_ATTRIBUTES_STORAGE_KEY = 'x3m_player_attributes_v1';
export const WORKDAY_LEDGER_STORAGE_KEY = 'x3m_workday_energy_ledger_v1';

const ATTRIBUTE_KEYS: Array<keyof PlayerAttributes> = [
  'energy',
  'creativity',
  'criticalThinking',
  'communication',
  'mentalHealth'
];

function clampAttribute(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function normalizePlayerAttributes(raw: unknown): PlayerAttributes {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PLAYER_ATTRIBUTES };
  const obj = raw as Record<string, unknown>;
  const next = { ...DEFAULT_PLAYER_ATTRIBUTES };
  for (const key of ATTRIBUTE_KEYS) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      next[key] = clampAttribute(value);
    }
  }
  return next;
}

export function applyPlayerAttributeDelta(
  current: PlayerAttributes,
  delta: Partial<PlayerAttributes>
): PlayerAttributes {
  return {
    energy: clampAttribute(current.energy + (delta.energy ?? 0)),
    creativity: clampAttribute(current.creativity + (delta.creativity ?? 0)),
    criticalThinking: clampAttribute(current.criticalThinking + (delta.criticalThinking ?? 0)),
    communication: clampAttribute(current.communication + (delta.communication ?? 0)),
    mentalHealth: clampAttribute(current.mentalHealth + (delta.mentalHealth ?? 0))
  };
}

export type WorkdayActivityKey =
  | 'desk_work'
  | 'brief_submitted'
  | 'brief_graded'
  | 'meeting_alignment'
  | 'meeting_brainstorm'
  | 'meeting_review'
  | 'meeting_dry_run'
  | 'meeting_lead_chat'
  | 'meeting_tgit'
  | 'conversation'
  | 'passing_greeting'
  | 'rest_water'
  | 'rest_coffee'
  | 'rest_snooker'
  | 'rest_meal'
  | 'rest_break'
  | 'rest_walk';

export type WorkdayActivityBucket = 'work' | 'interaction' | 'rest';

export interface WorkdayActivityRule {
  bucket: WorkdayActivityBucket;
  points: number;
  dailyCap: number;
}

export const WORKDAY_ACTIVITY_RULES: Record<WorkdayActivityKey, WorkdayActivityRule> = {
  // Work performed
  desk_work: { bucket: 'work', points: 1, dailyCap: 6 },
  brief_submitted: { bucket: 'work', points: 2, dailyCap: 3 },
  brief_graded: { bucket: 'work', points: 2, dailyCap: 4 },
  meeting_alignment: { bucket: 'work', points: 2, dailyCap: 2 },
  meeting_brainstorm: { bucket: 'work', points: 2, dailyCap: 2 },
  meeting_review: { bucket: 'work', points: 2, dailyCap: 2 },
  meeting_dry_run: { bucket: 'work', points: 2, dailyCap: 2 },
  meeting_lead_chat: { bucket: 'work', points: 2, dailyCap: 2 },
  // Office interactions (social battery)
  meeting_tgit: { bucket: 'interaction', points: 2, dailyCap: 1 },
  conversation: { bucket: 'interaction', points: 1, dailyCap: 5 },
  passing_greeting: { bucket: 'interaction', points: 1, dailyCap: 3 },
  // Restorative breaks (offset end-of-day fatigue)
  rest_water: { bucket: 'rest', points: 2, dailyCap: 3 },
  rest_coffee: { bucket: 'rest', points: 1, dailyCap: 2 },
  rest_snooker: { bucket: 'rest', points: 2, dailyCap: 2 },
  rest_meal: { bucket: 'rest', points: 2, dailyCap: 2 },
  rest_break: { bucket: 'rest', points: 2, dailyCap: 2 },
  rest_walk: { bucket: 'rest', points: 3, dailyCap: 1 }
};

export const WORKDAY_ENERGY_CONFIG = {
  baseDrain: 6,
  maxWorkDrain: 16,
  maxInteractionDrain: 8,
  maxRestRecovery: 12,
  maxTotalDepletion: 30,
  workEndHour: 17,
  workEndMinute: 30,
  maxStoredDays: 14,
  maxStoredCount: 99
} as const;

export interface WorkdayEnergyLedger {
  dayKey: string;
  dayName: string;
  gameDay: number;
  checkedIn: boolean;
  counts: Partial<Record<WorkdayActivityKey, number>>;
  settled: boolean;
  settledDepletion?: number;
  settledAtIso?: string;
}

export interface WorkdayEnergyBreakdown {
  isWeekday: boolean;
  active: boolean;
  baseDrain: number;
  workDrain: number;
  interactionDrain: number;
  restRecovery: number;
  totalDepletion: number;
  workActions: number;
  interactions: number;
  restBreaks: number;
}

export interface WorkdayClockSnapshot {
  dayKey: string;
  dayName: string;
  gameDay: number;
  hour: number;
  minute: number;
  isWeekend: boolean;
}

export function isWeekdayGameDay(gameDay: number, dayName?: string): boolean {
  if (Number.isFinite(gameDay) && gameDay >= 1) {
    // Day 1 is Monday, matching GameClockService.
    return (Math.floor(gameDay) - 1) % 7 < 5;
  }
  if (dayName) {
    return !/saturday|sunday/i.test(dayName);
  }
  return false;
}

export function createWorkdayLedger(input: {
  dayKey: string;
  dayName: string;
  gameDay: number;
}): WorkdayEnergyLedger {
  return {
    dayKey: input.dayKey,
    dayName: input.dayName || 'Workday',
    gameDay: Number.isFinite(input.gameDay) ? Math.max(1, Math.floor(input.gameDay)) : 1,
    checkedIn: false,
    counts: {},
    settled: false
  };
}

function normalizeLedger(raw: unknown): WorkdayEnergyLedger | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.dayKey !== 'string' || !obj.dayKey.trim()) return null;

  const counts: Partial<Record<WorkdayActivityKey, number>> = {};
  if (obj.counts && typeof obj.counts === 'object') {
    for (const [key, value] of Object.entries(obj.counts as Record<string, unknown>)) {
      if (!(key in WORKDAY_ACTIVITY_RULES)) continue;
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) continue;
      counts[key as WorkdayActivityKey] = Math.min(
        WORKDAY_ENERGY_CONFIG.maxStoredCount,
        Math.floor(value)
      );
    }
  }

  const gameDayRaw = typeof obj.gameDay === 'number' && Number.isFinite(obj.gameDay) ? obj.gameDay : 1;
  const ledger: WorkdayEnergyLedger = {
    dayKey: obj.dayKey,
    dayName: typeof obj.dayName === 'string' && obj.dayName ? obj.dayName : 'Workday',
    gameDay: Math.max(1, Math.floor(gameDayRaw)),
    checkedIn: Boolean(obj.checkedIn),
    counts,
    settled: Boolean(obj.settled)
  };
  if (typeof obj.settledDepletion === 'number' && Number.isFinite(obj.settledDepletion)) {
    ledger.settledDepletion = Math.max(0, Math.min(100, Math.round(obj.settledDepletion)));
  }
  if (typeof obj.settledAtIso === 'string') {
    ledger.settledAtIso = obj.settledAtIso;
  }
  return ledger;
}

export function normalizeWorkdayLedgers(raw: unknown): Record<string, WorkdayEnergyLedger> {
  const result: Record<string, WorkdayEnergyLedger> = {};
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const ledger = normalizeLedger(entry);
      if (ledger) result[ledger.dayKey] = ledger;
    }
  } else if (raw && typeof raw === 'object') {
    for (const value of Object.values(raw as Record<string, unknown>)) {
      const ledger = normalizeLedger(value);
      if (ledger) result[ledger.dayKey] = ledger;
    }
  }
  return pruneWorkdayLedgers(result);
}

export function pruneWorkdayLedgers(
  ledgers: Record<string, WorkdayEnergyLedger>,
  maxEntries: number = WORKDAY_ENERGY_CONFIG.maxStoredDays
): Record<string, WorkdayEnergyLedger> {
  const entries = Object.entries(ledgers)
    .filter(([key, ledger]) => ledger && ledger.dayKey === key)
    .sort((a, b) => b[1].gameDay - a[1].gameDay || b[0].localeCompare(a[0]));
  return Object.fromEntries(entries.slice(0, maxEntries));
}

export function recordWorkdayActivity(
  ledger: WorkdayEnergyLedger,
  activity: WorkdayActivityKey
): WorkdayEnergyLedger {
  if (ledger.settled || !(activity in WORKDAY_ACTIVITY_RULES)) return ledger;
  const current = ledger.counts[activity] ?? 0;
  if (current >= WORKDAY_ENERGY_CONFIG.maxStoredCount) return ledger;
  return {
    ...ledger,
    counts: {
      ...ledger.counts,
      [activity]: current + 1
    }
  };
}

export function markWorkdayCheckedIn(ledger: WorkdayEnergyLedger): WorkdayEnergyLedger {
  if (ledger.settled || ledger.checkedIn) return ledger;
  return { ...ledger, checkedIn: true };
}

export function computeWorkdayEnergyBreakdown(ledger: WorkdayEnergyLedger): WorkdayEnergyBreakdown {
  const isWeekday = isWeekdayGameDay(ledger.gameDay, ledger.dayName);
  if (!isWeekday) {
    return {
      isWeekday: false,
      active: false,
      baseDrain: 0,
      workDrain: 0,
      interactionDrain: 0,
      restRecovery: 0,
      totalDepletion: 0,
      workActions: 0,
      interactions: 0,
      restBreaks: 0
    };
  }

  let workUnits = 0;
  let interactionUnits = 0;
  let restUnits = 0;
  let workActions = 0;
  let interactions = 0;
  let restBreaks = 0;

  for (const [key, rawCount] of Object.entries(ledger.counts)) {
    const rule = WORKDAY_ACTIVITY_RULES[key as WorkdayActivityKey];
    if (!rule) continue;
    const countValue = typeof rawCount === 'number' && Number.isFinite(rawCount) ? rawCount : 0;
    const count = Math.max(0, Math.min(rule.dailyCap, Math.floor(countValue)));
    if (count === 0) continue;
    const contribution = count * rule.points;
    if (rule.bucket === 'work') {
      workUnits += contribution;
      workActions += count;
    } else if (rule.bucket === 'interaction') {
      interactionUnits += contribution;
      interactions += count;
    } else {
      restUnits += contribution;
      restBreaks += count;
    }
  }

  const active = ledger.checkedIn || workActions > 0 || interactions > 0 || restBreaks > 0;
  if (!active) {
    return {
      isWeekday: true,
      active: false,
      baseDrain: 0,
      workDrain: 0,
      interactionDrain: 0,
      restRecovery: 0,
      totalDepletion: 0,
      workActions: 0,
      interactions: 0,
      restBreaks: 0
    };
  }

  const baseDrain = WORKDAY_ENERGY_CONFIG.baseDrain;
  const workDrain = Math.min(WORKDAY_ENERGY_CONFIG.maxWorkDrain, workUnits);
  const interactionDrain = Math.min(WORKDAY_ENERGY_CONFIG.maxInteractionDrain, interactionUnits);
  const restRecovery = Math.min(WORKDAY_ENERGY_CONFIG.maxRestRecovery, restUnits);
  const rawTotal = baseDrain + workDrain + interactionDrain - restRecovery;
  const totalDepletion = Math.max(
    0,
    Math.min(WORKDAY_ENERGY_CONFIG.maxTotalDepletion, Math.round(rawTotal))
  );

  return {
    isWeekday: true,
    active: true,
    baseDrain,
    workDrain,
    interactionDrain,
    restRecovery,
    totalDepletion,
    workActions,
    interactions,
    restBreaks
  };
}

/**
 * A ledger is due once its weekday has ended (5:30 PM on the same day) or when the
 * server clock has moved on to a later game day. Weekends are marked settled with zero
 * depletion because weekend work has its own energy model.
 */
export function shouldSettleWorkdayLedger(
  ledger: WorkdayEnergyLedger,
  now: WorkdayClockSnapshot
): boolean {
  if (ledger.settled) return false;
  if (!isWeekdayGameDay(ledger.gameDay, ledger.dayName)) return true;
  if (!isWeekdayGameDay(now.gameDay, now.dayName) && ledger.dayKey !== now.dayKey) return true;

  if (Number.isFinite(now.gameDay) && Number.isFinite(ledger.gameDay)) {
    if (ledger.gameDay < now.gameDay) return true;
    if (ledger.gameDay > now.gameDay) return false;
  }

  if (ledger.dayKey !== now.dayKey) return true;
  if (now.isWeekend) return false;

  const endOfWorkMinutes =
    WORKDAY_ENERGY_CONFIG.workEndHour * 60 + WORKDAY_ENERGY_CONFIG.workEndMinute;
  return now.hour * 60 + now.minute >= endOfWorkMinutes;
}
