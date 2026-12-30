'use client';

import React, { useState } from 'react';
import {
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Droplets,
  Footprints,
  Sparkles,
  Sun,
  X,
  Zap
} from 'lucide-react';
import { Badge } from '@/components/ui';
import { agencySound } from '@/lib/audio/agencySoundEngine';

export type WellnessActionKey = 'snooker' | 'drink_water' | 'take_walk';

export interface RewardBurstEvent {
  id: number;
  amount: number;
  label?: string;
}

/**
 * Animated wallet credit (+₦) or deduction (-₦) burst shown whenever money is added or deducted (no icon emblem).
 */
export function RewardBurstOverlay({ burst }: { burst: RewardBurstEvent | null }) {
  if (!burst || burst.amount === 0) return null;

  const isDeduction = burst.amount < 0;
  const formatted = Math.abs(burst.amount).toLocaleString();

  if (isDeduction) {
    return (
      <div
        key={burst.id}
        aria-live="polite"
        className="pointer-events-none fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-300"
      >
        <div className="relative px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-950/95 via-[#1E0E13]/95 to-red-950/95 backdrop-blur-xl border border-rose-400/55 shadow-[0_0_40px_rgba(244,63,94,0.45),0_12px_32px_rgba(0,0,0,0.45)] text-center">
          <div className="text-[10px] font-display font-bold uppercase tracking-widest text-rose-300/90">
            {burst.label || 'Wallet Deducted'}
          </div>
          <div className="text-xl sm:text-2xl font-display font-extrabold bg-gradient-to-r from-rose-300 via-red-200 to-rose-200 bg-clip-text text-transparent tracking-tight">
            -₦{formatted}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      key={burst.id}
      aria-live="polite"
      className="pointer-events-none fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-300"
    >
      <div className="relative px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-950/95 via-[#0F1E1A]/95 to-amber-950/95 backdrop-blur-xl border border-emerald-400/55 shadow-[0_0_40px_rgba(16,185,129,0.45),0_12px_32px_rgba(0,0,0,0.45)] text-center">
        <div className="text-[10px] font-display font-bold uppercase tracking-widest text-amber-300/90">
          {burst.label || 'Wallet Credited'}
        </div>
        <div className="text-xl sm:text-2xl font-display font-extrabold bg-gradient-to-r from-emerald-300 via-amber-200 to-emerald-200 bg-clip-text text-transparent tracking-tight">
          +₦{formatted}
        </div>
      </div>
    </div>
  );
}

/**
 * Left-side "Take a break" dropdown aligned above and parallel to the virtual joystick band.
 * Options: Play Snooker, Drink water, Take a Walk.
 */
export function WellnessQuickDock({
  disabled = false,
  onSelect
}: {
  disabled?: boolean;
  onSelect: (action: WellnessActionKey) => void;
}) {
  const [open, setOpen] = useState(false);

  if (disabled) return null;

  const items: Array<{
    key: WellnessActionKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      key: 'snooker',
      label: 'Play Snooker',
      icon: CircleDot,
      accent: 'text-emerald-400'
    },
    {
      key: 'drink_water',
      label: 'Drink water',
      icon: Droplets,
      accent: 'text-sky-400'
    },
    {
      key: 'take_walk',
      label: 'Take a Walk',
      icon: Footprints,
      accent: 'text-amber-400'
    }
  ];

  return (
    <div
      aria-label="Take a break menu"
      className="fixed bottom-[11.5rem] md:bottom-[12.5rem] left-6 sm:left-10 z-30 flex flex-col items-start gap-2"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => {
          agencySound.playPopup();
          setOpen((prev) => !prev);
        }}
        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#0B0F19]/92 hover:bg-[#161D2F] backdrop-blur-xl border border-amber-400/40 shadow-elevation-4 text-xs font-display font-bold text-white transition-all cursor-pointer active:scale-95"
      >
        <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
        <span>Take a break</span>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 text-white/75 shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-white/75 shrink-0" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="w-44 p-1.5 rounded-2xl bg-[#0B0F19]/95 backdrop-blur-xl border border-white/20 shadow-elevation-5 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150"
        >
          {items.map(({ key, label, icon: Icon, accent }) => (
            <button
              key={key}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                agencySound.playPopup();
                onSelect(key);
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.14] border border-transparent hover:border-amber-400/35 text-left transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs font-display font-bold text-white">
                <Icon className={`w-4 h-4 shrink-0 ${accent}`} />
                <span>{label}</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-300">+15</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const WELLNESS_COPY: Record<
  WellnessActionKey,
  {
    badge: string;
    title: string;
    description: string;
    cta: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  snooker: {
    badge: 'Studio Lounge · Recharge',
    title: 'Play a Quick Game of Snooker?',
    description:
      'Step over to the agency snooker table and take a few crisp shots to clear your head and recharge your energy.',
    cta: 'Play Snooker (+15 Energy)',
    icon: CircleDot
  },
  drink_water: {
    badge: 'Hydration · Recharge',
    title: 'Drink Water at the Dispenser?',
    description:
      'Walk over to the agency water dispenser for a chilled cup of water to stay sharp and refreshed.',
    cta: 'Drink Water (+15 Energy)',
    icon: Droplets
  },
  take_walk: {
    badge: 'Fresh Air · Outdoor Stroll',
    title: 'Take a Walk Outside the Office?',
    description:
      'Step out through the gate for a refreshing stroll along the office road. Watch the progress bar above your character until it fills.',
    cta: 'Step Out for a Walk (+15 Energy)',
    icon: Footprints
  }
};

export function WellnessActionModal({
  action,
  onConfirm,
  onClose
}: {
  action: WellnessActionKey;
  onConfirm: (action: WellnessActionKey) => void;
  onClose: () => void;
}) {
  const copy = WELLNESS_COPY[action];
  const Icon = copy.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      className="fixed bottom-[15.25rem] sm:bottom-[16.25rem] left-3 sm:left-6 z-40 w-[calc(100vw-1.5rem)] max-w-sm animate-in fade-in slide-in-from-bottom-3 duration-200"
    >
      <div className="rounded-2xl bg-[#11151E]/95 backdrop-blur-xl border border-amber-400/40 shadow-elevation-5 p-4 text-white space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <div className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-300">
                {copy.badge}
              </div>
              <h3 className="text-sm font-display font-bold text-white leading-snug">
                {copy.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              agencySound.playClick();
              onClose();
            }}
            aria-label="Close"
            className="text-white/55 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-white/75 font-body leading-relaxed">{copy.description}</p>

        <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-display font-semibold">
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          <span>Energized & Refreshed · +15 Energy</span>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              agencySound.playClick();
              onConfirm(action);
            }}
            className="flex-1 py-2.5 px-3 rounded-xl bg-brand-gradient-primary text-white text-xs font-display font-bold shadow-elevation-2 hover:brightness-110 transition-all cursor-pointer"
          >
            {copy.cta}
          </button>
          <button
            type="button"
            onClick={() => {
              agencySound.playClick();
              onClose();
            }}
            className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white/80 text-xs font-display font-semibold transition-colors cursor-pointer"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Shown when the outdoor road walk loading bar reaches 100%.
 */
export function ReturnFromWalkModal({ onReturn }: { onReturn: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Walk Complete"
      className="fixed top-24 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-1.5rem)] max-w-sm animate-in fade-in slide-in-from-top-3 duration-200"
    >
      <div className="rounded-2xl bg-[#11151E]/95 backdrop-blur-xl border border-emerald-400/45 shadow-elevation-5 p-4 text-white space-y-3 text-center">
        <div className="mx-auto w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
          <Sun className="w-5 h-5 text-emerald-300" />
        </div>
        <div>
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-emerald-300">
            Refreshed & Energized · +15 Energy
          </div>
          <h3 className="text-sm sm:text-base font-display font-bold text-white mt-0.5">
            Walk complete! Ready to get back in?
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            agencySound.playClick();
            onReturn();
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-brand-gradient-primary text-white text-xs font-display font-bold shadow-elevation-2 hover:brightness-110 transition-all cursor-pointer"
        >
          Head back to the office
        </button>
      </div>
    </div>
  );
}

/**
 * Prompt shown automatically when the player reaches a 60-game-day post-onboarding leave milestone.
 * Gives the choice to "Apply for Leave" (2 / 5 / 7 days) or "Not Ready for Leave".
 */
export function LeaveEligibilityPromptModal({
  currentDay,
  onApplyNow,
  onNotReady
}: {
  currentDay: number;
  onApplyNow: () => void;
  onNotReady: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="60-Day Leave Milestone"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-1.5rem)] max-w-md animate-in fade-in slide-in-from-top-4 duration-300"
    >
      <div className="rounded-2xl bg-[#11151E]/95 backdrop-blur-xl border border-emerald-400/45 shadow-[0_18px_50px_rgba(0,0,0,0.55)] overflow-hidden text-white">
        <div className="px-4 py-2.5 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-amber-500/15 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-emerald-300">
              60-Day Leave Milestone · Day {currentDay}
            </span>
          </div>
          <Badge variant="success" size="sm">
            Eligible Now
          </Badge>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm sm:text-base font-display font-bold text-white leading-snug">
              You have completed 60 game days post-onboarding at X3M Ideas!
            </h3>
            <p className="text-xs text-white/75 font-body mt-1 leading-relaxed">
              Your paid leave window is now open. Apply for 2, 5, or 7 days of leave (starts the
              next day), or wait until you are ready.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                agencySound.playPopup();
                onApplyNow();
              }}
              className="py-2.5 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07140E] text-xs font-display font-extrabold transition-colors cursor-pointer shadow-elevation-2"
            >
              Apply for Leave
            </button>
            <button
              type="button"
              onClick={() => {
                agencySound.playClick();
                onNotReady();
              }}
              className="py-2.5 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white/85 text-xs font-display font-bold transition-colors cursor-pointer"
            >
              Not Ready for Leave
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 60-Day Leave Application Modal (eligible 60 in-game days post-onboarding, with 2 / 5 / 7 day periods).
 */
