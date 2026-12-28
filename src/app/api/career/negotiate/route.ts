import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AIFeatureType, SalaryNegotiationContext, SalaryNegotiationStatus } from '@prisma/client';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import { PlayerService } from '@/services/player.service';
import { GameClockService } from '@/services/clock.service';
import { CareerService } from '@/services/career.service';
import { computeAttendancePercent, getEmployeeHrState } from '@/services/hr-state.service';
import { recordAIInteraction } from '@/services/ai-audit.service';

export const dynamic = 'force-dynamic';

const SALARY_NEGOTIATION_MODEL = 'hr-policy-engine';
const SALARY_NEGOTIATION_PROMPT_VERSION = 'v1.0';

const NegotiateSchema = z.discriminatedUnion('round', [
  z.object({
    round: z.literal('initial'),
    requestedSalary: z.number().int().positive()
  }),
  z.object({
    round: z.literal('counter'),
    negotiationId: z.string().uuid(),
    counterSalary: z.number().int().positive()
  }),
  z.object({
    round: z.literal('reject'),
    negotiationId: z.string().uuid().optional()
  })
]);

const SLASH_OPTIONS = [0.2, 0.25, 0.3] as const;

/**
 * POST /api/career/negotiate
 * Server-authoritative 2-round HR salary negotiation:
 * - Round 1 ('initial'): HR randomly slashes player's ask by 20%, 25%, or 30%.
 * - Round 2 ('counter'): Player submits 1 counter-offer (>= first offer); HR returns final offer.
 * - 'reject': Marks negotiation REJECTED; player remains at current level with no promotion.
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
    const parsed = NegotiateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid negotiation payload' },
        { status: 400 }
      );
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const employee = player.employees?.[0];
    if (!employee) {
      return NextResponse.json(
        { error: 'Employee record not found. Complete onboarding first.' },
        { status: 400 }
      );
    }

    const startedAt = Date.now();
    const [{ clock }, hrState] = await Promise.all([
      GameClockService.syncPlayerClock(player.id),
      getEmployeeHrState(employee.id)
    ]);
    const attendancePercent = computeAttendancePercent(
      hrState.attendanceRecords,
      clock.currentDay,
      employee.hiredGameDay
    );
    const eligibility = await CareerService.evaluatePromotionEligibility(
      employee.id,
      clock.currentDay,
      undefined,
      attendancePercent,
      hrState.officeEngagementScore
    );

    if (!eligibility.isEligible || !eligibility.nextLevel) {
      return NextResponse.json(
        { error: `Not eligible for promotion: ${eligibility.summary}` },
        { status: 400 }
      );
    }

    const nextRole = await prisma.jobRole.findUnique({
      where: {
        careerTrackId_level: {
          careerTrackId: employee.careerTrackId,
          level: eligibility.nextLevel
        }
      },
      include: { salaryBand: true }
    });

    if (!nextRole) {
      return NextResponse.json({ error: 'Next role in track not found.' }, { status: 404 });
    }

    const data = parsed.data;

    if (data.round === 'initial') {
      const slash = SLASH_OPTIONS[Math.floor(Math.random() * SLASH_OPTIONS.length)];
      const slashPercent = Math.round(slash * 100);
      const slashedAmount = Math.round(data.requestedSalary * (1 - slash));
      const hrOffer = Math.max(employee.currentSalary, slashedAmount);

      const negotiation = await prisma.salaryNegotiation.create({
        data: {
          employeeId: employee.id,
          targetJobRoleId: nextRole.id,
          context: SalaryNegotiationContext.PROMOTION,
          bandMinSnapshot: nextRole.salaryBand.minSalary,
          bandMaxSnapshot: nextRole.salaryBand.maxSalary,
          initialOffer: hrOffer,
          playerRequestedSalary: data.requestedSalary,
          status: SalaryNegotiationStatus.IN_PROGRESS,
          transcript: [
            { speaker: 'player', amount: data.requestedSalary, note: 'Initial salary request' },
            {
              speaker: 'hr',
              amount: hrOffer,
              slashPercent,
              note: `HR reviewed your ₦${data.requestedSalary.toLocaleString()} request and countered with ₦${hrOffer.toLocaleString()} (${slashPercent}% reduction).`
            }
          ]
        }
      });

      await recordAIInteraction({
        playerId: player.id,
        feature: AIFeatureType.SALARY_NEGOTIATION,
        modelName: SALARY_NEGOTIATION_MODEL,
        promptVersion: SALARY_NEGOTIATION_PROMPT_VERSION,
        latencyMs: Date.now() - startedAt,
        validationPassed: true,
        fallbackUsed: false
      });

      return NextResponse.json({
        negotiationId: negotiation.id,
        slashPercent,
        hrOffer,
        message: `HR reviewed your request and is offering ₦${hrOffer.toLocaleString()}/mo (${slashPercent}% below your ask). You can accept this offer or make 1 counter-offer.`
      });
    }

    if (data.round === 'counter') {
      const existing = await prisma.salaryNegotiation.findFirst({
        where: {
          id: data.negotiationId,
          employeeId: employee.id,
          status: SalaryNegotiationStatus.IN_PROGRESS
        }
      });

      if (!existing) {
        return NextResponse.json(
          { error: 'Active negotiation session not found.' },
          { status: 404 }
        );
      }

      if (data.counterSalary < existing.initialOffer) {
        return NextResponse.json(
          {
            error: `Your counter-offer cannot be lower than HR's first offer of ₦${existing.initialOffer.toLocaleString()}.`
          },
          { status: 400 }
        );
      }

      // HR responds to the single allowed counter-offer with a final middle-ground figure
      const concessionFactor = 0.45 + Math.random() * 0.25; // meets 45%-70% toward counter
      const finalOffer = Math.max(
        existing.initialOffer,
        Math.round(
          existing.initialOffer + (data.counterSalary - existing.initialOffer) * concessionFactor
        )
      );

      const prevTranscript = Array.isArray(existing.transcript) ? existing.transcript : [];
      await prisma.salaryNegotiation.update({
        where: { id: existing.id },
        data: {
          playerRequestedSalary: data.counterSalary,
          transcript: [
            ...prevTranscript,
            { speaker: 'player', amount: data.counterSalary, note: 'Single counter-offer' },
            {
              speaker: 'hr',
              amount: finalOffer,
              note: `HR final offer: ₦${finalOffer.toLocaleString()}/mo.`
            }
          ]
        }
      });

      await recordAIInteraction({
        playerId: player.id,
        feature: AIFeatureType.SALARY_NEGOTIATION,
        modelName: SALARY_NEGOTIATION_MODEL,
        promptVersion: SALARY_NEGOTIATION_PROMPT_VERSION,
        latencyMs: Date.now() - startedAt,
        validationPassed: true,
        fallbackUsed: false
      });

      return NextResponse.json({
        negotiationId: existing.id,
        finalOffer,
        message: `HR has returned with a final offer of ₦${finalOffer.toLocaleString()}/mo. Accept to confirm your promotion, or reject to remain at your current level.`
      });
    }

    // round === 'reject'
    if (data.negotiationId) {
      await prisma.salaryNegotiation.updateMany({
        where: {
          id: data.negotiationId,
          employeeId: employee.id,
          status: SalaryNegotiationStatus.IN_PROGRESS
        },
        data: {
          status: SalaryNegotiationStatus.REJECTED,
          resolvedAt: new Date()
        }
      });
    }

    await recordAIInteraction({
      playerId: player.id,
      feature: AIFeatureType.SALARY_NEGOTIATION,
      modelName: SALARY_NEGOTIATION_MODEL,
      promptVersion: SALARY_NEGOTIATION_PROMPT_VERSION,
      latencyMs: Date.now() - startedAt,
      validationPassed: true,
      fallbackUsed: false
    });

    return NextResponse.json({
      rejected: true,
      targetRoleTitle: nextRole.title,
      targetGradeLevel: nextRole.gradeLevel
    });
  } catch (err) {
    console.error('[API /api/career/negotiate] Error:', err);
    return NextResponse.json({ error: 'Failed to process salary negotiation' }, { status: 500 });
  }
}
