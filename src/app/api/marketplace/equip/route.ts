import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { EconomyService } from '@/services/economy.service';

export const dynamic = 'force-dynamic';

const EquipSchema = z.object({
  slug: z.string().min(2).max(80)
});

/**
 * POST /api/marketplace/equip
 * Toggles equip state for an owned lifestyle/fashion/vehicle item (one equipped per slot).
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
    const parsed = EquipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid item slug' },
        { status: 400 }
      );
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const result = await EconomyService.toggleEquipInventoryItem(player.id, parsed.data.slug);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to update equipped item';
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('do not own') ? 400 : 500 }
    );
  }
}
