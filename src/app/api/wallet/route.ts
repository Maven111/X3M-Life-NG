import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { EconomyService } from '@/services/economy.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/wallet
 * Returns the authenticated player's NGN wallet balance, derived Net Worth,
 * recent append-only transactions, and owned inventory items.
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
    const summary = await EconomyService.getWalletSummary(player.id);

    return NextResponse.json(summary);
  } catch (err) {
    console.error('[API /api/wallet] Error:', err);
    return NextResponse.json({ error: 'Failed to load wallet summary' }, { status: 500 });
  }
}

