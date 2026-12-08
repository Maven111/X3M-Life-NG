import React from 'react';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { PlayerService, extractAuthIdentity } from '@/services/player.service';
import {
  buildOfferLetterNotificationData,
  NotificationService,
  type NotificationItemDTO,
  type OfferLetterPayload
} from '@/services/notification.service';
import { EconomyService } from '@/services/economy.service';
import { X3MOfficeScene, type OfficeCareerHistoryItem } from '@/components/office/X3MOfficeScene';

export const dynamic = 'force-dynamic';

/**
 * /office — X3M Ideas 3D Creative Agency Environment & Integrated Agency HUD
 * Loads the signed-in player's appearance, employment dashboard record, wallet,
 * and notifications (including the Offer of Appointment popup on first entry).
 */
export default async function OfficePage({
  searchParams
}: {
  searchParams?: { arrive?: string };
}) {
  const initialArrive = searchParams?.arrive === '1';

  let playerName: string | undefined;
  let jobTitle: string | undefined;
  let trackName: string | undefined;
  let gradeLevel: string | undefined;
  let unitCode: string | undefined;
  let unitName: string | undefined;
  let salary: number | undefined;
  let employmentStatus: string | undefined;
  let performanceScore: number | undefined;
  let hiredGameDay = 1;
  let walletBalance: number | undefined;
  let careerHistories: OfficeCareerHistoryItem[] = [];
  let initialNotifications: NotificationItemDTO[] = [];
  let appearance: { skinTone?: string; outfitColor?: string; hairstyle?: string } | undefined;

  let hiredAtDate = new Date();
  let hasDbEmployee = false;

  try {
    const user = await getVerifiedServerUser();

    if (user) {
      const identity = extractAuthIdentity(user);
      playerName =
        identity.fullName ||
        (identity.email ? identity.email.split('@')[0] : undefined);

      const player = await PlayerService.ensureAndGetPlayer(identity);
      const employee = player.employees?.[0];

      if (player.profile) {
        playerName = player.profile.displayName || playerName;
        appearance = {
          skinTone: player.profile.skinTone,
          outfitColor: player.profile.outfitColor,
          hairstyle: player.profile.hairstyle
        };
      }

      if (employee) {
        hasDbEmployee = true;
        jobTitle = employee.jobRole.title;
        trackName = employee.jobRole.careerTrack.name;
        gradeLevel = employee.jobRole.gradeLevel;
        unitCode = employee.organisationUnit.code;
        unitName = employee.organisationUnit.name;
        salary = employee.currentSalary;
        employmentStatus = employee.status;
        performanceScore = employee.performanceScore;
        hiredGameDay = employee.hiredGameDay;
        hiredAtDate = employee.hiredAt;
        careerHistories = employee.careerHistories.map((h) => ({
          id: h.id,
          eventType: h.eventType,
          roleTitleSnapshot: h.roleTitleSnapshot,
          unitNameSnapshot: h.unitNameSnapshot,
          salarySnapshot: h.salarySnapshot,
          effectiveGameDay: h.effectiveGameDay,
          notes: h.notes
        }));

        const [wallet, notifs] = await Promise.all([
          EconomyService.ensureWallet(player.id),
          NotificationService.listForPlayer(player.id)
        ]);
        walletBalance = wallet.balance;
        initialNotifications = notifs;

        if (!initialNotifications.some((n) => n.type === 'OFFER_LETTER')) {
          await NotificationService.ensureOfferLetterForPlayer({
            playerId: player.id,
            playerName: player.fullName || player.profile?.displayName || playerName || 'Associate',
            jobTitle: employee.jobRole.title,
            businessUnit: employee.organisationUnit.name,
            careerLevel: employee.jobRole.gradeLevel,
            salary: employee.currentSalary,
            hiredAt: employee.hiredAt
          });
          initialNotifications = await NotificationService.listForPlayer(player.id);
        }
      }
    }
  } catch (err) {
    console.warn('[OfficePage] Proceeding with default studio preview character:', err);
  }

  // Guarantee the current player's Offer of Appointment is always accessible in the Email Inbox
  if (!initialNotifications.some((n) => n.type === 'OFFER_LETTER')) {
    const offerData = buildOfferLetterNotificationData({
      playerName: playerName || 'X3M Associate',
      jobTitle: jobTitle || 'Junior Copywriter',
      businessUnit: unitName || 'Business Unit 2 (BU2)',
      careerLevel: gradeLevel || 'Junior',
      salary: salary ?? 150000,
      hiredAt: hiredAtDate
    });
    initialNotifications = [
      {
        id: 'fallback-offer-letter',
        type: offerData.type,
        title: offerData.title,
        message: offerData.message,
        payload: offerData.payload as unknown as OfferLetterPayload,
        isRead: true,
        readAt: null,
        createdAt: hiredAtDate.toISOString()
      },
      ...initialNotifications
    ];
  }

  return (
    <main className="fixed inset-0 w-full h-full overflow-hidden">
      <X3MOfficeScene
        playerName={playerName}
        jobTitle={jobTitle}
        trackName={trackName}
        gradeLevel={gradeLevel}
        unitCode={unitCode}
        unitName={unitName}
        salary={salary}
        employmentStatus={employmentStatus}
        performanceScore={performanceScore}
        hiredGameDay={hiredGameDay}
        walletBalance={walletBalance}
        careerHistories={careerHistories}
        initialNotifications={initialNotifications}
        initialArrive={initialArrive}
        hasEmployeeRecord={hasDbEmployee}
        appearance={appearance}
      />
    </main>
  );
}
