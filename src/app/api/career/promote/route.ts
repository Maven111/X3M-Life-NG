import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';
import { CareerService } from '@/services/career.service';

export const dynamic = 'force-dynamic';

const PromoteSchema = z.object({
  requestedSalary: z.number().int().positive().optional(),
  fromNegotiation: z.boolean().optional()
});

/**
 * POST /api/career/promote
 * Executes an eligible promotion and records a band-clamped SalaryNegotiation + CareerHistory.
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

    const body = await req.json().catch(() => ({}));
    const parsed = PromoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid salary negotiation payload' },
        { status: 400 }
      );
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const employee = player.employees?.[0];
    if (!employee) {
      return NextResponse.json({ error: 'Employee record not found. Complete onboarding first.' }, { status: 400 });
    }

    const { clock } = await GameClockService.syncPlayerClock(player.id);
    const result = await CareerService.executePromotion(
      employee.id,
      clock.currentDay,
      parsed.data.requestedSalary,
      Boolean(parsed.data.fromNegotiation)
    );

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Promotion failed';
    const isClientError = msg.includes('not eligible') || msg.includes('not found');
    return NextResponse.json({ error: msg }, { status: isClientError ? 400 : 500 });
  }
}

