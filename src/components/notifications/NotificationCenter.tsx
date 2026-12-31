'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mail, FileText, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { BrandLogo, Badge, Button } from '@/components/ui';
import type {
  NotificationItemDTO,
  OfferLetterPayload,
  QueryLetterPayload
} from '@/services/notification.service';

export interface NotificationCenterProps {
  initialNotifications: NotificationItemDTO[];
  incomingNotification?: NotificationItemDTO | null;
  onOpenInbox?: () => void;
  onActionFromNotification?: (
    action: 'attend_brainstorm' | 'go_review',
    notification: NotificationItemDTO
  ) => void;
  onMissedSessionExpired?: (
    kind: 'brainstorm' | 'review',
    notification: NotificationItemDTO
  ) => void;
}

export function NotificationCenter({
  initialNotifications,
  incomingNotification = null,
  onOpenInbox,
  onActionFromNotification,
  onMissedSessionExpired
}: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<NotificationItemDTO[]>(initialNotifications);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showEntryPopup, setShowEntryPopup] = useState<boolean>(() =>
    initialNotifications.some((n) => n.type === 'OFFER_LETTER' && !n.isRead)
  );
  const [activeLetter, setActiveLetter] = useState<NotificationItemDTO | null>(null);
  const [actedIds, setActedIds] = useState<Record<string, boolean>>({});
  const [queryResponseText, setQueryResponseText] = useState('');
  const [querySubmitting, setQuerySubmitting] = useState(false);
  const [queryRespondedIds, setQueryRespondedIds] = useState<Record<string, boolean>>({});
  const [queryError, setQueryError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastIncomingIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeLetter) return;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(t);
  }, [activeLetter]);

  // Trigger wallet deduction once if an un-attended Brainstorm or Review notification expires past 5 mins
  useEffect(() => {
    if (!activeLetter || activeLetter.type === 'OFFER_LETTER') return;
    const p = activeLetter.payload;
    if (p && 'kind' in p && p.kind === 'QUERY') return;
    const isBrainstorm = /brainstorm/i.test(activeLetter.title);
    const isReview = /work review|review session/i.test(activeLetter.title);
    if (!isBrainstorm && !isReview) return;
    if (actedIds[activeLetter.id]) return;

    const createdMs = new Date(activeLetter.createdAt).getTime();
    if (!Number.isFinite(createdMs)) return;
    if (nowMs - createdMs > 5 * 60 * 1000) {
      const storageKey = `x3m_missed_notif_penalized_${activeLetter.id}`;
      const alreadyPenalized =
        typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === '1';
      if (!alreadyPenalized) {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(storageKey, '1');
        }
        onMissedSessionExpired?.(isBrainstorm ? 'brainstorm' : 'review', activeLetter);
      }
    }
  }, [activeLetter, actedIds, nowMs, onMissedSessionExpired]);

  useEffect(() => {
    if (!incomingNotification || incomingNotification.id === lastIncomingIdRef.current) return;
    lastIncomingIdRef.current = incomingNotification.id;
    setNotifications((prev) =>
      prev.some((n) => n.id === incomingNotification.id)
        ? prev
        : [incomingNotification, ...prev]
    );
    if (
      incomingNotification.type === 'HR_NOTICE' &&
      incomingNotification.payload &&
      'kind' in incomingNotification.payload &&
      incomingNotification.payload.kind === 'QUERY'
    ) {
      setActiveLetter(incomingNotification);
    }
  }, [incomingNotification]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const unreadOffer = notifications.find((n) => n.type === 'OFFER_LETTER' && !n.isRead) ?? null;

  const formatReceivedTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const timeStr = d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    });
    if (sameDay) return `Today, ${timeStr}`;
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${dateStr}, ${timeStr}`;
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen]);

  const markNotificationRead = async (notification: NotificationItemDTO) => {
    if (notification.isRead) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notification.id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
      )
    );
    if (notification.id.startsWith('fallback-')) return;
    try {
      await fetch(`/api/notifications/${notification.id}/read`, { method: 'PATCH' });
    } catch (err) {
      console.error('[NotificationCenter] Failed to mark notification read:', err);
    }
  };

  const markAllNotificationsRead = async () => {
    if (unreadCount === 0) return;
    const nowIso = new Date().toISOString();
    const hasServerUnread = notifications.some(
      (n) => !n.isRead && !n.id.startsWith('fallback-')
    );
    setNotifications((prev) =>
      prev.map((n) => (n.isRead ? n : { ...n, isRead: true, readAt: n.readAt ?? nowIso }))
    );
    setShowEntryPopup(false);
    if (!hasServerUnread) return;
    try {
      await fetch('/api/notifications/read-all', { method: 'PATCH' });
    } catch (err) {
      console.error('[NotificationCenter] Failed to mark all notifications read:', err);
    }
  };

  const handleOpenNotification = (notification: NotificationItemDTO) => {
    setDropdownOpen(false);
    setShowEntryPopup(false);
    setActiveLetter(notification);
    void markNotificationRead(notification);
  };

  const isQueryPayload = (
    p: NotificationItemDTO['payload']
  ): p is QueryLetterPayload => Boolean(p && 'kind' in p && p.kind === 'QUERY');

  const queryPayload: QueryLetterPayload | null = isQueryPayload(activeLetter?.payload ?? null)
    ? (activeLetter!.payload as QueryLetterPayload)
    : null;
  const offerPayload: OfferLetterPayload | null =
    activeLetter?.payload && !isQueryPayload(activeLetter.payload)
      ? (activeLetter.payload as OfferLetterPayload)
      : null;

  return (
    <>
      {/* Agency Email Inbox + Offer Letter Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => {
            setDropdownOpen((open) => {
              if (!open) onOpenInbox?.();
              return !open;
            });
          }}
          aria-label="My inbox"
          title="My inbox & Offer Letter"
          className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant/60 bg-surface-container/60 hover:bg-surface-container transition-colors text-foreground cursor-pointer"
        >
          <Mail className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-brand-red text-white text-[11px] font-bold flex items-center justify-center shadow-elevation-1">
              {unreadCount}
            </span>
          )}
        </button>

        {dropdownOpen && (
          <div className="fixed sm:absolute top-16 sm:top-auto right-3 sm:right-0 sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-sm rounded-2xl bg-surface border border-outline-variant/60 shadow-elevation-4 z-40 overflow-hidden">
            <div className="px-4 py-3 border-b border-outline-variant/50 flex items-center justify-between bg-surface-container-low">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" />
                <span className="text-sm font-display font-bold text-foreground">
                  My inbox
                </span>
                {unreadCount > 0 && (
                  <Badge variant="primary" size="sm">
                    {unreadCount} unread
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead()}
                    className="text-[11px] font-display font-bold text-primary hover:text-primary/80 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDropdownOpen(false)}
                  className="text-surface-foreground/60 hover:text-foreground cursor-pointer"
                  aria-label="Close my inbox"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/40">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-surface-foreground/65 font-body">
                  No notifications yet. HR notices and agency updates will appear here.
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenNotification(n)}
                    className={`w-full text-left px-4 py-3.5 hover:bg-surface-container/70 transition-colors flex items-start gap-3 cursor-pointer ${
                      !n.isRead ? 'bg-primary/5' : 'bg-surface'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        !n.isRead
                          ? 'bg-brand-gradient-primary text-white shadow-elevation-1'
                          : 'bg-surface-container text-surface-foreground/70'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-display font-bold text-foreground truncate">
                          {n.title}
                        </span>
                        {!n.isRead ? (
                          <span className="w-2 h-2 rounded-full bg-brand-red shrink-0" title="Unread" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-surface-foreground/75 mt-0.5 line-clamp-2 font-body">
                        {n.message}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="inline-block text-[10px] font-semibold text-primary">
                          {n.type === 'OFFER_LETTER' ? 'Open Offer Letter →' : 'View details →'}
                        </span>
                        <span className="text-[10px] font-body text-surface-foreground/55 whitespace-nowrap">
                          {formatReceivedTime(n.createdAt)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Immediate Entry Notification Popup for Unread Offer of Appointment */}
      {showEntryPopup && unreadOffer && !activeLetter && (
        <div
          role="dialog"
          aria-label="New HR Notification"
          className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-md rounded-2xl bg-surface border border-outline-variant/60 shadow-elevation-5 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <div className="h-1.5 w-full bg-brand-gradient-primary" />
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-gradient-primary text-white flex items-center justify-center shrink-0 shadow-elevation-1">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-red font-display">
                      New HR Notification
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-red/10 text-brand-red">
                      Unread
                    </span>
                  </div>
                  <h3 className="text-base font-display font-extrabold text-foreground mt-0.5">
                    {unreadOffer.title}
                  </h3>
                  <p className="text-xs text-surface-foreground/75 mt-1 font-body leading-relaxed">
                    Human Resources has issued your official X3M Ideas appointment letter. Open it to review your role and resumption details.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEntryPopup(false)}
                aria-label="Dismiss notification popup"
                className="text-surface-foreground/50 hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEntryPopup(false)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-surface-foreground/70 hover:bg-surface-container transition-colors cursor-pointer"
              >
                Later
              </button>
              <Button
                type="button"
                size="sm"
                onClick={() => handleOpenNotification(unreadOffer)}
              >
                Open Offer Letter
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* On-Brand Offer of Appointment Card Modal */}
      {activeLetter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Offer of Appointment"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
          onClick={() => setActiveLetter(null)}
        >
          <div
            className="relative w-full max-w-xl rounded-2xl bg-white text-[#1F2937] shadow-elevation-5 border border-[#E5E7EB] overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Signature X3M Brand Gradient Top Accent */}
            <div className="h-2 w-full bg-brand-gradient-primary" />

            {/* Close button */}
            <button
              type="button"
              onClick={() => setActiveLetter(null)}
              aria-label="Close Offer Letter"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="px-6 sm:px-10 pt-8 pb-8">
              {/* Top-Center X3M Logo */}
              <div className="flex flex-col items-center text-center">
                <BrandLogo size="lg" variant="default" className="mx-auto" />
                <div className="mt-3 text-xs font-display font-extrabold tracking-[0.22em] text-[#E11D48] uppercase">
                  X3M IDEAS
                </div>
                <h2 className="mt-1.5 text-lg sm:text-xl font-display font-extrabold tracking-wide text-[#111827] uppercase">
                  {queryPayload
                    ? 'OFFICIAL HR QUERY'
                    : offerPayload
                    ? 'OFFER OF APPOINTMENT'
                    : activeLetter.title}
                </h2>
                <div className="mt-3 h-px w-20 bg-brand-gradient-primary rounded-full" />
                <div className="mt-2 text-[11px] font-body text-[#6B7280]">
                  Received {formatReceivedTime(activeLetter.createdAt)}
                </div>
              </div>

              {/* Official Brand Letter Copy (Query or Offer Letter) */}
              {queryPayload ? (
                <div className="mt-6 space-y-4 text-sm sm:text-[15px] leading-relaxed font-body text-[#374151]">
                  <p className="font-semibold text-[#111827]">
                    Dear {queryPayload.playerName},
                  </p>

                  <p>
                    This serves as an official{' '}
                    <strong className="font-semibold text-[#E11D48]">Human Resources Query</strong>{' '}
                    issued to you in your capacity as{' '}
                    <strong className="font-semibold text-[#111827]">{queryPayload.jobTitle}</strong>{' '}
                    in <strong className="font-semibold text-[#111827]">{queryPayload.businessUnit}</strong>{' '}
                    on <strong className="font-semibold text-[#111827]">{queryPayload.issuedDate}</strong>.
                  </p>

                  <p>
                    Our agency attendance log indicates that you have missed{' '}
                    <strong className="font-semibold text-[#111827]">
                      {queryPayload.missedCount} consecutive{' '}
                      {queryPayload.category === 'TGIT'
                        ? "TGIT (Thank God It's Thursday)"
                        : queryPayload.category === 'ATTENDANCE'
                          ? 'Weekday Attendance Check-In'
                          : queryPayload.category === 'BRIEF_DEADLINE'
                            ? 'Client Brief Deadline'
                            : 'BU Morning Alignment'}
                    </strong>{' '}
                    sessions, incurring a cumulative deduction of{' '}
                    <strong className="font-semibold text-[#E11D48]">
                      ₦{queryPayload.penaltyTotal.toLocaleString()}
                    </strong>
                    .
                  </p>

                  <p>
                    At <strong className="font-semibold text-[#111827]">X3M Ideas Creative Limited</strong>,
                    showing up for your Business Unit and our shared agency culture is essential to
                    great creative work. Please ensure full attendance at upcoming sessions to avoid
                    further disciplinary action.
                  </p>

                  {queryPayload.hrRecordId && (
                    <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                      {queryRespondedIds[queryPayload.hrRecordId] ? (
                        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                          Your formal response has been logged with HR.
                        </div>
                      ) : (
                        <>
                          <label className="block text-xs font-display font-bold text-[#111827]">
                            Submit Formal Response to HR
                          </label>
                          <textarea
                            rows={2}
                            value={queryResponseText}
                            onChange={(e) => setQueryResponseText(e.target.value)}
                            placeholder="Briefly explain the reason and steps to prevent a repeat..."
                            className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#E11D48]"
                          />
                          {queryError && (
                            <p className="text-[11px] font-medium text-[#E11D48]">{queryError}</p>
                          )}
                          <button
                            type="button"
                            disabled={querySubmitting}
                            onClick={async () => {
                              const hrId = queryPayload.hrRecordId;
                              if (!hrId) return;
                              if (queryResponseText.trim().length < 5) {
                                setQueryError('Please write at least 5 characters.');
                                return;
                              }
                              setQueryError(null);
                              setQuerySubmitting(true);
                              try {
                                const res = await fetch('/api/hr/records', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'respond',
                                    recordId: hrId,
                                    response: queryResponseText.trim()
                                  })
                                });
                                const data = await res.json().catch(() => ({}));
                                if (!res.ok) {
                                  setQueryError(data?.error || 'Could not submit response.');
                                  return;
                                }
                                setQueryRespondedIds((prev) => ({ ...prev, [hrId]: true }));
                                setQueryResponseText('');
                              } catch {
                                setQueryError('Network error. Please try again.');
                              } finally {
                                setQuerySubmitting(false);
                              }
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-xs font-display font-bold cursor-pointer"
                          >
                            {querySubmitting ? 'Submitting...' : 'Submit Response'}
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#E5E7EB]">
                    <div className="text-xs font-display font-extrabold tracking-wider text-[#E11D48] uppercase">
                      HUMAN RESOURCES
                    </div>
                    <div className="text-xs font-semibold text-[#111827] mt-0.5">
                      X3M Ideas Creative Limited.
                    </div>
                  </div>
                </div>
              ) : offerPayload ? (
                <div className="mt-6 space-y-4 text-sm sm:text-[15px] leading-relaxed font-body text-[#374151]">
                  <p className="font-semibold text-[#111827]">
                    Dear {offerPayload.playerName},
                  </p>

                  <p>
                    We are pleased to offer you an appointment at{' '}
                    <strong className="font-semibold text-[#111827]">X3M Ideas Creative Limited</strong>{' '}
                    as a <strong className="font-semibold text-[#111827]">{offerPayload.jobTitle}</strong>{' '}
                    in <strong className="font-semibold text-[#111827]">{offerPayload.businessUnit}</strong>,
                    at the <strong className="font-semibold text-[#111827]">{offerPayload.careerLevel}</strong> level.
                  </p>

                  <p>
                    Your appointment comes with a monthly salary of{' '}
                    <strong className="font-semibold text-[#111827]">
                      ₦{offerPayload.salary.toLocaleString()}
                    </strong>
                    , and your resumption date is{' '}
                    <strong className="font-semibold text-[#111827]">{offerPayload.startDate}</strong>.
                  </p>

                  <p>
                    Your journey begins now. You&apos;ll have briefs to crack, deadlines to meet,
                    colleagues to collaborate with and plenty of opportunities to prove what
                    you&apos;re made of.
                  </p>

                  <p>
                    We encourage you to bring your ideas, stay curious, work with your team and,
                    above all, make every assignment count.
                  </p>

                  <p>Once again, congratulations on joining the team.</p>

                  <p className="font-semibold text-[#111827]">
                    Welcome to X3M Ideas. Let&apos;s make something happen.
                  </p>

                  <div className="pt-4 border-t border-[#E5E7EB]">
                    <div className="text-xs font-display font-extrabold tracking-wider text-[#E11D48] uppercase">
                      HUMAN RESOURCES
                    </div>
                    <div className="text-xs font-semibold text-[#111827] mt-0.5">
                      X3M Ideas Creative Limited.
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-6 text-sm font-body text-[#374151]">{activeLetter.message}</p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
                {(() => {
                  const isSpecialPayload = Boolean(queryPayload || offerPayload);
                  const isBrainstormNotif =
                    !isSpecialPayload && /brainstorm/i.test(activeLetter.title);
                  const isReviewNotif =
                    !isSpecialPayload && /work review|review session/i.test(activeLetter.title);
                  if (!isBrainstormNotif && !isReviewNotif) return null;

                  const createdMs = new Date(activeLetter.createdAt).getTime();
                  const elapsedMs = Number.isFinite(createdMs) ? Math.max(0, nowMs - createdMs) : 0;
                  const withinFiveMins = elapsedMs <= 5 * 60 * 1000;
                  const alreadyActed = Boolean(actedIds[activeLetter.id]);

                  if (withinFiveMins && !alreadyActed) {
                    return (
                      <Button
                        type="button"
                        onClick={() => {
                          setActedIds((prev) => ({ ...prev, [activeLetter.id]: true }));
                          const targetAction = isBrainstormNotif ? 'attend_brainstorm' : 'go_review';
                          const targetNotif = activeLetter;
                          setActiveLetter(null);
                          onActionFromNotification?.(targetAction, targetNotif);
                        }}
                      >
                        {isBrainstormNotif ? 'Attend Brainstorm' : 'Go for Review'}
                      </Button>
                    );
                  }

                  if (!withinFiveMins && !alreadyActed) {
                    return (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="px-4 py-2 rounded-full bg-[#F3F4F6] text-[#6B7280] border border-[#D1D5DB] text-xs font-display font-bold cursor-not-allowed select-none"
                      >
                        {isBrainstormNotif
                          ? 'You missed the brainstorm session'
                          : 'You missed the review session'}
                      </button>
                    );
                  }

                  return null;
                })()}
                <Button type="button" onClick={() => setActiveLetter(null)}>
                  Acknowledge &amp; Continue
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

