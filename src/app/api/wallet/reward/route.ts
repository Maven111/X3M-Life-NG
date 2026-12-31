import { NextResponse } from 'next/server';
import { TransactionDirection, TransactionType } from '@prisma/client';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { EconomyService } from '@/services/economy.service';

export const dynamic = 'force-dynamic';

interface OfficeEventLedgerSpec {
  amount: number;
  direction: TransactionDirection;
  type: TransactionType;
  description: string;
}

const EVENT_LEDGER_SPECS: Record<string, OfficeEventLedgerSpec> = {
  bu_brainstorm: {
    amount: 5000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'BU Brainstorm Session Contribution Bonus'
  },
  bu_alignment_attend: {
    amount: 5000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'BU Morning Alignment Attendance Bonus'
  },
  bu_alignment_miss: {
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed BU Morning Alignment Deduction'
  },
  tgit_attend: {
    amount: 5000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'TGIT (Thank God It\'s Thursday) Participation Bonus'
  },
  tgit_miss: {
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed TGIT Agency Session Deduction'
  },
  weekend_work_agree: {
    amount: 20000,
    direction: TransactionDirection.CREDIT,
    type: TransactionType.EVENT_REWARD,
    description: 'Weekend Client Request Delivery Bonus'
  },
  weekend_work_refuse: {
    amount: 10000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Declined Weekend Client Request Deduction'
  },
  missed_checkin: {
    amount: 50000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed Daily Check-In Deduction'
  },
  weekend_work_miss: {
    amount: 20000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed Urgent Weekend Work Call Deduction'
  },
  bu_brainstorm_miss: {
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed or Ignored BU Brainstorm Session Deduction'
  },
  work_review_miss: {
    amount: 5000,
    direction: TransactionDirection.DEBIT,
    type: TransactionType.ADJUSTMENT,
    description: 'Missed or Ignored Lead Work Review Deduction'
  }
};

/**
 * POST /api/wallet/reward
 * Server-authoritative office event reward & penalty ledger endpoint.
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

    const body = (await req.json().catch(() => ({}))) as {
      eventType?: string;
      idempotencyKey?: string;
    };
    const eventKey = body.eventType || '';
    const spec = EVENT_LEDGER_SPECS[eventKey];
    if (!spec) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const wallet = await EconomyService.ensureWallet(player.id);

    const effectiveAmount =
      spec.direction === TransactionDirection.DEBIT
        ? Math.min(wallet.balance, spec.amount)
        : spec.amount;

    if (effectiveAmount <= 0) {
      return NextResponse.json({
        success: true,
        amount: 0,
        direction: spec.direction,
        balance: wallet.balance
      });
    }

    const idemKey =
      body.idempotencyKey && body.idempotencyKey.length <= 120
        ? `evt_${player.id}_${body.idempotencyKey}`
        : `evt_${player.id}_${eventKey}_${Date.now()}`;

    const result = await EconomyService.executeTransaction({
      walletId: wallet.id,
      amount: effectiveAmount,
      type: spec.type,
      direction: spec.direction,
      description: spec.description,
      idempotencyKey: idemKey,
      referenceType: 'OFFICE_EVENT',
      referenceId: eventKey
    });

    return NextResponse.json({
      success: true,
      amount: effectiveAmount,
      direction: spec.direction,
      balance: result.newBalance
    });
  } catch (err) {
    console.error('[API /api/wallet/reward] Error:', err);
    return NextResponse.json({ error: 'Failed to process event transaction' }, { status: 500 });
  }
}
