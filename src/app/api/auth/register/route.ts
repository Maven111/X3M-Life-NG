import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService, extractAuthIdentity } from '@/services/player.service';

export const dynamic = 'force-dynamic';

const RegisterPayloadSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(80),
  username: z.string().trim().min(3, 'Username must be at least 3 characters.').max(32),
  email: z.string().trim().email('Please enter a valid email address.').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(255)
});

/**
 * POST /api/auth/register
 * Soft-gated player registration:
 * 1. Validates full name, unique username, email, and password.
 * 2. Creates the Supabase Auth user with `email_confirm: true` via the server-only Admin API
 *    so players enter onboarding immediately without an inbox verification blocker.
 * 3. Immediately signs the player into an active HTTP-only cookie session and initializes their Player row.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fullName, username, email, password } = RegisterPayloadSchema.parse(body);

    const normalizedEmail = email.toLowerCase();
    const usernameCheck = await PlayerService.isUsernameAvailable(username);
    if (!usernameCheck.available || !usernameCheck.normalized) {
      return NextResponse.json(
        { error: usernameCheck.reason || 'That username is already taken. Please choose another.' },
        { status: 409 }
      );
    }

    const normalizedUsername = usernameCheck.normalized;
    const firstName = fullName.split(/\s+/)[0] || normalizedUsername;

    // 1. Create soft-gated user (immediately active for onboarding & office entry)
    const adminSupabase = createAdminSupabaseClient();
    const { data: created, error: createErr } = await adminSupabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        first_name: firstName,
        username: normalizedUsername
      }
    });

    if (createErr || !created.user) {
      const msg = (createErr?.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        return NextResponse.json(
          {
            error:
              'An account with this email already exists. Please use Clock In with your password, or click Forgot password? to reset it.'
          },
          { status: 409 }
        );
      }
      console.error('[API /api/auth/register] createUser error:', createErr);
      return NextResponse.json(
        { error: createErr?.message || 'Unable to create your account right now.' },
        { status: 400 }
      );
    }

    // 2. Establish authenticated HTTP-only cookie session immediately
    const serverSupabase = createServerSupabaseClient();
    const { data: sessionData, error: signInErr } = await serverSupabase.auth.signInWithPassword({
      email: normalizedEmail,
      password
    });

    if (signInErr || !sessionData.user) {
      console.error('[API /api/auth/register] immediate signIn error:', signInErr);
      return NextResponse.json(
        { error: 'Account created, but automatic clock-in failed. Please clock in with your new credentials.' },
        { status: 500 }
      );
    }

    // 3. Provision Player record in PostgreSQL right away
    await PlayerService.ensureAndGetPlayer(extractAuthIdentity(sessionData.user));

    return NextResponse.json(
      {
        success: true,
        redirectTo: '/onboarding'
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message || 'Please check your registration details.' },
        { status: 400 }
      );
    }
    console.error('[API /api/auth/register] Error:', err);
    return NextResponse.json(
      { error: 'Unable to complete registration right now. Please try again.' },
      { status: 500 }
    );
  }
}
