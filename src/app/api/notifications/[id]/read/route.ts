import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { NotificationService } from '@/services/notification.service';

export const dynamic = 'force-dynamic';

/**
 * PATCH /api/notifications/[id]/read
 * Marks a notification belonging to the authenticated player as read.
 */
export async function PATCH(
  _req: Request,
  context: { params: { id: string } }
) {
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

    const updated = await NotificationService.markAsRead(player.id, context.params.id);
    if (!updated) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      id: updated.id,
      isRead: updated.isRead,
      readAt: updated.readAt?.toISOString() ?? null
    });
  } catch (err) {
    console.error('[API /api/notifications/[id]/read] Error:', err);
    return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 });
  }
}

