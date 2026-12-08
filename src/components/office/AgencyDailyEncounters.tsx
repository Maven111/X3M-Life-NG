'use client';

import React, { useEffect, useState } from 'react';
import { Coffee, Sparkles, Utensils, Users, MessageSquare, ShieldCheck, X } from 'lucide-react';

export interface AgencyEncounterOption {
  id: string;
  label: string;
  reaction: string;
  vibeTag: string;
}

export interface AgencyEncounter {
  id: string;
  badge: string;
  prompt: string;
  subtext?: string;
  icon: 'drink' | 'breakfast' | 'director' | 'security' | 'huddle' | 'lunch' | 'slack';
  options: AgencyEncounterOption[];
}

export const AGENCY_DAILY_ENCOUNTERS: AgencyEncounter[] = [
  {
    id: 'morning_drink',
    badge: 'Studio Barista · 9:05 AM',
    prompt: 'Welcome in! What would you like to have?',
    subtext: 'Pick a morning drink from the central agency island.',
    icon: 'drink',
    options: [
      { id: 'coffee', label: 'Coffee', reaction: 'Double-shot Lagos espresso poured. Pitch brain is awake!', vibeTag: '+Focus' },
      { id: 'tea', label: 'Tea', reaction: 'Warm spiced tea in your X3M mug — calm and steady.', vibeTag: '+Calm' },
      { id: 'water', label: 'Water', reaction: 'Chilled bottle of water grabbed. Stay hydrated!', vibeTag: '+Fresh' },
      { id: 'juice', label: 'Juice', reaction: 'Cold pineapple-ginger juice secured. Sweet morning energy!', vibeTag: '+Energy' }
    ]
  },
  {
    id: 'breakfast_choice',
    badge: 'Morning Fuel · 9:15 AM',
    prompt: 'Have my breakfast now or later?',
    subtext: 'Client stand-up starts soon at your Business Unit.',
    icon: 'breakfast',
    options: [
      { id: 'now', label: 'Have my breakfast now', reaction: 'Fuelled up cleanly before the morning rush hits.', vibeTag: '+Stamina' },
      { id: 'later', label: 'Have it later', reaction: 'Set aside for mid-morning — straight to your desk!', vibeTag: '+Hustle' }
    ]
  },
  {
    id: 'cd_passing',
    badge: 'Creative Floor · 9:40 AM',
    prompt: 'The Creative Director is walking past your desk.',
    subtext: 'He just glanced in your direction carrying two pitch boards.',
    icon: 'director',
    options: [
      { id: 'greet', label: 'Greet him properly', reaction: '"Morning! Sharp energy today — catch you at the afternoon review."', vibeTag: '+Rapport' },
      { id: 'busy', label: 'Form busy', reaction: 'You lock onto your monitor furiously typing. He smirks: "Look at the focus."', vibeTag: '+Stealth' }
    ]
  },
  {
    id: 'staff_pass_check',
    badge: 'Front Desk · 10:10 AM',
    prompt: 'Reception wants to activate your X3M Staff Pass.',
    subtext: 'Gives you access to the pitch rooms and studio printers.',
    icon: 'security',
    options: [
      { id: 'chat', label: 'Tap pass & chat briefly', reaction: 'Reception gives you the inside scoop on Friday TGIT.', vibeTag: '+Culture' },
      { id: 'quick', label: 'Quick tap & head back', reaction: 'Activated in 2 seconds — zero time wasted.', vibeTag: '+Speed' }
    ]
  },
  {
    id: 'bu_slack_ping',
    badge: 'BU Channel · 11:00 AM',
    prompt: 'Your Business Unit just pinged #general for bold ideas.',
    subtext: 'How do you jump into the thread?',
    icon: 'slack',
    options: [
      { id: 'riff', label: 'Drop a quick 2-line hook', reaction: 'Three fire emojis from Copy & Brand Strategy right away.', vibeTag: '+Cred' },
      { id: 'observe', label: 'Read the full brief first', reaction: 'Smart move — you spotted the core audience insight nobody noticed.', vibeTag: '+Clarity' }
    ]
  },
  {
    id: 'pitch_huddle',
    badge: 'Brainstorm Island · 12:15 PM',
    prompt: 'Teammates are debating a headline direction at the round table.',
    subtext: 'A fintech pitch goes live tomorrow morning.',
    icon: 'huddle',
    options: [
      { id: 'pitch_bold', label: 'Back the bold Lagos angle', reaction: '"Now THAT sounds like X3M!" — team locks it onto the board.', vibeTag: '+Bold' },
      { id: 'polish', label: 'Refine the insight flow', reaction: 'Sharp edit! Everything clicks together for the slide deck.', vibeTag: '+Craft' }
    ]
  },
  {
    id: 'lunch_run',
    badge: 'Agency Kitchen · 1:15 PM',
    prompt: 'BU lunch order is going out — Jollof & grilled chicken or Amala?',
    subtext: 'Half the creative floor is deciding right now.',
    icon: 'lunch',
    options: [
      { id: 'jollof', label: 'Order Smokey Jollof', reaction: 'Classic agency lunch fuel. Ready for the 3 PM review!', vibeTag: '+Mood' },
      { id: 'home', label: 'Eat food from home', reaction: 'Wallet stays untouched — smart savings move!', vibeTag: '+Savings' }
    ]
  }
];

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
    default:
      return <MessageSquare className="w-4 h-4 text-sky-400" />;
  }
}

