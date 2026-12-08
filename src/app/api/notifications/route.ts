import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { NotificationService } from '@/services/notification.service';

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

