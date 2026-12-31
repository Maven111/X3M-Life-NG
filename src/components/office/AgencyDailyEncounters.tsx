'use client';

import React, { useState } from 'react';
import {
  Bike,
  Coffee,
  Footprints,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Utensils,
  Users,
  X
} from 'lucide-react';

export interface AgencyEncounterOption {
  id: string;
  label: string;
  reaction: string;
  vibeTag: string;
  icon?: 'greet' | 'walk' | 'phone' | 'food' | 'bike';
}

export interface AgencyEncounter {
  id: string;
  badge: string;
  prompt: string;
  subtext?: string;
  icon: 'drink' | 'breakfast' | 'director' | 'security' | 'huddle' | 'lunch' | 'slack' | 'chowdeck';
  options: AgencyEncounterOption[];
}

export const WELCOME_RECEPTION_EVENT: AgencyEncounter = {
  id: 'welcome_reception',
  badge: 'Front Desk · Arrival',
  prompt: 'Welcome in!',
  subtext: "You're stepping past Reception on your way to your Business Unit.",
  icon: 'director',
  options: [
    {
      id: 'greet_receptionist',
      label: 'Greet the receptionist',
      icon: 'greet',
      reaction: 'Sade (Reception): "Morning! Looking sharp today — head on to your seat!"',
      vibeTag: '+Rapport'
    },
    {
      id: 'mind_business',
      label: 'Mind your business',
      icon: 'walk',
      reaction: 'Headphones on, eyes forward — straight to your Business Unit desk.',
      vibeTag: '+Focus'
    }
  ]
};

export const BREAKFAST_EVENT: AgencyEncounter = {
  id: 'breakfast_choice',
  badge: 'Morning Fuel',
  prompt: 'Have my breakfast now or later?',
  subtext: 'Client stand-up starts soon at your Business Unit.',
  icon: 'breakfast',
  options: [
    {
      id: 'now',
      label: 'Have my breakfast now',
      icon: 'food',
      reaction: 'Plate served at your desk — fuelling up cleanly before the rush!',
      vibeTag: '+Stamina'
    },
    {
      id: 'later',
      label: 'Have it later',
      icon: 'walk',
      reaction: 'Set aside for mid-morning — staying locked in!',
      vibeTag: '+Hustle'
    }
  ]
};

export const CD_PASSING_EVENT: AgencyEncounter = {
  id: 'cd_passing',
  badge: 'Creative Floor',
  prompt: 'The Creative Director is walking past your desk.',
  subtext: 'He just glanced your way carrying two campaign pitch boards.',
  icon: 'director',
  options: [
    {
      id: 'greet',
      label: 'Greet him properly',
      icon: 'greet',
      reaction: '"Morning! Sharp energy today — catch you at the afternoon review."',
      vibeTag: '+Rapport'
    },
    {
      id: 'busy',
      label: 'Form busy',
      icon: 'walk',
      reaction: 'You lock onto your monitor typing furiously. He smirks: "Look at the focus."',
      vibeTag: '+Stealth'
    }
  ]
};

export const BU_BRAINSTORM_EVENT: AgencyEncounter = {
  id: 'bu_brainstorm',
  badge: 'Business Unit Alert',
  prompt: 'Your BU just called for a brainstorm',
  subtext: 'Jump in to pitch fresh ideas and earn a ₦5,000 contribution bonus.',
  icon: 'slack',
  options: [
    {
      id: 'join',
      label: 'Join',
      icon: 'greet',
      reaction: 'Sharp ideas dropped! +₦5,000 credited to your wallet for joining the brainstorm.',
      vibeTag: '+₦5,000'
    },
    {
      id: 'ignore',
      label: 'Ignore',
      icon: 'walk',
      reaction: 'Skipped this huddle to stay heads-down on your current task.',
      vibeTag: '+Focus'
    }
  ]
};

export const BU_BRAINSTORM_REMINDER_EVENT: AgencyEncounter = {
  id: 'bu_brainstorm_reminder',
  badge: 'Brainstorm Reminder · 3m Follow-Up',
  prompt: 'Reminder: Your BU brainstorm session is still live!',
  subtext: 'Your team is still pitching ideas — join now to contribute and earn +₦5,000.',
  icon: 'slack',
  options: [
    {
      id: 'join',
      label: 'Join Now',
      icon: 'greet',
      reaction: 'Sharp ideas dropped! +₦5,000 credited to your wallet for joining the brainstorm.',
      vibeTag: '+₦5,000'
    },
    {
      id: 'ignore',
      label: 'Ignore',
      icon: 'walk',
      reaction: 'Staying at your desk for now.',
      vibeTag: '+Focus'
    }
  ]
};

