'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  BatteryLow,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Home,
  Send,
  Sparkles,
  X
} from 'lucide-react';
import { Badge } from '@/components/ui';

export type WeekendWorkStatus = 'none' | 'pending' | 'working' | 'out_of_office' | 'voluntary_weekend';

export interface SystemBriefItem {
  id: string;
  client: string;
  title: string;
  category: 'Brief' | 'Pitch' | 'Campaign';
  urgency: 'Urgent Weekend' | 'Priority' | 'Standard';
  description: string;
  status: 'pending' | 'submitted';
  score?: number;
  feedback?: string;
}

export function buildDefaultPendingBriefs(unitCode: string, trackName?: string): SystemBriefItem[] {
  const track = trackName || 'Creative';
  return [
    {
      id: 'brief_weekend_urgent',
      client: 'FCMB',
      title: 'Weekend Digital Campaign Turnaround',
      category: 'Campaign',
      urgency: 'Urgent Weekend',
      description: `Client request needs to go out before Monday morning. Draft your ${track} angle and key deliverable outline for ${unitCode}'s rapid weekend rollout.`,
      status: 'pending'
    },
    {
      id: 'brief_knorr_pitch',
      client: 'Knorr Nigeria',
      title: 'Q4 Festive Kitchen Pitch Concept',
      category: 'Pitch',
      urgency: 'Priority',
      description:
        'Develop a bold, culturally resonant hook for Nigerian family meals that translates cleanly across OOH, TVC, and social reels.',
      status: 'pending'
    },
    {
      id: 'brief_dstv_brief',
      client: 'DStv',
      title: 'Matchday & Africa Magic Engagement Brief',
      category: 'Brief',
      urgency: 'Standard',
      description:
        'Propose a high-energy weekend viewer engagement concept linking live football banter and Sunday prime-time drama.',
      status: 'pending'
    }
  ];
}

interface WeekendWorkModalProps {
  dayName: string;
  leadName: string;
  leadRole: string;
  unitCode: string;
  onAgree: () => void;
  onRefuse: () => void;
}

/**
 * Top-of-screen modal shown when resuming work on a weekend (Saturday / Sunday).
 */
