import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';
import { CareerService } from '@/services/career.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/career/eligibility
 * Evaluates the authenticated player's promotion eligibility using the server-authoritative game clock.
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

    const { clock } = await GameClockService.syncPlayerClock(player.id);
    const eligibility = await CareerService.evaluatePromotionEligibility(employee.id, clock.currentDay);

    return NextResponse.json({ eligibility, currentGameDay: clock.currentDay });
  } catch (err) {
    console.error('[API /api/career/eligibility] Error:', err);
    return NextResponse.json({ error: 'Failed to evaluate promotion eligibility' }, { status: 500 });
  }
}