export function AgencyDailyEncounters({
  ready,
  triggerSignal
}: {
  ready: boolean;
  triggerSignal: number;
}) {
  const [queueIndex, setQueueIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [feedback, setFeedback] = useState<{ label: string; reaction: string; vibeTag: string } | null>(null);
  const [completedCount, setCompletedCount] = useState(0);

  // Trigger initial check-in popup cleanly once character steps in (or hide while walking in)
  useEffect(() => {
    if (!ready) {
      setVisible(false);
      setFeedback(null);
      return;
    }
    const timer = setTimeout(() => {
      setVisible(true);
    }, 650);
    return () => clearTimeout(timer);
  }, [ready, triggerSignal]);

  const currentEncounter = AGENCY_DAILY_ENCOUNTERS[queueIndex % AGENCY_DAILY_ENCOUNTERS.length];

  const handleSelectOption = (option: AgencyEncounterOption) => {
    setFeedback({ label: option.label, reaction: option.reaction, vibeTag: option.vibeTag });
    setCompletedCount((c) => c + 1);
    setVisible(false);

    // Queue next 9-5 agency moment seamlessly after a relaxed pause
    setTimeout(() => {
      setFeedback(null);
      setQueueIndex((i) => i + 1);
      setVisible(true);
    }, 4200);
  };

  return (
    <>
      {/* Interactive 9-5 Agency Moment Card (Little Text Option Cards) */}
      {visible && !feedback && (
        <div
          role="dialog"
          aria-label={currentEncounter.prompt}
          className="pointer-events-auto fixed bottom-[4.5rem] md:bottom-20 left-3 right-3 sm:left-5 sm:right-auto z-30 sm:w-full max-w-sm rounded-2xl bg-[#131722]/92 backdrop-blur-xl border border-white/15 shadow-elevation-5 overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-300"
        >
          <div className="h-1 w-full bg-brand-gradient-primary" />
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <EncounterIcon kind={currentEncounter.icon} />
                </div>
                <span className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-400">
                  {currentEncounter.badge}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setVisible(false)}
                aria-label="Close prompt"
                className="text-white/50 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="mt-2.5 text-sm font-display font-bold text-white leading-snug">
              {currentEncounter.prompt}
            </h3>
            {currentEncounter.subtext && (
              <p className="mt-1 text-xs font-body text-white/65">
                {currentEncounter.subtext}
              </p>
            )}

            {/* Little Interactive Choice Cards */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {currentEncounter.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className="px-3 py-2.5 rounded-xl bg-white/[0.07] hover:bg-brand-gradient-primary border border-white/15 hover:border-transparent text-left text-xs font-display font-semibold text-white transition-all cursor-pointer shadow-sm hover:shadow-elevation-2"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reaction Pill after picking an option */}
      {feedback && (
        <div className="pointer-events-auto fixed bottom-[4.5rem] md:bottom-20 left-3 right-3 sm:left-5 sm:right-auto z-30 max-w-sm rounded-2xl bg-[#131722]/95 backdrop-blur-xl border border-amber-400/35 px-4 py-3 shadow-elevation-4 animate-in fade-in duration-200">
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

      {/* Quiet Re-trigger Pill when dismissed */}
      {!visible && !feedback && ready && (
        <button
          type="button"
          onClick={() => {
            setQueueIndex((i) => i + 1);
            setVisible(true);
          }}
          className="pointer-events-auto fixed bottom-[4.5rem] md:bottom-20 left-3 sm:left-5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#131722]/85 hover:bg-[#1E2433] backdrop-blur-md border border-white/15 text-[11px] font-display font-semibold text-white/85 transition-all cursor-pointer shadow-elevation-2"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>9–5 Moment{completedCount > 0 ? ` (${completedCount})` : ''}</span>
        </button>
      )}
    </>
  );
}