export function LeaveApplicationModal({
  currentDay,
  eligible,
  daysUntilNext,
  leadName,
  onSubmit,
  onClose
}: {
  currentDay: number;
  eligible: boolean;
  daysUntilNext: number;
  leadName: string;
  onSubmit: (leaveType: string, days: 2 | 5 | 7, note: string) => void;
  onClose: () => void;
}) {
  const [leaveType, setLeaveType] = useState<'Rest & Recharge Leave' | 'Personal Day' | 'Creative Reset'>(
    'Rest & Recharge Leave'
  );
  const [days, setDays] = useState<2 | 5 | 7>(2);
  const [note, setNote] = useState('');

  const recoveryPreview =
    days === 7
      ? '+75 Energy · +40 Mental Health'
      : days === 5
      ? '+55 Energy · +30 Mental Health'
      : '+35 Energy · +18 Mental Health';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="60-Day Leave Application"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-2xl bg-surface text-foreground border border-outline-variant/60 shadow-elevation-5 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant/50 bg-surface-container-low flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center">
              <CalendarCheck2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-display font-extrabold text-foreground">
                Leave Application
              </h2>
              <p className="text-[11px] text-surface-foreground/65 font-body">
                Eligible every 60 days post-onboarding · Starts next day
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              agencySound.playClick();
              onClose();
            }}
            aria-label="Close Leave Application"
            className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!eligible ? (
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-2 text-center">
              <Badge variant="default" size="sm">
                Next Leave Window in {daysUntilNext} Game Day{daysUntilNext === 1 ? '' : 's'}
              </Badge>
              <p className="text-xs text-surface-foreground/75 font-body leading-relaxed">
                You are not eligible for leave yet, you can apply in another {daysUntilNext}{' '}
                {daysUntilNext === 1 ? 'day' : 'days'}.
              </p>
            </div>
          ) : (
            <>
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-display font-bold text-emerald-600 dark:text-emerald-400">
                  45-Day Leave Window Open
                </span>
                <Badge variant="success" size="sm">
                  {recoveryPreview}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-heading font-semibold uppercase tracking-wider text-surface-foreground/70">
                  Leave Category
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {(['Rest & Recharge Leave', 'Personal Day', 'Creative Reset'] as const).map(
                    (opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          agencySound.playClick();
                          setLeaveType(opt);
                        }}
                        className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          leaveType === opt
                            ? 'bg-primary/10 border-primary/50 text-foreground'
                            : 'bg-surface-container-low border-outline-variant/40 text-surface-foreground/75 hover:bg-surface-container'
                        }`}
                      >
                        {opt}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-heading font-semibold uppercase tracking-wider text-surface-foreground/70">
                  Leave Period
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 5, 7] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        agencySound.playClick();
                        setDays(d);
                      }}
                      className={`py-2 rounded-xl border text-xs font-display font-bold transition-all cursor-pointer ${
                        days === d
                          ? 'bg-primary/10 border-primary/50 text-foreground'
                          : 'bg-surface-container-low border-outline-variant/40 text-surface-foreground/75 hover:bg-surface-container'
                      }`}
                    >
                      {d} Days
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-heading font-semibold uppercase tracking-wider text-surface-foreground/70">
                  Handover Note for {leadName} (Optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., All active briefs synced on deck before stepping out."
                  className="w-full rounded-xl bg-surface-container-low border border-outline-variant/60 px-3 py-2 text-xs font-body text-foreground placeholder:text-surface-foreground/45 focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  agencySound.playRefresh();
                  onSubmit(leaveType, days, note.trim());
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white text-xs font-display font-bold transition-colors cursor-pointer shadow-elevation-2"
              >
                Submit {days}-Day Leave Application
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
