'use client';

import React from 'react';
import {
  Armchair,
  Briefcase,
  Coffee,
  Droplets,
  Footprints,
  Laptop,
  Mail,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X
} from 'lucide-react';
import type { OfficeZoneKey } from './officeNavigation';

export type DockContextKey = OfficeZoneKey | 'my_desk';
export type InteractiveObjectKey = 'dispenser' | 'reception_chair' | 'snooker';

export interface DockActionItem {
  id: string;
  label: string;
  duration: string;
  icon:
    | 'sit'
    | 'stand'
    | 'work'
    | 'gist'
    | 'water'
    | 'snooker'
    | 'mail'
    | 'checkin'
    | 'coffee'
    | 'tea'
    | 'juice'
    | 'greet'
    | 'brief'
    | 'gate';
  reaction?: string;
}

export function DockIcon({ kind }: { kind: DockActionItem['icon'] }) {
  switch (kind) {
    case 'sit':
      return <Armchair className="w-5 h-5 text-amber-300" />;
    case 'stand':
      return <Footprints className="w-5 h-5 text-emerald-300" />;
    case 'work':
      return <Laptop className="w-5 h-5 text-sky-300" />;
    case 'gist':
      return <MessageCircle className="w-5 h-5 text-rose-300" />;
    case 'water':
      return <Droplets className="w-5 h-5 text-sky-300" />;
    case 'snooker':
      return <Target className="w-5 h-5 text-emerald-300" />;
    case 'mail':
      return <Mail className="w-5 h-5 text-amber-300" />;
    case 'checkin':
    case 'gate':
      return <ShieldCheck className="w-5 h-5 text-emerald-300" />;
    case 'coffee':
    case 'tea':
    case 'juice':
      return <Coffee className="w-5 h-5 text-amber-300" />;
    case 'greet':
      return <Users className="w-5 h-5 text-rose-300" />;
    case 'brief':
      return <Briefcase className="w-5 h-5 text-sky-300" />;
    default:
      return <Sparkles className="w-5 h-5 text-amber-300" />;
  }
}