export function WeekendWorkModal({
  dayName,
  leadName,
  leadRole,
  unitCode,
  onAgree,
  onRefuse
}: WeekendWorkModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Weekend Client Request Notice"
      className="fixed top-20 sm:top-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-1.5rem)] max-w-xl animate-in fade-in slide-in-from-top-4 duration-300"
    >
      <div className="rounded-2xl bg-[#11151E]/95 backdrop-blur-xl border border-amber-400/45 shadow-[0_18px_50px_rgba(0,0,0,0.55)] overflow-hidden text-white">
        {/* Urgent Header Strip */}
        <div className="px-4 sm:px-5 py-2.5 bg-gradient-to-r from-amber-500/20 via-brand-red/20 to-amber-500/15 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
            </span>
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-amber-300 truncate">
              Weekend Work Notice · {dayName}
            </span>
          </div>
          <Badge variant="warning" size="sm">
            {unitCode} Urgent Request
          </Badge>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-sm sm:text-base font-display font-bold text-white leading-snug">
              Client request needs to go out, the lead has called for a weekend work to meet up with time.
            </p>
            <p className="text-xs text-white/70 font-body mt-1.5 leading-relaxed">
              <span className="text-white/90 font-semibold">{leadName}</span> ({leadRole}) is
              calling the team into the office to deliver an urgent client brief, pitch, or campaign
              request.
            </p>
          </div>

          {/* Choice Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onAgree}
              className="group text-left p-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 hover:border-emerald-300 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-display font-bold text-emerald-300">
                  Agree to Come In
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/40">
                  +₦20,000
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-200/85 font-body">
                <BatteryLow className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Heavy energy drain (-35 Energy)</span>
              </div>
            </button>

            <button
              type="button"
              onClick={onRefuse}
              className="group text-left p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 hover:border-rose-400/50 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-display font-bold text-rose-300">
                  Decline Weekend Work
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/40">
                  -₦10,000
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-sky-200/85 font-body">
                <BatteryCharging className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>Out of office · Rest (+35 Energy)</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface WeekendOutOfOfficeBannerProps {
  dayName: string;
  pendingCount: number;
  onOpenBriefs: () => void;
}

/**
 * Shown when the player declines weekend work and their character is out of the office.
 * Allows them to still attend to pending briefs in the system while resting.
 */
export function WeekendOutOfOfficeBanner({
  dayName,
  pendingCount,
  onOpenBriefs
}: WeekendOutOfOfficeBannerProps) {
  return (
    <div className="fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-1.5rem)] max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="rounded-2xl bg-[#11151E]/92 backdrop-blur-xl border border-sky-400/35 shadow-elevation-5 p-4 text-white">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
            <Home className="w-5 h-5 text-sky-300" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-display font-bold text-white">
                Out of Office · {dayName} Rest
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                +35 Energy
              </span>
            </div>
            <p className="text-xs text-white/70 font-body mt-1 leading-relaxed">
              Your character is resting outside the office for the weekend (-₦10,000 deduction). You
              can still attend to your pending briefs in the system.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenBriefs}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white text-xs font-display font-bold transition-colors cursor-pointer shadow-elevation-2"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>
                  Attend to Pending Briefs{pendingCount > 0 ? ` (${pendingCount})` : ''}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PendingBriefsModalProps {
  briefs: SystemBriefItem[];
  careerTrack: string;
  onClose: () => void;
  onSubmitBrief: (briefId: string, submissionText: string) => Promise<void>;
}

/**
 * Interactive Pending Briefs System Modal — usable anytime from Agency Hub or while Out of Office on weekends.
 */
export function PendingBriefsModal({
  briefs,
  careerTrack,
  onClose,
  onSubmitBrief
}: PendingBriefsModalProps) {
  const [selectedId, setSelectedId] = useState<string>(briefs[0]?.id ?? '');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selected = briefs.find((b) => b.id === selectedId) ?? briefs[0] ?? null;
  const currentDraft = selected ? drafts[selected.id] ?? '' : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || submitting) return;
    if (currentDraft.trim().length < 15) {
      setErrorMsg('Please write at least 15 characters for your brief response.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmitBrief(selected.id, currentDraft.trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pending Client Briefs"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-surface text-foreground border border-outline-variant/60 shadow-elevation-5 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-outline-variant/50 bg-surface-container-low flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-red/15 border border-brand-red/30 flex items-center justify-center">
              <Briefcase className="w-4 h-4 text-brand-red" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-display font-extrabold text-foreground">
                Pending Client Briefs
              </h2>
              <p className="text-[11px] text-surface-foreground/65 font-body">
                {careerTrack} · Attend to urgent briefs, pitches & campaign requests
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pending Briefs"
            className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Brief List */}
          <div className="md:col-span-2 space-y-2">
            {briefs.map((item) => {
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setErrorMsg(null);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary/10 border-primary/50 shadow-elevation-1'
                      : 'bg-surface-container-low border-outline-variant/40 hover:bg-surface-container'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-[10px] font-display font-bold uppercase tracking-wider text-brand-red">
                      {item.client} · {item.category}
                    </span>
                    {item.status === 'submitted' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs font-bold font-heading text-foreground leading-snug">
                    {item.title}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Badge
                      variant={
                        item.status === 'submitted'
                          ? 'success'
                          : item.urgency === 'Urgent Weekend'
                          ? 'warning'
                          : 'default'
                      }
                      size="sm"
                    >
                      {item.status === 'submitted' ? 'Submitted' : item.urgency}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Brief Workspace */}
          {selected && (
            <div className="md:col-span-3 rounded-xl bg-surface-container-low border border-outline-variant/50 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-brand-red">
                    {selected.client} · {selected.category}
                  </span>
                  <Badge
                    variant={selected.status === 'submitted' ? 'success' : 'warning'}
                    size="sm"
                  >
                    {selected.status === 'submitted' ? 'Completed' : selected.urgency}
                  </Badge>
                </div>
                <h3 className="text-sm sm:text-base font-display font-bold text-foreground">
                  {selected.title}
                </h3>
                <p className="text-xs text-surface-foreground/75 font-body leading-relaxed">
                  {selected.description}
                </p>
              </div>

              {selected.status === 'submitted' ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      Brief Submitted
                      {typeof selected.score === 'number' ? ` · Score: ${selected.score}/100` : ''}
                    </span>
                  </div>
                  {selected.feedback && (
                    <p className="text-xs text-surface-foreground/80 font-body leading-relaxed">
                      {selected.feedback}
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-2.5">
                  <label className="block text-[11px] font-heading font-semibold uppercase tracking-wider text-surface-foreground/70">
                    Your Brief Deliverable / Concept
                  </label>
                  <textarea
                    rows={4}
                    value={currentDraft}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [selected.id]: e.target.value }))
                    }
                    placeholder="Write your campaign idea, headline hook, strategic insight, or visual direction..."
                    className="w-full rounded-xl bg-surface border border-outline-variant/60 px-3 py-2.5 text-xs font-body text-foreground placeholder:text-surface-foreground/45 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                  />
                  {errorMsg && (
                    <p className="text-[11px] text-brand-red font-body">{errorMsg}</p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red/90 disabled:opacity-60 text-white text-xs font-display font-bold transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Submitting Brief...' : 'Submit Brief Deliverable'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
