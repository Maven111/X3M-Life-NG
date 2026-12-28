import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { BriefAssessmentService } from '@/services/brief-assessment.service';

export const dynamic = 'force-dynamic';

/**
 * POST /api/briefs/drop
 * Triggers either:
 * - { kind: 'weekly' }: Weekly Monday Brief Drop (11 AM - 1 PM, 7 in-game day deadline)
 * - { kind: 'midweek' }: Mid-Week Generic Brief Drop (₦20,000 reward on pass, contributes to performance review)
 */
export async function POST(request: Request) {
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

    const body = (await request.json().catch(() => ({}))) as { kind?: 'weekly' | 'midweek' };
    const kind = body.kind === 'midweek' ? 'midweek' : 'weekly';

    if (kind === 'midweek') {
      const result = await BriefAssessmentService.dropMidweekGenericBrief(employee.id);
      return NextResponse.json({ kind, ...result });
    }

    const result = await BriefAssessmentService.dropWeeklyTrackBrief(employee.id);
    return NextResponse.json({ kind, ...result });
  } catch (err) {
    console.error('[API /api/briefs/drop] Error:', err);
    return NextResponse.json({ error: 'Failed to drop brief' }, { status: 500 });
  }
}