export function getActionsForContext(
  context: DockContextKey,
  isSeatedOrTyping: boolean,
  isFirstResumptionArrival = false
): { title: string; actions: DockActionItem[] } {
  switch (context) {
    case 'my_desk':
      return isFirstResumptionArrival
        ? {
            title: "It's another day to do great stuff!",
            actions: [
              ...(isSeatedOrTyping
                ? [{ id: 'stand_up', label: 'Stand', duration: 'Ready', icon: 'stand' as const }]
                : []),
              { id: 'work_desk', label: 'Get to work', duration: '45m', icon: 'work' },
              { id: 'gist_desk', label: 'Gist with colleagues', duration: '15m', icon: 'gist' },
              { id: 'get_water', label: 'Get some water', duration: '5m', icon: 'water' },
              { id: 'get_coffee', label: 'Get coffee', duration: '5m', icon: 'coffee' }
            ]
          }
        : {
            title: 'Your Assigned Desk',
            actions: [
              isSeatedOrTyping
                ? { id: 'stand_up', label: 'Stand', duration: 'Ready', icon: 'stand' as const }
                : { id: 'sit_desk', label: 'Sit down', duration: '10m', icon: 'sit' as const },
              { id: 'work_desk', label: 'Get to work', duration: '45m', icon: 'work' },
              { id: 'gist_desk', label: 'Gist', duration: '15m', icon: 'gist' }
            ]
          };
    case 'reception':
      return {
        title: 'Front Desk · Reception',
        actions: [
          {
            id: 'rec_checkin',
            label: 'Check In',
            duration: '5m',
            icon: 'checkin',
            reaction: 'Reception: "Staff pass tapped! Welcome to X3M Ideas HQ."'
          },
          {
            id: 'rec_mail',
            label: 'Ask Mail',
            duration: '5m',
            icon: 'mail',
            reaction: 'Reception: "A storyboard proof arrived for your BU — logged on your desk!"'
          },
          {
            id: 'rec_hi',
            label: 'Gist',
            duration: '10m',
            icon: 'gist',
            reaction: 'Reception: "Big client pitch upstairs today — love the energy!"'
          }
        ]
      };
    case 'bu1':
      return {
        title: 'BU1 · Copy & Art',
        actions: [
          {
            id: 'bu1_greet',
            label: 'Greet',
            duration: '10m',
            icon: 'greet',
            reaction: 'BU1 Lead: "Morning! Glad you stopped by our wing."'
          },
          {
            id: 'bu1_brief',
            label: 'Brief Chat',
            duration: '20m',
            icon: 'brief',
            reaction: 'BU1 Team: "Locking headlines for the flagship campaign before 4 PM review!"'
          },
          {
            id: 'bu1_gist',
            label: 'Gist',
            duration: '15m',
            icon: 'gist',
            reaction: 'BU1 Copywriter: "Wait till you see the Cannes reel reference we found!"'
          }
        ]
      };
    case 'bu2':
      return {
        title: 'BU2 · Strategy & Pitch',
        actions: [
          {
            id: 'bu2_greet',
            label: 'Greet',
            duration: '10m',
            icon: 'greet',
            reaction: 'BU2 Strategist: "Yo! Great seeing you over at Strategy."'
          },
          {
            id: 'bu2_brief',
            label: 'Pitch Chat',
            duration: '20m',
            icon: 'brief',
            reaction: 'BU2 Strategist: "Polishing slide 4 fintech insights — appreciate the gut check!"'
          },
          {
            id: 'bu2_gist',
            label: 'Gist',
            duration: '15m',
            icon: 'gist',
            reaction: 'BU2 Team: "Client call is at 2 PM — vibes are solid!"'
          }
        ]
      };
    case 'bu3':
      return {
        title: 'BU3 · Social Team',
        actions: [
          {
            id: 'bu3_greet',
            label: 'Greet',
            duration: '10m',
            icon: 'greet',
            reaction: 'David (Social Team Lead): "Hey! Welcome to the Social Team corner."'
          },
          {
            id: 'bu3_brief',
            label: 'Social Calendar',
            duration: '20m',
            icon: 'brief',
            reaction: 'Social Team: "Locking our weekly reels and campaign posts before 5 PM!"'
          },
          {
            id: 'bu3_gist',
            label: 'Gist',
            duration: '15m',
            icon: 'gist',
            reaction: 'Social Team: "Trending audio on Lagos TikTok is wild this week!"'
          }
        ]
      };
    case 'bu4':
      return {
        title: 'BU4 · Experiential Annex',
        actions: [
          {
            id: 'bu4_greet',
            label: 'Greet',
            duration: '10m',
            icon: 'greet',
            reaction: 'BU4 Producer: "Welcome across the stairs to BU4!"'
          },
          {
            id: 'bu4_brief',
            label: 'Event Plan',
            duration: '25m',
            icon: 'brief',
            reaction: 'BU4 Producer: "Stage branding and activation booths are locked for Friday!"'
          },
          {
            id: 'bu4_gist',
            label: 'Gist',
            duration: '15m',
            icon: 'gist',
            reaction: 'BU4 Crew: "Love having our own break-away pavilion over here!"'
          }
        ]
      };
    case 'barista':
      return {
        title: 'Studio Barista Island',
        actions: [
          { id: 'bar_coffee', label: 'Coffee', duration: '10m', icon: 'coffee', reaction: 'Hot espresso poured — sharp focus for your next brief!' },
          { id: 'bar_tea', label: 'Tea', duration: '10m', icon: 'tea', reaction: 'Warm spiced tea ready — calm creative clarity.' },
          { id: 'bar_juice', label: 'Juice', duration: '5m', icon: 'juice', reaction: 'Chilled citrus juice — instant afternoon boost!' }
        ]
      };
    case 'gate':
    default:
      return {
        title: 'Compound Gate',
        actions: [
          { id: 'gate_greet', label: 'Say Hi', duration: '5m', icon: 'gate', reaction: 'Security: "Afternoon! All calm at the X3M gate."' },
          { id: 'gate_gist', label: 'Gist', duration: '10m', icon: 'gist', reaction: 'Security: "Fresh air clears the head — see you back inside!"' }
        ]
      };
  }
}

/**
 * Compact circular-icon action dock inspired by modern life-sim floating controls.
 */