export const LUNCH_TIME_EVENT: AgencyEncounter = {
  id: 'lunch_time',
  badge: 'Lunch Time · 1:00 PM – 2:00 PM',
  prompt: 'Lunch time',
  subtext: 'Half the agency is taking a midday food break right now.',
  icon: 'lunch',
  options: [
    {
      id: 'order_chowdeck',
      label: 'Order from Chowdeck',
      icon: 'phone',
      reaction: 'Placing your Chowdeck order on your phone — rider will arrive in 2–3 mins!',
      vibeTag: 'Chowdeck'
    },
    {
      id: 'brought_food',
      label: 'I brought food',
      icon: 'food',
      reaction: 'Home-cooked meal unpacked right on your table — smart savings!',
      vibeTag: '+Savings'
    }
  ]
};

export const CHOWDECK_ARRIVED_EVENT: AgencyEncounter = {
  id: 'chowdeck_arrived',
  badge: 'Chowdeck Delivery',
  prompt: 'Your order is here',
  subtext: 'Your Chowdeck rider just pulled up outside the X3M front gate.',
  icon: 'chowdeck',
  options: [
    {
      id: 'go_pickup',
      label: 'Pick up my meal now',
      icon: 'bike',
      reaction: 'Heading out to the gate to meet the Chowdeck rider!',
      vibeTag: 'Pick Up'
    },
    {
      id: 'im_coming',
      label: "I'm coming",
      icon: 'walk',
      reaction: 'Chowdeck rider got your message and is waiting outside the gate.',
      vibeTag: 'Waiting'
    }
  ]
};

export const LEAD_ALIGNMENT_CHAT_EVENT: AgencyEncounter = {
  id: 'lead_alignment_chat',
  badge: 'BU Lead Check-In',
  prompt: 'Go have some alignment chat with my lead',
  subtext: 'Sync up briefly with your Business Unit lead on today\'s deliverables.',
  icon: 'huddle',
  options: [
    {
      id: 'go_chat',
      label: 'Go for alignment chat',
      icon: 'greet',
      reaction: 'Heading over to sync with your BU lead!',
      vibeTag: '+Aligned'
    },
    {
      id: 'skip_chat',
      label: 'Stay at my desk',
      icon: 'walk',
      reaction: 'Keeping your current momentum — you can sync later.',
      vibeTag: '+Focus'
    }
  ]
};

export const BU_ALIGNMENT_EVENT: AgencyEncounter = {
  id: 'bu_alignment',
  badge: 'BU Morning Alignment · 10:00 AM',
  prompt: 'Brainstorming session is on now',
  subtext: 'Your 10:00 AM Business Unit alignment & brainstorming session is live (+₦5,000 join / -₦5,000 ignore).',
  icon: 'huddle',
  options: [
    {
      id: 'attend',
      label: 'Join now (+₦5,000)',
      icon: 'greet',
      reaction: 'Great showing at BU Morning Alignment! +₦5,000 credited to your wallet.',
      vibeTag: '+₦5,000'
    },
    {
      id: 'miss',
      label: 'Ignore (-₦5,000)',
      icon: 'walk',
      reaction: 'Ignored BU Morning Alignment — ₦5,000 deducted. 3 consecutive misses trigger an HR Query!',
      vibeTag: '-₦5,000'
    }
  ]
};

export const WORK_REVIEW_LEAD_EVENT: AgencyEncounter = {
  id: 'work_review_lead',
  badge: 'Creative Review',
  prompt: 'Go review work with my lead',
  subtext: 'Your BU lead is free to glance through your work right now.',
  icon: 'director',
  options: [
    {
      id: 'review_now',
      label: 'Go for review now',
      icon: 'greet',
      reaction: 'Walking over to your BU lead for a quick work review!',
      vibeTag: '+Craft'
    },
    {
      id: 'review_later',
      label: 'Go later',
      icon: 'walk',
      reaction: 'Polish a few more slides first — review pushed to later.',
      vibeTag: '+Polish'
    }
  ]
};

export const CEO_WALKBY_EVENT: AgencyEncounter = {
  id: 'ceo_walkby',
  badge: 'CEO Floor Walk · Steve Babaeko',
  prompt: 'Steve Babaeko: "Hey! How\'s the creative energy today?"',
  subtext: 'The CEO just walked right past you with a warm smile.',
  icon: 'director',
  options: [
    {
      id: 'respond_ceo',
      label: 'Respond to Steve',
      icon: 'greet',
      reaction: 'Steve Babaeko: "Love that X3M spirit — keep pushing bold African ideas!"',
      vibeTag: '+Executive'
    },
    {
      id: 'stay_busy',
      label: 'Continue working (busy)',
      icon: 'walk',
      reaction: 'Steve nods approvingly as you stay locked in: "Deep work mode — respect!"',
      vibeTag: '+Focus'
    }
  ]
};

