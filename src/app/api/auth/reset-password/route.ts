import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient, invalidateServerUserCache } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const ResetPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters.').max(255)
});

/**
 * POST /api/auth/reset-password
 * Updates the authenticated recovery user's password cleanly on the server.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = ResetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid password.' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();
    const {
      data: { session }
    } = await supabase.auth.getSession();

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateServerUserCache(session?.access_token);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[API /api/auth/reset-password] Error:', err);
    return NextResponse.json(
      { error: 'Unable to update password right now. Please try again.' },
      { status: 500 }
    );
  }
}

