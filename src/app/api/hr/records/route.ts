import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HRActionType, HRRecordStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';

export const dynamic = 'force-dynamic';

const RespondSchema = z.object({
  action: z.literal('respond'),
  recordId: z.string().uuid('Invalid HR record ID'),
  response: z.string().trim().min(5, 'Please enter a brief explanation (at least 5 characters).').max(600)
});

/**
 * GET /api/hr/records
 * Returns the authenticated employee's HR Queries, Warnings & Commendations.
 */
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const employee = player.employees?.[0];
    if (!employee) {
      return NextResponse.json({ records: [], warningCount: 0 });
    }

    const records = await prisma.hRRecord.findMany({
      where: { employeeId: employee.id },
      orderBy: { issuedAt: 'desc' },
      take: 40
    });

    return NextResponse.json({
      records: records.map((r) => ({
        id: r.id,
        actionType: r.actionType,
        severity: r.severity,
        reason: r.reason,
        status: r.status,
        issuedAt: r.issuedAt.toISOString(),
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null
      })),
      warningCount: employee.warningCount,
      commendationCount: records.filter((r) => r.actionType === HRActionType.COMMENDATION).length
    });
  } catch (err) {
    console.error('[API /api/hr/records GET] Error:', err);
    return NextResponse.json({ error: 'Failed to load HR records' }, { status: 500 });
  }
}

/**
 * POST /api/hr/records
 * Allows the employee to submit a formal response / acknowledgement to an open HR Query or Warning.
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
    const parsed = RespondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid response payload' },
        { status: 400 }
      );
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const employee = player.employees?.[0];
    if (!employee) {
      return NextResponse.json({ error: 'Employee record not found' }, { status: 400 });
    }

    const existing = await prisma.hRRecord.findFirst({
      where: { id: parsed.data.recordId, employeeId: employee.id }
    });
    if (!existing) {
      return NextResponse.json({ error: 'HR record not found' }, { status: 404 });
    }

    const updated = await prisma.hRRecord.update({
      where: { id: existing.id },
      data: {
        status: HRRecordStatus.ACKNOWLEDGED,
        resolvedAt: new Date(),
        reason: `${existing.reason}\n\nEmployee Response: "${parsed.data.response}"`
      }
    });

    return NextResponse.json({
      record: {
        id: updated.id,
        actionType: updated.actionType,
        severity: updated.severity,
        reason: updated.reason,
        status: updated.status,
        issuedAt: updated.issuedAt.toISOString(),
        resolvedAt: updated.resolvedAt ? updated.resolvedAt.toISOString() : null
      }
    });
  } catch (err) {
    console.error('[API /api/hr/records POST] Error:', err);
    return NextResponse.json({ error: 'Failed to respond to HR record' }, { status: 500 });
  }
}
