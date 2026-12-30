import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';
import { CareerService } from '@/services/career.service';
import {
  computeAttendancePercent,
  getEmployeeHrState
} from '@/services/hr-state.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/career/eligibility
 * Evaluates the authenticated player's promotion eligibility using server-authoritative
 * clock, brief completion, attendance, and office engagement state.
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
      return NextResponse.json({ error: 'Employee record not found. Complete onboarding first.' }, { status: 400 });
    }

    const [{ clock }, hrState] = await Promise.all([
      GameClockService.syncPlayerClock(player.id),
      getEmployeeHrState(employee.id)
    ]);

    const attendancePercent = computeAttendancePercent(
      hrState.attendanceRecords,
      clock.currentDay,
      employee.hiredGameDay
    );

    const eligibility = await CareerService.evaluatePromotionEligibility(
      employee.id,
      clock.currentDay,
      undefined,
      attendancePercent,
      hrState.officeEngagementScore
    );

    return NextResponse.json({ eligibility, currentGameDay: clock.currentDay });
  } catch (err) {
    console.error('[API /api/career/eligibility] Error:', err);
    return NextResponse.json({ error: 'Failed to evaluate promotion eligibility' }, { status: 500 });
  }
}

