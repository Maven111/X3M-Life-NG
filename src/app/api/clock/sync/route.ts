import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';

export const dynamic = 'force-dynamic';

async function handleSync() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
  const result = await GameClockService.syncPlayerClock(player.id);

  return NextResponse.json(result);
}

/**
 * GET /api/clock/sync
 * Returns the player's server-authoritative game clock state and runs idempotent payday catch-up.
 */
export async function GET() {
  try {
    return await handleSync();
  } catch (err) {
    console.error('[API /api/clock/sync GET] Error:', err);
    return NextResponse.json({ error: 'Failed to sync game clock' }, { status: 500 });
  }
}

/**
 * POST /api/clock/sync
 * Syncs the player's server-authoritative game clock and processes any due monthly salary payouts.
 */
export async function POST() {
  try {
    return await handleSync();
  } catch (err) {
    console.error('[API /api/clock/sync POST] Error:', err);
    return NextResponse.json({ error: 'Failed to sync game clock' }, { status: 500 });
  }
}