export const TGIT_EVENT: AgencyEncounter = {
  id: 'tgit_thursday',
  badge: 'TGIT · Thursday 4:30 PM',
  prompt: "TGIT (Thank God It's Thursday)!",
  subtext: 'Everyone is gathering at the center of the office to unwind & connect (+₦5,000 / -₦5,000).',
  icon: 'huddle',
  options: [
    {
      id: 'attend_tgit',
      label: 'Attend (+₦5,000)',
      icon: 'greet',
      reaction: 'TGIT is live at the center hub! +₦5,000 credited — enjoy the agency vibes!',
      vibeTag: '+₦5,000'
    },
    {
      id: 'skip_tgit',
      label: "No, I'm busy (-₦5,000)",
      icon: 'walk',
      reaction: 'Skipped TGIT — ₦5,000 deducted. Missing 3 in a row triggers an HR Query!',
      vibeTag: '-₦5,000'
    }
  ]
};

export const GET_BACK_TO_WORK_EVENT: AgencyEncounter = {
  id: 'get_back_to_work',
  badge: 'BU Alignment Complete',
  prompt: 'Get back to work',
  subtext: 'Alignment wrapped up cleanly — head back to your desk and execute!',
  icon: 'huddle',
  options: [
    {
      id: 'return_seat',
      label: 'Get back to work',
      icon: 'walk',
      reaction: 'Heading back to your assigned seat — ready to execute!',
      vibeTag: '+Aligned'
    }
  ]
};

export const DRY_RUN_BRANDS = ['FCMB', 'Knorr', 'Close Up', 'DStv', 'Macallan', 'Razzl'] as const;
export const DRY_RUN_FORMATS = ['presentation', 'pitch'] as const;

let lastDryRunBrandIdx = -1;

export function createDryRunEvent(): {
  event: AgencyEncounter;
  brand: string;
  sessionKind: 'presentation' | 'pitch';
} {
  let bIdx = Math.floor(Math.random() * DRY_RUN_BRANDS.length);
  if (DRY_RUN_BRANDS.length > 1 && bIdx === lastDryRunBrandIdx) {
    bIdx = (bIdx + 1 + Math.floor(Math.random() * (DRY_RUN_BRANDS.length - 1))) % DRY_RUN_BRANDS.length;
  }
  lastDryRunBrandIdx = bIdx;
  const brand = DRY_RUN_BRANDS[bIdx];
  const sessionKind = DRY_RUN_FORMATS[Math.floor(Math.random() * DRY_RUN_FORMATS.length)];

  return {
    brand,
    sessionKind,
    event: {
      id: 'dry_run_cd',
      badge: 'Shola CD · Dry Run',
      prompt: `Shola CD calls for dry run for ${brand} ${sessionKind}`,
      subtext: `Gather with your BU team in your Business Unit for the ${brand} ${sessionKind} dry run.`,
      icon: 'director',
      options: [
        {
          id: 'go_dry_run',
          label: 'Go for dry run now',
          icon: 'greet',
          reaction: `Heading to your BU for the ${brand} ${sessionKind} dry run!`,
          vibeTag: '+Pitch Craft'
        },
        {
          id: 'later',
          label: 'Not now',
          icon: 'walk',
          reaction: 'Wrapping up a quick edit before joining.',
          vibeTag: 'Later'
        }
      ]
    }
  };
}

export function isCharacterAnchoredEvent(eventId: string): boolean {
  return (
    eventId === 'breakfast_choice' ||
    eventId === 'lunch_time' ||
    eventId === 'get_back_to_work' ||
    eventId === 'dry_run_cd'
  );
}

function EncounterIcon({ kind }: { kind: AgencyEncounter['icon'] }) {
  switch (kind) {
    case 'drink':
      return <Coffee className="w-4 h-4 text-amber-400" />;
    case 'breakfast':
    case 'lunch':
      return <Utensils className="w-4 h-4 text-amber-400" />;
    case 'director':
    case 'huddle':
      return <Users className="w-4 h-4 text-rose-400" />;
    case 'security':
      return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
    case 'chowdeck':
      return <Bike className="w-4 h-4 text-emerald-400" />;
    default:
      return <MessageSquare className="w-4 h-4 text-sky-400" />;
  }
}

function OptionIcon({ icon }: { icon?: AgencyEncounterOption['icon'] }) {
  switch (icon) {
    case 'greet':
      return <Users className="w-4 h-4 text-rose-300 shrink-0" />;
    case 'walk':
      return <Footprints className="w-4 h-4 text-sky-300 shrink-0" />;
    case 'phone':
      return <Smartphone className="w-4 h-4 text-emerald-300 shrink-0" />;
    case 'food':
      return <Utensils className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'bike':
      return <Bike className="w-4 h-4 text-emerald-300 shrink-0" />;
    default:
      return null;
  }
}

