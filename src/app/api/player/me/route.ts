import { NextResponse } from 'next/server';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { PlayerService, extractAuthIdentity } from '@/services/player.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/player/me
 * Server-authoritative identity endpoint.
 * Uses cached `getVerifiedServerUser()` + fast DB timeout fallback so routing through
 * `/onboarding` and `/office` stays responsive even under high DB latency.
 */
export async function GET() {
  try {
    const user = await getVerifiedServerUser();

    if (!user) {
      return NextResponse.json(
        { authenticated: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const authIdentity = extractAuthIdentity(user);
    let player = null;
    try {
      player = await Promise.race([
        PlayerService.ensureAndGetPlayer(authIdentity),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 3200))
      ]);
    } catch (dbErr) {
      console.warn('[API /api/player/me] DB lookup degraded:', dbErr);
    }

    const activeEmployee = player?.employees?.[0] ?? null;
    const needsOnboarding = player ? !player.profile || !activeEmployee : true;
    const fallbackUsername =
      player?.username ||
      authIdentity.username ||
      (user.email ? user.email.split('@')[0] : null);

    return NextResponse.json({
      authenticated: true,
      needsOnboarding,
      user: {
        id: user.id,
        email: user.email
      },
      player: player
        ? {
            id: player.id,
            fullName: player.fullName,
            username: fallbackUsername,
            status: player.status,
            profile: player.profile,
            employee: activeEmployee
          }
        : {
            id: user.id,
            fullName: authIdentity.fullName,
            username: fallbackUsername,
            status: 'ACTIVE',
            profile: null,
            employee: null
          }
    });
  } catch (err) {
    console.error('[API /api/player/me] Error:', err);
    return NextResponse.json(
      { error: 'Failed to load player record' },
      { status: 500 }
    );
  }
}

