import React from 'react';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import {
  AgencyLandingLauncher,
  type LandingSessionInfo
} from '@/components/landing/AgencyLandingLauncher';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let session: LandingSessionInfo = {
    isAuthenticated: false,
    needsOnboarding: true
  };

  try {
    const user = await Promise.race([
      getVerifiedServerUser(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800))
    ]);

    if (user) {
      const player = await Promise.race([
        PlayerService.getPlayerByAuthId(user.id).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800))
      ]);
      const activeEmployee = player?.employees?.[0] ?? null;

      session = {
        isAuthenticated: true,
        email: user.email,
        displayName:
          player?.profile?.displayName ??
          (user.user_metadata?.first_name as string | undefined) ??
          (user.user_metadata?.username as string | undefined) ??
          null,
        needsOnboarding: player ? !player.profile || !activeEmployee : false,
        roleTitle: activeEmployee?.jobRole?.title ?? null,
        unitCode: activeEmployee?.organisationUnit?.code ?? null
      };
    }
  } catch {
    // Public visitor landing page remains resilient even if auth/session check fails
  }

  return <AgencyLandingLauncher session={session} />;
}
