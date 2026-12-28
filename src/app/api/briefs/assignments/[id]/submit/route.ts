import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { BriefAssessmentService } from '@/services/brief-assessment.service';

export const dynamic = 'force-dynamic';

const SubmitAttemptSchema = z.object({
  objectiveAnswers: z.record(z.string(), z.string()).optional(),
  writtenResponse: z.string().optional()
});

/**
 * POST /api/briefs/assignments/[id]/submit
 * Grades an attempt on a player's BriefAssignment, enforcing the 2-attempt rule
 * (2nd attempt only when attempt 1 missed minimum score) and latest-score aggregation.
 */
export async function POST(
  request: NextRequest,
  context: { params: { id: string } }
) {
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

    const body = await request.json();
    const parsed = SubmitAttemptSchema.parse(body);

    const result = await BriefAssessmentService.submitAttempt({
      employeeId: employee.id,
      playerId: player.id,
      assignmentId: context.params.id,
      objectiveAnswers: parsed.objectiveAnswers,
      writtenResponse: parsed.writtenResponse
    });

    const overview = await BriefAssessmentService.getEmployeeAssessmentOverview(employee.id);

    return NextResponse.json({
      success: true,
      result,
      overview
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid submission payload', details: err.issues },
        { status: 400 }
      );
    }
    const msg = err instanceof Error ? err.message : 'Failed to submit brief attempt';
    const isClientError =
      msg.includes('not found') ||
      msg.includes('Maximum attempts') ||
      msg.includes('already achieved') ||
      msg.includes('at least 10 characters');
    if (!isClientError) {
      console.error('[API /api/briefs/assignments/[id]/submit] Error:', err);
    }
    return NextResponse.json({ error: msg }, { status: isClientError ? 400 : 500 });
  }
}
