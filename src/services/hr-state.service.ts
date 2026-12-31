import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { invalidatePlayerCache } from './player.service';

export type AttendanceStatus = 'On Time' | 'Late' | 'Missed' | 'Weekend Shift' | 'Weekend Visit';

export interface AttendanceRecordDTO {
  dayKey: string;
  dayName: string;
  gameDay: number;
  checkedInAt: string;
  status: AttendanceStatus;
  recordedAtIso: string;
}

export interface ActiveLeaveDTO {
  startDay: number;
  endDay: number;
  days: 2 | 5 | 7;
  leaveType: string;
  voluntaryOfficeDay?: number | null;
}

export interface EmployeeHrStateDTO {
  attendanceRecords: AttendanceRecordDTO[];
  officeEngagementScore: number;
  lastLeaveCycle: number;
  deferredLeaveCycle: number;
  activeLeave: ActiveLeaveDTO | null;
  progressionState?: Record<string, unknown>;
}

export const DEFAULT_HR_STATE: EmployeeHrStateDTO = {
  attendanceRecords: [],
  officeEngagementScore: 75,
  lastLeaveCycle: 0,
  deferredLeaveCycle: 0,
  activeLeave: null,
  progressionState: {}
};

export function normalizeHrState(raw: unknown): EmployeeHrStateDTO {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_HR_STATE, attendanceRecords: [] };
  }
  const obj = raw as Record<string, unknown>;
  const records = Array.isArray(obj.attendanceRecords)
    ? (obj.attendanceRecords as AttendanceRecordDTO[]).filter(
        (r) => r && typeof r.dayKey === 'string' && typeof r.status === 'string'
      )
    : [];
  const eng =
    typeof obj.officeEngagementScore === 'number' && Number.isFinite(obj.officeEngagementScore)
      ? Math.max(0, Math.min(100, Math.round(obj.officeEngagementScore)))
      : 75;
  const lastLeaveCycle =
    typeof obj.lastLeaveCycle === 'number' && Number.isFinite(obj.lastLeaveCycle)
      ? Math.max(0, Math.floor(obj.lastLeaveCycle))
      : 0;
  const deferredLeaveCycle =
    typeof obj.deferredLeaveCycle === 'number' && Number.isFinite(obj.deferredLeaveCycle)
      ? Math.max(0, Math.floor(obj.deferredLeaveCycle))
      : 0;
  const leaveRaw = obj.activeLeave as Record<string, unknown> | null | undefined;
  const activeLeave: ActiveLeaveDTO | null =
    leaveRaw &&
    typeof leaveRaw.startDay === 'number' &&
    typeof leaveRaw.endDay === 'number' &&
    (leaveRaw.days === 2 || leaveRaw.days === 5 || leaveRaw.days === 7) &&
    typeof leaveRaw.leaveType === 'string'
      ? {
          startDay: leaveRaw.startDay,
          endDay: leaveRaw.endDay,
          days: leaveRaw.days,
          leaveType: leaveRaw.leaveType,
          voluntaryOfficeDay:
            typeof leaveRaw.voluntaryOfficeDay === 'number' ? leaveRaw.voluntaryOfficeDay : null
        }
      : null;

  return {
    attendanceRecords: records.slice(0, 60),
    officeEngagementScore: eng,
    lastLeaveCycle,
    deferredLeaveCycle,
    activeLeave,
    progressionState:
      obj.progressionState && typeof obj.progressionState === 'object' && !Array.isArray(obj.progressionState)
        ? (obj.progressionState as Record<string, unknown>)
        : {}
  };
}

export function computeAttendancePercent(
  records: AttendanceRecordDTO[],
  currentGameDay: number,
  hiredGameDay: number
): number {
  const daysElapsed = Math.max(1, currentGameDay - hiredGameDay + 1);
  // Count weekdays in elapsed days (5 out of every 7)
  const expectedWeekdays = Math.max(
    1,
    Array.from({ length: daysElapsed }, (_, i) => ((Math.max(1, hiredGameDay) + i - 1) % 7) < 5).filter(
      Boolean
    ).length
  );
  const presentWeekdays = records.filter(
    (r) => r.status === 'On Time' || r.status === 'Late'
  ).length;
  return Math.min(100, Math.round((presentWeekdays / Math.max(expectedWeekdays, presentWeekdays)) * 100));
}

export async function getEmployeeHrState(employeeId: string): Promise<EmployeeHrStateDTO> {
  const rows = await prisma.$queryRaw<Array<{ hr_state: unknown }>>`
    SELECT hr_state FROM employees WHERE id = ${employeeId}::uuid LIMIT 1
  `;
  return normalizeHrState(rows[0]?.hr_state);
}

export async function saveEmployeeHrState(
  employeeId: string,
  state: EmployeeHrStateDTO,
  supabaseAuthId?: string
): Promise<EmployeeHrStateDTO> {
  const normalized = normalizeHrState(state);
  await prisma.$executeRaw`
    UPDATE employees
    SET hr_state = ${JSON.stringify(normalized)}::jsonb,
        updated_at = NOW()
    WHERE id = ${employeeId}::uuid
  `;
  invalidatePlayerCache(supabaseAuthId);
  return normalized;
}

/**
 * Transaction-scoped HR state helpers used to keep economy and HR mutations atomic.
 */
export async function getEmployeeHrStateForUpdate(
  tx: Prisma.TransactionClient,
  employeeId: string
): Promise<EmployeeHrStateDTO> {
  const rows = await tx.$queryRaw<Array<{ hr_state: unknown }>>`
    SELECT hr_state FROM employees WHERE id = ${employeeId}::uuid FOR UPDATE
  `;
  return normalizeHrState(rows[0]?.hr_state);
}

export async function saveEmployeeHrStateInTx(
  tx: Prisma.TransactionClient,
  employeeId: string,
  state: EmployeeHrStateDTO
): Promise<EmployeeHrStateDTO> {
  const normalized = normalizeHrState(state);
  await tx.$executeRaw`
    UPDATE employees
    SET hr_state = ${JSON.stringify(normalized)}::jsonb,
        updated_at = NOW()
    WHERE id = ${employeeId}::uuid
  `;
  return normalized;
}

export async function adjustEmployeeEngagementInTx(
  tx: Prisma.TransactionClient,
  employeeId: string,
  delta: number
): Promise<EmployeeHrStateDTO> {
  const state = await getEmployeeHrStateForUpdate(tx, employeeId);
  state.officeEngagementScore = Math.max(
    0,
    Math.min(100, Math.round(state.officeEngagementScore + delta))
  );
  return saveEmployeeHrStateInTx(tx, employeeId, state);
}
