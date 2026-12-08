import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { EconomyService } from '@/services/economy.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/marketplace
 * Returns available lifestyle & wardrobe items with ownership and unlock state.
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
    const items = await EconomyService.listMarketplace(player.id);

    return NextResponse.json({ items });
  } catch (err) {
    console.error('[API /api/marketplace] Error:', err);
    return NextResponse.json({ error: 'Failed to load marketplace items' }, { status: 500 });
  }
}

