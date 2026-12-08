import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import { PlayerService } from '@/services/player.service';
import { NotificationService } from '@/services/notification.service';
import { Card, Badge, BrandLogo, Button } from '@/components/ui';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { NotificationCenter } from '@/components/notifications/NotificationCenter';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getVerifiedServerUser();

  if (!user) {
    redirect('/auth?mode=login&redirectedFrom=/dashboard');
  }

  const player = await PlayerService.ensureAndGetPlayer({ id: user.id, email: user.email });
  const employee = player.employees?.[0];

  if (!player.profile || !employee) {
    redirect('/onboarding');
  }

  let notifications = await NotificationService.listForPlayer(player.id);
  if (!notifications.some((n) => n.type === 'OFFER_LETTER')) {
    await NotificationService.ensureOfferLetterForPlayer({
      playerId: player.id,
      playerName: player.fullName || player.profile.displayName,
      jobTitle: employee.jobRole.title,
      businessUnit: employee.organisationUnit.name,
      careerLevel: employee.jobRole.gradeLevel,
      salary: employee.currentSalary,
      hiredAt: employee.hiredAt
    });
    notifications = await NotificationService.listForPlayer(player.id);
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant/50">
          <div className="flex items-center gap-4">
            <BrandLogo size="md" />
            <div>
              <h1 className="text-xl font-bold font-heading text-foreground">
                {player.profile.displayName}
              </h1>
              <p className="text-xs text-surface-foreground/70 font-body">
                {employee.jobRole.title} · {employee.organisationUnit.name} ({employee.organisationUnit.code})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/office">
              <Button variant="primary-gradient" size="sm">
                Enter 3D Office
              </Button>
            </Link>
            <NotificationCenter initialNotifications={notifications} />
            <LogoutButton />
          </div>
        </div>

        {/* Verified Employee Summary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card variant="elevated" elevation="elevation-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
              Career Track
            </div>
            <div className="text-lg font-bold font-heading text-foreground mt-1">
              {employee.jobRole.careerTrack.name}
            </div>
            <div className="mt-2">
              <Badge variant="primary" size="sm">{employee.jobRole.gradeLevel}</Badge>
            </div>
          </Card>

          <Card variant="elevated" elevation="elevation-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
              Starting Game Salary
            </div>
            <div className="text-lg font-bold font-heading text-foreground mt-1">
              ₦{employee.currentSalary.toLocaleString()}/mo
            </div>
          </Card>

          <Card variant="elevated" elevation="elevation-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
              Employment Status
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="success" size="md">{employee.status}</Badge>
              <Badge variant="default" size="sm">Score: {Math.round(employee.performanceScore)}%</Badge>
            </div>
          </Card>
        </div>

        {/* Career History */}
        <Card variant="elevated" elevation="elevation-1">
          <h2 className="text-base font-bold font-heading mb-3 text-foreground">Career History</h2>
          <div className="space-y-3">
            {employee.careerHistories.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-m3-md bg-surface-container/60 border border-outline-variant/40"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info" size="sm">{entry.eventType}</Badge>
                    <span className="text-sm font-semibold font-heading text-foreground">
                      {entry.roleTitleSnapshot}
                    </span>
                  </div>
                  {entry.notes && (
                    <p className="text-xs text-surface-foreground/70 mt-1 font-body">{entry.notes}</p>
                  )}
                </div>
                <div className="text-right text-xs text-surface-foreground/70 font-body">
                  <div className="font-semibold text-foreground">₦{entry.salarySnapshot.toLocaleString()}/mo</div>
                  <div>{entry.unitNameSnapshot.replace(/^Business Unit\s+/i, 'BU')} · Day {entry.effectiveGameDay}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

