import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { BriefAssessmentService } from '@/services/brief-assessment.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/briefs/assignments
 * Ensures the authenticated player's current career-level AssessmentSet items
 * are assigned and returns their overview, sanitized questions, attempts, and aggregate score.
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

    const player = await PlayerService.getPlayerByAuthId(user.id);
    if (!player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 });
    }

    const employee = player.employees.find((e) => e.isCurrent) ?? player.employees[0];
    if (!employee) {
      return NextResponse.json({ error: 'Active employee record not found' }, { status: 404 });
    }

    await BriefAssessmentService.ensureLevelAssignments(employee.id);
    const overview = await BriefAssessmentService.getEmployeeAssessmentOverview(employee.id);

    return NextResponse.json({
      success: true,
      overview
    });
  } catch (err) {
    console.error('[API /api/briefs/assignments] Error:', err);
    return NextResponse.json(
      { error: 'Failed to load brief assignments' },
      { status: 500 }
    );
  }
}
