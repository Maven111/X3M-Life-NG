import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HRActionType, HRRecordStatus, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';
import {
  getEmployeeHrState,
  saveEmployeeHrState,
  type AttendanceRecordDTO
} from '@/services/hr-state.service';

export const dynamic = 'force-dynamic';

const HrActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('check_in'),
    dayKey: z.string().min(1).max(60),
    dayName: z.string().min(1).max(24),
    gameDay: z.number().int().min(1),
    checkedInAt: z.string().min(1).max(24),
    status: z.enum(['On Time', 'Late'])
  }),
  z.object({
    action: z.literal('miss_checkin'),
    dayKey: z.string().min(1).max(60),
    dayName: z.string().min(1).max(24),
    gameDay: z.number().int().min(1)
  }),
  z.object({
    action: z.literal('adjust_engagement'),
    delta: z.number().int().min(-25).max(25)
  }),
  z.object({
    action: z.literal('apply_leave'),
    leaveType: z.string().min(2).max(60),
    days: z.union([z.literal(2), z.literal(5), z.literal(7)]),
    currentGameDay: z.number().int().min(1)
  }),
  z.object({
    action: z.literal('defer_leave'),
    currentGameDay: z.number().int().min(1)
  }),
  z.object({
    action: z.literal('visit_on_leave'),
    currentGameDay: z.number().int().min(1)
  })
]);

/**
 * GET /api/hr/state
 * Returns the authenticated employee's server-persisted attendance, leave, and engagement state.
 */
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const employee = player.employees?.[0];
    if (!employee) {
      return NextResponse.json({ error: 'Employee record not found' }, { status: 400 });
    }
    const hrState = await getEmployeeHrState(employee.id);
    return NextResponse.json({ hrState });
  } catch (err) {
    console.error('[API /api/hr/state GET] Error:', err);
    return NextResponse.json({ error: 'Failed to load HR state' }, { status: 500 });
  }
}

/**
 * POST /api/hr/state
 * Mutates attendance, leave, or office engagement score atomically on the server.
 */
export async function POST(req: Request) {
  try {
    const supabase = createServerSupabaseClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json().catch(() => null);
    const parsed = HrActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid HR state action' },
        { status: 400 }
      );
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const employee = player.employees?.[0];
    if (!employee) {
      return NextResponse.json({ error: 'Employee record not found' }, { status: 400 });
    }

    const state = await getEmployeeHrState(employee.id);
    const action = parsed.data;

    if (action.action === 'check_in') {
      if (!state.attendanceRecords.some((r) => r.dayKey === action.dayKey)) {
        const rec: AttendanceRecordDTO = {
          dayKey: action.dayKey,
          dayName: action.dayName,
          gameDay: action.gameDay,
          checkedInAt: action.checkedInAt,
          status: action.status,
          recordedAtIso: new Date().toISOString()
        };
        state.attendanceRecords = [rec, ...state.attendanceRecords].slice(0, 60);
      }
    } else if (action.action === 'miss_checkin') {
      if (!state.attendanceRecords.some((r) => r.dayKey === action.dayKey)) {
        const rec: AttendanceRecordDTO = {
          dayKey: action.dayKey,
          dayName: action.dayName,
          gameDay: action.gameDay,
          checkedInAt: '—',
          status: 'Missed',
          recordedAtIso: new Date().toISOString()
        };
        state.attendanceRecords = [rec, ...state.attendanceRecords].slice(0, 60);

        // Issue a formal HR Query + persistent inbox letter every 2 missed weekday check-ins
        const missedCount = state.attendanceRecords.filter((r) => r.status === 'Missed').length;
        if (missedCount >= 2 && missedCount % 2 === 0) {
          const queryRecord = await prisma.hRRecord.create({
            data: {
              employeeId: employee.id,
              actionType: HRActionType.QUERY,
              severity: Math.min(3, Math.floor(missedCount / 2)),
              status: HRRecordStatus.OPEN,
              reason: `Formal HR Query: ${missedCount} missed weekday check-ins recorded (latest: ${action.dayName}, Day ${action.gameDay}).`
            }
          });
          await prisma.employee.update({
            where: { id: employee.id },
            data: { warningCount: { increment: 1 } }
          });
          await prisma.notification.create({
            data: {
              playerId: player.id,
              type: NotificationType.HR_NOTICE,
              title: 'Formal HR Query · Missed Attendance',
              message: `HR has issued a formal query regarding ${missedCount} missed weekday check-ins. Please submit your explanation in My inbox.`,
              payload: {
                kind: 'QUERY',
                hrRecordId: queryRecord.id,
                playerName: player.profile?.displayName || player.fullName || 'Team Member',
                jobTitle: employee.jobRole.title,
                businessUnit: employee.organisationUnit.name,
                category: 'ATTENDANCE',
                missedCount,
                penaltyTotal: missedCount * 50000,
                issuedDate: new Date().toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                  timeZone: 'Africa/Lagos'
                })
              } as unknown as Prisma.InputJsonValue
            }
          });
        }
      }
    } else if (action.action === 'adjust_engagement') {
      state.officeEngagementScore = Math.max(
        0,
        Math.min(100, state.officeEngagementScore + action.delta)
      );
    } else if (action.action === 'apply_leave') {
      const { clock } = await GameClockService.syncPlayerClock(player.id);
      const effectiveDay = Math.max(action.currentGameDay, clock.currentDay);
      const daysPost = Math.max(0, effectiveDay - employee.hiredGameDay);
      const cycle = Math.floor(daysPost / 60);
      if (daysPost < 60 || cycle <= state.lastLeaveCycle) {
        return NextResponse.json(
          { error: 'Not eligible for leave yet (60 days post-onboarding required).' },
          { status: 400 }
        );
      }
      state.lastLeaveCycle = cycle;
      state.deferredLeaveCycle = cycle;
      state.activeLeave = {
        startDay: effectiveDay + 1,
        endDay: effectiveDay + action.days,
        days: action.days,
        leaveType: action.leaveType,
        voluntaryOfficeDay: null
      };
    } else if (action.action === 'defer_leave') {
      const daysPost = Math.max(0, action.currentGameDay - employee.hiredGameDay);
      state.deferredLeaveCycle = Math.max(1, Math.floor(daysPost / 60));
    } else if (action.action === 'visit_on_leave') {
      if (state.activeLeave) {
        state.activeLeave = {
          ...state.activeLeave,
          voluntaryOfficeDay: action.currentGameDay
        };
      }
    }

    const saved = await saveEmployeeHrState(employee.id, state, user.id);
    return NextResponse.json({ hrState: saved });
  } catch (err) {
    console.error('[API /api/hr/state POST] Error:', err);
    return NextResponse.json({ error: 'Failed to save HR state' }, { status: 500 });
  }
}
