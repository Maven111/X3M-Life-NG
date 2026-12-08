import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService, extractAuthIdentity } from '@/services/player.service';
import {
  DEFAULT_CHARACTER_APPEARANCE,
  GENDER_VALUES,
  HAIRSTYLE_VALUES,
  OUTFIT_COLOR_VALUES,
  SKIN_TONE_VALUES,
  TOP_VALUES
} from '@/config/character-options';

export const dynamic = 'force-dynamic';

const OnboardingPayloadSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80),
  genderPresentation: z.enum(GENDER_VALUES).default(DEFAULT_CHARACTER_APPEARANCE.genderPresentation),
  skinTone: z.enum(SKIN_TONE_VALUES).default(DEFAULT_CHARACTER_APPEARANCE.skinTone),
  hairstyle: z.enum(HAIRSTYLE_VALUES).default(DEFAULT_CHARACTER_APPEARANCE.hairstyle),
  outfitKey: z.enum(TOP_VALUES).default(DEFAULT_CHARACTER_APPEARANCE.topKey),
  outfitColor: z.enum(OUTFIT_COLOR_VALUES).default(DEFAULT_CHARACTER_APPEARANCE.outfitColor),
  accessories: z.array(z.string().trim().min(1).max(64)).max(24).default([]),
  careerTrackCode: z.string().trim().min(2).max(32)
});

/**
 * POST /api/player/onboarding
 * Completes player character creation and entry-level X3M recruitment atomically.
 * Identity is strictly derived from the verified Supabase session cookie.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();
    const {
      data: { user },
      error
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const validated = OnboardingPayloadSchema.parse(body);

    const result = await PlayerService.completeOnboarding(
      extractAuthIdentity(user),
      validated
    );

    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid onboarding details', details: err.issues },
        { status: 400 }
      );
    }

    const rawMessage = err instanceof Error ? err.message : '';
    console.error('[API /api/player/onboarding] Error:', err);

    if (rawMessage.includes('already been completed')) {
      return NextResponse.json({ error: rawMessage }, { status: 409 });
    }
    if (rawMessage.startsWith('Invalid or inactive career track:')) {
      return NextResponse.json({ error: rawMessage }, { status: 400 });
    }

    return NextResponse.json(
      { error: 'Unable to complete onboarding right now. Please try again in a moment.' },
      { status: 500 }
    );
  }
}

