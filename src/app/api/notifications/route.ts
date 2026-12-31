import { NextRequest, NextResponse } from 'next/server';
import { NotificationType } from '@prisma/client';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { NotificationService, type NotificationPayload } from '@/services/notification.service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/notifications
 * Returns all notifications for the authenticated player, newest first.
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

    const player = await PlayerService.getPlayerByAuthId(user.id);
    if (!player) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    const notifications = await NotificationService.listForPlayer(player.id);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch (err) {
    console.error('[API /api/notifications] Error:', err);
    return NextResponse.json({ error: 'Failed to load notifications' }, { status: 500 });
  }
}

/**
 * POST /api/notifications
 * Persists an in-game reminder (SYSTEM) or official HR Query (HR_NOTICE) for the authenticated player.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
    const body = (await request.json().catch(() => ({}))) as {
      type?: 'SYSTEM' | 'HR_NOTICE';
      title?: string;
      message?: string;
      payload?: NotificationPayload | null;
    };

    const title = (body.title || '').trim().slice(0, 120);
    const message = (body.message || '').trim().slice(0, 500);
    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 });
    }

    const type =
      body.type === 'HR_NOTICE' ? NotificationType.HR_NOTICE : NotificationType.SYSTEM;

    const notification = await NotificationService.createForPlayer({
      playerId: player.id,
      type,
      title,
      message,
      payload: body.payload ?? null
    });

    return NextResponse.json({ success: true, notification }, { status: 201 });
  } catch (err) {
    console.error('[API /api/notifications POST] Error:', err);
    return NextResponse.json({ error: 'Failed to create notification' }, { status: 500 });
  }
}

