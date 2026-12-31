import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { EconomyService } from '@/services/economy.service';

export const dynamic = 'force-dynamic';

const PurchaseSchema = z
  .object({
    itemId: z.string().uuid('Invalid marketplace item ID').optional(),
    slug: z.string().min(2).max(80).optional(),
    idempotencyKey: z.string().trim().min(8).max(64)
  })
  .refine((v) => Boolean(v.itemId || v.slug), {
    message: 'Either itemId or slug is required.'
  });

/**
 * POST /api/marketplace/purchase
 * Purchases a marketplace item atomically for the authenticated player.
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
    const parsed = PurchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request payload' },
        { status: 400 }
      );
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const result = await EconomyService.purchaseMarketplaceItem(player.id, parsed.data);

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Purchase failed';
    const isClientError =
      msg.includes('Insufficient funds') ||
      msg.includes('already own') ||
      msg.includes('Requires') ||
      msg.includes('not found') ||
      msg.includes('already being processed') ||
      msg.includes('Invalid purchase');

    return NextResponse.json(
      { error: msg },
      { status: isClientError ? 400 : 500 }
    );
  }
}