export function AgencyDailyEncounters({
  activeEvent,
  onOptionSelected,
  onDismiss
}: {
  activeEvent: AgencyEncounter | null;
  onOptionSelected?: (encounterId: string, optionId: string) => void;
  onDismiss?: () => void;
}) {
  const [feedback, setFeedback] = useState<{ label: string; reaction: string; vibeTag: string } | null>(null);

  const handleSelectOption = (option: AgencyEncounterOption) => {
    if (!activeEvent) return;
    const encId = activeEvent.id;
    setFeedback({ label: option.label, reaction: option.reaction, vibeTag: option.vibeTag });
    onOptionSelected?.(encId, option.id);

    setTimeout(() => {
      setFeedback(null);
    }, 3400);
  };

  return (
    <>
      {activeEvent && !feedback && (
        <div
          role="dialog"
          aria-label={activeEvent.prompt}
          className="pointer-events-auto fixed bottom-[4.75rem] md:bottom-20 left-3 right-3 sm:left-5 sm:right-auto z-30 sm:w-full max-w-sm rounded-2xl bg-[#131722]/94 backdrop-blur-xl border border-white/15 shadow-elevation-5 overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-300"
        >
          <div className="h-1 w-full bg-brand-gradient-primary" />
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <EncounterIcon kind={activeEvent.icon} />
                </div>
                <span className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-400">
                  {activeEvent.badge}
                </span>
              </div>
              {activeEvent.id !== 'chowdeck_arrived' &&
                activeEvent.id !== 'bu_alignment' &&
                activeEvent.id !== 'tgit_thursday' && (
                <button
                  type="button"
                  onClick={() => onDismiss?.()}
                  aria-label="Close prompt"
                  className="text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <h3 className="mt-2.5 text-sm font-display font-bold text-white leading-snug">
              {activeEvent.prompt}
            </h3>
            {activeEvent.subtext && (
              <p className="mt-1 text-xs font-body text-white/65">
                {activeEvent.subtext}
              </p>
            )}

            <div
              className={`mt-3 grid gap-2 ${
                activeEvent.options.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {activeEvent.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className="px-3 py-2.5 rounded-xl bg-white/[0.08] hover:bg-brand-gradient-primary border border-white/15 hover:border-transparent text-left text-xs font-display font-semibold text-white transition-all cursor-pointer shadow-sm hover:shadow-elevation-2 flex items-center justify-center sm:justify-start gap-2"
                >
                  <OptionIcon icon={opt.icon} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div className="pointer-events-auto fixed bottom-[4.75rem] md:bottom-20 left-3 right-3 sm:left-5 sm:right-auto z-30 max-w-sm rounded-2xl bg-[#131722]/95 backdrop-blur-xl border border-amber-400/35 px-4 py-3 shadow-elevation-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-display font-bold text-white">{feedback.label}</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold">
              {feedback.vibeTag}
            </span>
          </div>
          <p className="mt-1 text-xs font-body text-white/80 leading-relaxed">
            {feedback.reaction}
          </p>
        </div>
      )}
    </>
  );
}

/**
 * Compact floating pop-up anchored directly above the player character in 3D space
 * (used for Breakfast, Lunch, and Get Back to Work prompts).
 */
export function FloatingCharacterEventCard({
  event,
  onSelect,
  onDismiss
}: {
  event: AgencyEncounter;
  onSelect: (encounterId: string, optionId: string) => void;
  onDismiss?: () => void;
}) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto -translate-y-1/2 flex flex-col items-center select-none animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="w-72 sm:w-80 rounded-2xl bg-[#131722]/94 backdrop-blur-xl border border-white/20 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-brand-gradient-primary" />
        <div className="p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <EncounterIcon kind={event.icon} />
              <span className="text-[9px] font-display font-bold uppercase tracking-wider text-amber-400">
                {event.badge}
              </span>
            </div>
            {event.id !== 'get_back_to_work' && (
              <button
                type="button"
                onClick={() => onDismiss?.()}
                aria-label="Close prompt"
                className="text-white/45 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="mt-1.5 text-xs font-display font-bold text-white leading-snug">
            {event.prompt}
          </div>
          <div
            className={`mt-2.5 grid gap-1.5 ${
              event.options.length === 1 || event.options.some((o) => o.label.length > 15)
                ? 'grid-cols-1'
                : 'grid-cols-2'
            }`}
          >
            {event.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(event.id, opt.id)}
                className="px-2.5 py-2 rounded-xl bg-white/[0.09] hover:bg-brand-gradient-primary border border-white/15 hover:border-transparent text-[11px] font-display font-semibold text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <OptionIcon icon={opt.icon} />
                <span className="whitespace-normal text-center leading-tight">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="w-2.5 h-2.5 -mt-1.5 rotate-45 bg-[#131722]/94 border-r border-b border-white/20" />
    </div>
  );
}
