'use client';

import React, { useState } from 'react';
import { Brain, ChevronDown, ChevronUp, Heart, MessageCircle, Sparkles, Zap } from 'lucide-react';

export interface PlayerAttributes {
  energy: number;
  creativity: number;
  criticalThinking: number;
  communication: number;
  mentalHealth: number;
}

export const DEFAULT_PLAYER_ATTRIBUTES: PlayerAttributes = {
  energy: 88,
  creativity: 74,
  criticalThinking: 70,
  communication: 72,
  mentalHealth: 82
};

interface StatMeta {
  key: keyof Omit<PlayerAttributes, 'energy'>;
  label: string;
  shortLabel: string;
  barClass: string;
  iconClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CORE_STATS: StatMeta[] = [
  {
    key: 'creativity',
    label: 'Creativity',
    shortLabel: 'CRT',
    barClass: 'from-rose-500 to-amber-400',
    iconClass: 'text-rose-400',
    icon: Sparkles
  },
  {
    key: 'criticalThinking',
    label: 'Critical Thinking',
    shortLabel: 'THK',
    barClass: 'from-sky-400 to-indigo-400',
    iconClass: 'text-sky-400',
    icon: Brain
  },
  {
    key: 'communication',
    label: 'Communication',
    shortLabel: 'COM',
    barClass: 'from-amber-400 to-yellow-300',
    iconClass: 'text-amber-300',
    icon: MessageCircle
  },
  {
    key: 'mentalHealth',
    label: 'Mental Health',
    shortLabel: 'MNT',
    barClass: 'from-emerald-400 to-teal-300',
    iconClass: 'text-emerald-400',
    icon: Heart
  }
];

function energyColorClass(val: number): string {
  if (val >= 65) return 'from-emerald-400 to-lime-300';
  if (val >= 35) return 'from-amber-400 to-yellow-300';
  return 'from-rose-600 to-orange-500';
}

/**
 * Compact dark-glass Player Energy & Core Attributes HUD positioned cleanly
 * on the left side right underneath the X3M Ideas logo / identity bar.
 */
export function PlayerAttributesHUD({ attributes }: { attributes: PlayerAttributes }) {
  // Desktop starts expanded; users can collapse to a sleek 1-line Energy pill anytime
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="pointer-events-auto w-56 sm:w-60 rounded-2xl bg-[#11151E]/86 backdrop-blur-xl border border-white/15 shadow-elevation-3 overflow-hidden transition-all">
      {/* Top Energy Bar Row (Always visible + toggle button) */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label="Toggle player attributes panel"
        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
      >
        <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center shrink-0">
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[10px] font-display font-bold leading-none mb-1">
            <span className="uppercase tracking-wider text-white/85">Energy</span>
            <span className="tabular-nums text-emerald-300">{Math.round(attributes.energy)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              style={{ width: `${Math.max(4, Math.min(100, attributes.energy))}%` }}
              className={`h-full rounded-full bg-gradient-to-r ${energyColorClass(attributes.energy)} transition-all duration-500`}
            />
          </div>
        </div>
        <span className="text-white/50 shrink-0">
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {/* Expandable 4 Core Attributes (Creativity, Critical Thinking, Communication, Mental Health) */}
      {expanded && (
        <div className="px-3 pb-2.5 pt-1 border-t border-white/10 space-y-1.5">
          {CORE_STATS.map((stat) => {
            const Icon = stat.icon;
            const val = Math.round(Math.max(0, Math.min(100, attributes[stat.key])));
            return (
              <div key={stat.key} className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] leading-none">
                  <span className="inline-flex items-center gap-1.5 font-display font-semibold text-white/80">
                    <Icon className={`w-3 h-3 ${stat.iconClass} shrink-0`} />
                    <span>{stat.label}</span>
                  </span>
                  <span className="font-display font-bold tabular-nums text-white/75">{val}</span>
                </div>
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, val)}%` }}
                    className={`h-full rounded-full bg-gradient-to-r ${stat.barClass} transition-all duration-500`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
