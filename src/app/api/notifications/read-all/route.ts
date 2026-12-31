import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { NotificationService } from '@/services/notification.service';

export const dynamic = 'force-dynamic';

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications belonging to the authenticated player as read.
 */
export async function PATCH() {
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
      return NextResponse.json({ error: 'Player not found' }, { status: 404 });
    }

    const result = await NotificationService.markAllAsRead(player.id);

    return NextResponse.json({
      success: true,
      updatedCount: result.updatedCount,
      readAt: result.readAt.toISOString()
    });
  } catch (err) {
    console.error('[API /api/notifications/read-all] Error:', err);
    return NextResponse.json({ error: 'Failed to mark notifications as read' }, { status: 500 });
  }
}
