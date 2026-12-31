import { prisma } from '@/lib/prisma';
import { NotificationType, Prisma } from '@prisma/client';

export interface OfferLetterPayload {
  kind?: 'OFFER';
  playerName: string;
  jobTitle: string;
  businessUnit: string;
  careerLevel: string;
  salary: number;
  startDate: string;
}

export interface QueryLetterPayload {
  kind: 'QUERY';
  hrRecordId?: string;
  playerName: string;
  jobTitle: string;
  businessUnit: string;
  category: 'BU_ALIGNMENT' | 'TGIT' | 'ATTENDANCE' | 'BRIEF_DEADLINE';
  missedCount: number;
  penaltyTotal: number;
  issuedDate: string;
}

export type NotificationPayload = OfferLetterPayload | QueryLetterPayload;

export interface NotificationItemDTO {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  payload: NotificationPayload | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export function formatOfferStartDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Africa/Lagos'
  });
}

export function buildOfferLetterNotificationData(input: {
  playerName: string;
  jobTitle: string;
  businessUnit: string;
  careerLevel: string;
  salary: number;
  hiredAt: Date;
}) {
  const startDate = formatOfferStartDate(input.hiredAt);
  const payload: OfferLetterPayload = {
    playerName: input.playerName,
    jobTitle: input.jobTitle,
    businessUnit: input.businessUnit,
    careerLevel: input.careerLevel,
    salary: input.salary,
    startDate
  };

  return {
    type: NotificationType.OFFER_LETTER,
    title: 'Offer of Appointment',
    message: `Official appointment letter from Human Resources for ${input.jobTitle} (${input.careerLevel}) in ${input.businessUnit}.`,
    payload: payload as unknown as Prisma.InputJsonValue
  };
}

export class NotificationService {
  /**
   * List all notifications for a player, newest first.
   */
  public static async listForPlayer(playerId: string): Promise<NotificationItemDTO[]> {
    const rows = await prisma.notification.findMany({
      where: { playerId },
      orderBy: { createdAt: 'desc' }
    });

    return rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      payload: (n.payload as NotificationPayload | null) ?? null,
      isRead: n.isRead,
      readAt: n.readAt ? n.readAt.toISOString() : null,
      createdAt: n.createdAt.toISOString()
    }));
  }

  /**
   * Ensure an onboarded player has an Offer of Appointment record in their Notification Centre.
   * Safe for existing players who completed onboarding prior to Notifications being added.
   */
  public static async ensureOfferLetterForPlayer(input: {
    playerId: string;
    playerName: string;
    jobTitle: string;
    businessUnit: string;
    careerLevel: string;
    salary: number;
    hiredAt: Date;
  }): Promise<void> {
    const existing = await prisma.notification.findFirst({
      where: {
        playerId: input.playerId,
        type: NotificationType.OFFER_LETTER
      },
      select: { id: true }
    });

    if (existing) return;

    const data = buildOfferLetterNotificationData(input);
    await prisma.notification.create({
      data: {
        playerId: input.playerId,
        type: data.type,
        title: data.title,
        message: data.message,
        payload: data.payload,
        isRead: false
      }
    });
  }

  /**
   * Persist a new in-game notification (reminder or official HR query) for a player.
   */
  public static async createForPlayer(input: {
    playerId: string;
    type: NotificationType;
    title: string;
    message: string;
    payload?: NotificationPayload | null;
  }): Promise<NotificationItemDTO> {
    const created = await prisma.notification.create({
      data: {
        playerId: input.playerId,
        type: input.type,
        title: input.title,
        message: input.message,
        payload: input.payload
          ? (input.payload as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        isRead: false
      }
    });

    return {
      id: created.id,
      type: created.type,
      title: created.title,
      message: created.message,
      payload: (created.payload as NotificationPayload | null) ?? null,
      isRead: created.isRead,
      readAt: created.readAt ? created.readAt.toISOString() : null,
      createdAt: created.createdAt.toISOString()
    };
  }

  /**
   * Mark a single notification as read (ownership enforced via playerId).
   */
  public static async markAsRead(playerId: string, notificationId: string) {
    const existing = await prisma.notification.findFirst({
      where: { id: notificationId, playerId }
    });

    if (!existing) {
      return null;
    }

    if (existing.isRead) {
      return existing;
    }

    return await prisma.notification.update({
      where: { id: existing.id },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });
  }

  /**
   * Mark all unread notifications belonging to a player as read in one batch.
   */
  public static async markAllAsRead(playerId: string) {
    const readAt = new Date();
    const result = await prisma.notification.updateMany({
      where: {
        playerId,
        isRead: false
      },
      data: {
        isRead: true,
        readAt
      }
    });
    return {
      updatedCount: result.count,
      readAt
    };
  }
}

