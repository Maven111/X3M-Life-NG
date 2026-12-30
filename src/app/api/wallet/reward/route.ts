import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { OfficeEventError, OfficeEventService } from '@/services/office-event.service';

export const dynamic = 'force-dynamic';

const ClaimEventSchema = z.object({
  eventType: z.string().trim().min(1).max(48)
});

/**
 * POST /api/wallet/reward
 * Claims a server-catalogued office event. Amounts, timing, engagement impact,
 * claim windows, and idempotency keys are all derived server-side.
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
    const parsed = ClaimEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const result = await OfficeEventService.claim(player.id, parsed.data.eventType);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof OfficeEventError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[API /api/wallet/reward] Error:', err);
    return NextResponse.json({ error: 'Failed to process event transaction' }, { status: 500 });
  }
}