export function AreaActionDock({
  context,
  isSeatedOrTyping,
  isFirstResumptionArrival = false,
  reactionText,
  onAction,
  onClose
}: {
  context: DockContextKey | null;
  isSeatedOrTyping: boolean;
  isFirstResumptionArrival?: boolean;
  reactionText: string | null;
  onAction: (action: DockActionItem) => void;
  onClose: () => void;
}) {
  if (!context && !reactionText) return null;

  const data = context
    ? getActionsForContext(context, isSeatedOrTyping, isFirstResumptionArrival)
    : null;

  return (
    <div className="pointer-events-auto fixed bottom-[4.75rem] md:bottom-20 left-3 sm:left-6 z-30 flex flex-col items-start gap-2 max-w-[calc(100vw-1.5rem)] sm:max-w-lg">
      {reactionText && (
        <div className="rounded-2xl bg-[#161412]/94 backdrop-blur-xl border border-amber-400/35 px-3.5 py-2.5 text-xs font-body text-white shadow-elevation-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {reactionText}
        </div>
      )}

      {data && (
        <div className="rounded-3xl bg-[#161412]/92 backdrop-blur-xl border border-white/15 px-3.5 py-2.5 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between gap-3 mb-2 px-1">
            <span className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-400">
              {data.title}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close area actions"
              className="text-white/45 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            {data.actions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onAction(act)}
                className="group flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/[0.11] group-hover:bg-brand-gradient-primary border border-white/10 group-hover:border-transparent flex items-center justify-center transition-all shadow-elevation-2 group-active:scale-95">
                  <DockIcon kind={act.icon} />
                </div>
                <span className="text-[10px] sm:text-[11px] font-display font-bold text-white leading-tight whitespace-nowrap">
                  {act.label}
                </span>
                <span className="text-[9px] sm:text-[10px] font-body text-white/55 leading-none">
                  {act.duration}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const OBJECT_DOCK_CONFIG: Record<
  InteractiveObjectKey,
  { title: string; actions: DockActionItem[] }
> = {
  dispenser: {
    title: 'Water & Coffee',
    actions: [
      { id: 'get_water', label: 'Get water', duration: '5m', icon: 'water' },
      { id: 'get_coffee', label: 'Make coffee', duration: '5m', icon: 'coffee' }
    ]
  },
  reception_chair: {
    title: 'Reception Lounge',
    actions: [{ id: 'sit_reception', label: 'Sit', duration: '10m', icon: 'sit' }]
  },
  snooker: {
    title: 'Snooker Table',
    actions: [{ id: 'play_snooker', label: 'Play snooker game', duration: '20m', icon: 'snooker' }]
  }
};

/**
 * Subtle floating world-space pop-up anchored directly above an interactive 3D object.
 */
export function FloatingObjectDock({
  objectKey,
  onSelect,
  onClose
}: {
  objectKey: InteractiveObjectKey;
  onSelect: (actionId: string) => void;
  onClose: () => void;
}) {
  const cfg = OBJECT_DOCK_CONFIG[objectKey];
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto -translate-y-1/2 flex flex-col items-center select-none animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="rounded-2xl bg-[#161412]/92 backdrop-blur-xl border border-white/20 px-3 py-2 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-1.5 px-0.5">
          <span className="text-[9px] font-display font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
            {cfg.title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close object menu"
            className="text-white/45 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-3">
          {cfg.actions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onSelect(act.id)}
              className="group flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
            >
              <div className="w-10 h-10 rounded-full bg-white/[0.12] group-hover:bg-brand-gradient-primary border border-white/15 group-hover:border-transparent flex items-center justify-center transition-all shadow-md group-active:scale-95">
                <DockIcon kind={act.icon} />
              </div>
              <span className="text-[10px] font-display font-semibold text-white whitespace-nowrap">
                {act.label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="w-2.5 h-2.5 -mt-1.5 rotate-45 bg-[#161412]/92 border-r border-b border-white/20" />
    </div>
  );
}

/**
 * Statutory floating circular-icon actions ("Sit down", "Get to work", "Gist")
 * that automatically appear right above the player's desk whenever they are in close radius.
 */
export function FloatingSeatDock({
  isSeatedOrTyping,
  isFirstResumptionArrival,
  hideGist = false,
  onAction
}: {
  isSeatedOrTyping: boolean;
  isFirstResumptionArrival: boolean;
  hideGist?: boolean;
  onAction: (action: DockActionItem) => void;
}) {
  const data = getActionsForContext('my_desk', isSeatedOrTyping, isFirstResumptionArrival);
  const actions = hideGist
    ? data.actions.filter((act) => act.icon !== 'gist' && !/gist/i.test(act.id))
    : data.actions;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto -translate-y-1/2 flex flex-col items-center select-none animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="rounded-3xl bg-[#161412]/88 backdrop-blur-xl border border-amber-400/25 px-3 py-2 shadow-2xl">
        <div className="text-center mb-1">
          <span className="text-[9px] font-display font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
            {data.title}
          </span>
        </div>
        <div className="flex items-center justify-center gap-2.5">
          {actions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onAction(act)}
              className="group flex flex-col items-center gap-0.5 cursor-pointer focus:outline-none"
            >
              <div className="w-9 h-9 rounded-full bg-white/[0.12] group-hover:bg-brand-gradient-primary border border-white/15 group-hover:border-transparent flex items-center justify-center transition-all shadow-md group-active:scale-95">
                <DockIcon kind={act.icon} />
              </div>
              <span className="text-[10px] font-display font-semibold text-white whitespace-nowrap">
                {act.label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="w-2.5 h-2.5 -mt-1.5 rotate-45 bg-[#161412]/88 border-r border-b border-amber-400/25" />
    </div>
  );
}

