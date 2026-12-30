import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/briefs/evaluate
 * Deprecated unauthenticated endpoint — locked down. All live brief grading
 * must go through POST /api/briefs/assignments/[id]/submit.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Endpoint retired. Submit briefs via /api/briefs/assignments/[id]/submit.' },
    { status: 410 }
  );
}
