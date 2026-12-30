import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HRActionType, HRRecordStatus, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';
import { OfficeEventService } from '@/services/office-event.service';
import { GameSettingsService } from '@/services/game-settings.service';
import {
  getEmployeeHrState,
  saveEmployeeHrState,
  type AttendanceRecordDTO
} from '@/services/hr-state.service';

export const dynamic = 'force-dynamic';

const HrActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('check_in')
  }),
  z.object({
    action: z.literal('miss_checkin')
  }),
  z.object({
    action: z.literal('apply_leave'),
    leaveType: z.string().min(2).max(60),
    days: z.union([z.literal(2), z.literal(5), z.literal(7)]),
    currentGameDay: z.number().int().min(1).optional()
  }),
  z.object({
    action: z.literal('defer_leave'),
    currentGameDay: z.number().int().min(1).optional()
  }),
  z.object({
    action: z.literal('visit_on_leave'),
    currentGameDay: z.number().int().min(1).optional()
  }),
  z.object({
    action: z.literal('sync_progression'),
    progressionState: z.record(z.string(), z.unknown())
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
    const { clock } = await GameClockService.syncPlayerClock(player.id);
    const serverDayKey = clock.formattedDate;
    const serverDayName = clock.dayOfWeek;
    const serverGameDay = clock.currentDay;

    if (action.action === 'check_in') {
      if (clock.isWeekend) {
        return NextResponse.json(
          { error: 'Check-in is only available on weekdays.' },
          { status: 400 }
        );
      }
      if (!state.attendanceRecords.some((r) => r.dayKey === serverDayKey)) {
        const minsInDay = clock.currentHour * 60 + clock.currentMinute;
        const derivedStatus: 'On Time' | 'Late' = minsInDay > 9 * 60 ? 'Late' : 'On Time';
        const rec: AttendanceRecordDTO = {
          dayKey: serverDayKey,
          dayName: serverDayName,
          gameDay: serverGameDay,
          checkedInAt: clock.formattedTime,
          status: derivedStatus,
          recordedAtIso: new Date().toISOString()
        };
        state.attendanceRecords = [rec, ...state.attendanceRecords].slice(0, 60);
      }
    } else if (action.action === 'miss_checkin') {
      if (clock.isWeekend || clock.currentHour < 10) {
        return NextResponse.json(
          { error: 'Missed check-in can only be recorded on weekdays at or after 10:00 AM.' },
          { status: 400 }
        );
      }
      if (!state.attendanceRecords.some((r) => r.dayKey === serverDayKey)) {
        const rec: AttendanceRecordDTO = {
          dayKey: serverDayKey,
          dayName: serverDayName,
          gameDay: serverGameDay,
          checkedInAt: '—',
          status: 'Missed',
          recordedAtIso: new Date().toISOString()
        };
        state.attendanceRecords = [rec, ...state.attendanceRecords].slice(0, 60);

        await OfficeEventService.applyMissedCheckInPenalty(player.id, employee.id, clock.currentDay).catch(() => {});

        // Issue a formal HR Query + persistent inbox letter based on configured hr.warning_thresholds
        const settings = await GameSettingsService.getAll();
        const threshold = Math.max(1, settings.hrWarnings.formalWarningAfterWarnings);
        const missedCount = state.attendanceRecords.filter((r) => r.status === 'Missed').length;
        if (missedCount >= threshold && missedCount % threshold === 0) {
          const queryRecord = await prisma.hRRecord.create({
            data: {
              employeeId: employee.id,
              actionType: HRActionType.QUERY,
              severity: Math.min(3, Math.floor(missedCount / 2)),
              status: HRRecordStatus.OPEN,
              reason: `Formal HR Query: ${missedCount} missed weekday check-ins recorded (latest: ${serverDayName}, Day ${serverGameDay}).`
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
    } else if (action.action === 'apply_leave') {
      const effectiveDay = serverGameDay;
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
      const daysPost = Math.max(0, serverGameDay - employee.hiredGameDay);
      state.deferredLeaveCycle = Math.max(1, Math.floor(daysPost / 60));
    } else if (action.action === 'visit_on_leave') {
      if (state.activeLeave) {
        state.activeLeave = {
          ...state.activeLeave,
          voluntaryOfficeDay: serverGameDay
        };
      }
    } else if (action.action === 'sync_progression') {
      state.progressionState = {
        ...(state.progressionState ?? {}),
        ...action.progressionState
      };
    }

    const saved = await saveEmployeeHrState(employee.id, state, user.id);
    return NextResponse.json({ hrState: saved });
  } catch (err) {
    console.error('[API /api/hr/state POST] Error:', err);
    return NextResponse.json({ error: 'Failed to save HR state' }, { status: 500 });
  }
}
