import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';

export const dynamic = 'force-dynamic';

const ForgotSchema = z.object({
  email: z.string().trim().min(2, 'Please enter your email address or username.').max(255)
});

/**
 * POST /api/auth/forgot-password
 * Sends a Supabase recovery email from the Next.js server (avoids browser CORS/AV proxy "Failed to fetch").
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = ForgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const rawIdentifier = parsed.data.email;
    let targetEmail: string | null = null;
    if (rawIdentifier.includes('@')) {
      targetEmail = rawIdentifier.toLowerCase();
    } else {
      targetEmail = await PlayerService.findEmailByUsername(rawIdentifier);
    }

    // Do not reveal whether a username/email exists if lookup found nothing
    if (!targetEmail) {
      return NextResponse.json({ success: true });
    }

    const origin =
      request.headers.get('origin') ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:3000';

    const supabase = createServerSupabaseClient();
    const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
      redirectTo: `${origin.replace(/\/+$/, '')}/auth/callback?next=/reset-password`
    });

    if (error) {
      console.error('[API /api/auth/forgot-password] Supabase error:', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[API /api/auth/forgot-password] Error:', err);
    return NextResponse.json(
      { error: 'Unable to reach authentication server right now. Check your internet connection and try again.' },
      { status: 500 }
    );
  }
}

