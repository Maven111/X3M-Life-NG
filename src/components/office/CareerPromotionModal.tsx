'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  MessageSquare,
  Sparkles,
  TrendingUp,
  X
} from 'lucide-react';
import { Badge } from '@/components/ui';
import { agencySound } from '@/lib/audio/agencySoundEngine';

export interface CareerEligibilityDTO {
  isEligible: boolean;
  currentLevel: number;
  nextLevel: number | null;
  nextGradeLevel: string | null;
  nextRoleTitle: string | null;
  nextSalaryBand: {
    minSalary: number;
    maxSalary: number;
    currency: string;
  } | null;
  gradeBreakdown?: {
    briefsScore: number;
    briefsWeight: number;
    attendanceScore: number;
    attendanceWeight: number;
    engagementScore: number;
    engagementWeight: number;
    compositeScore: number;
  };
  requirements: {
    performanceScore: {
      current: number;
      required: number;
      met: boolean;
    };
    tenureGameDays: {
      current: number;
      required: number;
      met: boolean;
    };
    mandatoryBriefs?: {
      completed: number;
      required: number;
      met: boolean;
    };
    attendance?: {
      current: number;
      required: number;
      met: boolean;
    };
  };
  summary: string;
}

export interface PromotionResultDTO {
  employee: {
    currentSalary: number;
    jobRole: {
      title: string;
      gradeLevel: string;
    };
  };
  careerHistory: {
    id: string;
    eventType: string;
    roleTitleSnapshot: string;
    unitNameSnapshot: string;
    salarySnapshot: number;
    effectiveGameDay: number;
    notes: string | null;
  };
  approvedSalary: number;
  summary: string;
}

export interface NegotiationRejectedDTO {
  targetRoleTitle: string;
  targetGradeLevel: string;
  declinedOffer: number;
}

interface CareerPromotionModalProps {
  currentRoleTitle: string;
  currentGradeLevel: string;
  currentSalary: number;
  eligibility: CareerEligibilityDTO | null;
  loading: boolean;
  pendingMandatoryBriefsCount?: number;
  attendancePercent?: number;
  onPromoted: (result: PromotionResultDTO) => void;
  onRejected: (info: NegotiationRejectedDTO) => void;
  onClose: () => void;
}

type NegotiationStage = 'ask' | 'first_offer' | 'final_offer';

/**
 * Interactive 2-Round Career Promotion & Salary Negotiation Modal (no pay band shown).
 */
export function CareerPromotionModal({
  currentRoleTitle,
  currentGradeLevel,
  currentSalary,
  eligibility,
  loading,
  pendingMandatoryBriefsCount = 0,
  attendancePercent,
  onPromoted,
  onRejected,
  onClose
}: CareerPromotionModalProps) {
  const [stage, setStage] = useState<NegotiationStage>('ask');
  const [requestedInput, setRequestedInput] = useState<string>(
    String(Math.round(currentSalary * 1.35))
  );
  const [negotiationId, setNegotiationId] = useState<string | null>(null);
  const [firstOffer, setFirstOffer] = useState<number>(0);
  const [finalOffer, setFinalOffer] = useState<number>(0);
  const [hrMessage, setHrMessage] = useState<string>('');
  const [showCounterForm, setShowCounterForm] = useState(false);
  const [counterInput, setCounterInput] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setStage('ask');
    setRequestedInput(String(Math.round(currentSalary * 1.35)));
    setNegotiationId(null);
    setFirstOffer(0);
    setFinalOffer(0);
    setHrMessage('');
    setShowCounterForm(false);
    setCounterInput('');
    setErrorMsg(null);
  }, [currentSalary, eligibility?.nextLevel]);

  const handleInitialAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibility?.isEligible || submitting) return;
    const parsed = Math.round(Number(requestedInput));
    if (!Number.isFinite(parsed) || parsed <= currentSalary) {
      setErrorMsg(
        `Please enter a proposed salary higher than your current ₦${currentSalary.toLocaleString()}/mo.`
      );
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/career/negotiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ round: 'initial', requestedSalary: parsed })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not submit salary request.');
        return;
      }
      agencySound.playPopup();
      setNegotiationId(data.negotiationId);
      setFirstOffer(data.hrOffer);
      setHrMessage(data.message);
      setCounterInput(String(Math.round((data.hrOffer + parsed) / 2)));
      setStage('first_offer');
    } catch {
      setErrorMsg('Network error while contacting HR.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCounterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!negotiationId || submitting) return;
    const parsedCounter = Math.round(Number(counterInput));
    if (!Number.isFinite(parsedCounter) || parsedCounter < firstOffer) {
      setErrorMsg(
        `Your counter-offer cannot be lower than HR's first offer of ₦${firstOffer.toLocaleString()}.`
      );
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/career/negotiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          round: 'counter',
          negotiationId,
          counterSalary: parsedCounter
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not submit counter-offer.');
        return;
      }
      agencySound.playPopup();
      setFinalOffer(data.finalOffer);
      setHrMessage(data.message);
      setShowCounterForm(false);
      setStage('final_offer');
    } catch {
      setErrorMsg('Network error while submitting counter-offer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptOffer = async (agreedAmount: number) => {
    if (!eligibility?.isEligible || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/career/promote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedSalary: agreedAmount,
          fromNegotiation: true
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not finalize promotion.');
        return;
      }
      onPromoted(data as PromotionResultDTO);
    } catch {
      setErrorMsg('Network error while finalizing promotion.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectFinalOffer = async () => {
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await fetch('/api/career/negotiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          round: 'reject',
          negotiationId: negotiationId ?? undefined
        })
      }).catch(() => {});

      agencySound.playPenalty();
      onRejected({
        targetRoleTitle: eligibility?.nextRoleTitle || 'Next Role',
        targetGradeLevel: eligibility?.nextGradeLevel || '',
        declinedOffer: finalOffer
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Career Promotion & Salary Negotiation"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg rounded-2xl bg-surface text-foreground border border-outline-variant/60 shadow-elevation-5 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-outline-variant/50 bg-surface-container-low flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-amber-500" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-display font-extrabold text-foreground">
                Career Promotion &amp; Salary Negotiation
              </h2>
              <p className="text-[11px] text-surface-foreground/65 font-body">
                {currentRoleTitle} ({currentGradeLevel}) · ₦{currentSalary.toLocaleString()}/mo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              agencySound.playClick();
              onClose();
            }}
            aria-label="Close Promotion Modal"
            className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {loading || !eligibility ? (
            <div className="py-8 text-center text-xs text-surface-foreground/70 font-body">
              Evaluating your career progression...
            </div>
          ) : eligibility.nextLevel === null ? (
            <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
              <Award className="w-8 h-8 text-emerald-500 mx-auto" />
              <h3 className="text-sm font-display font-bold text-foreground">
                Maximum Track Level Achieved
              </h3>
              <p className="text-xs text-surface-foreground/75 font-body leading-relaxed">
                {eligibility.summary}
              </p>
            </div>
          ) : !eligibility.isEligible ||
            pendingMandatoryBriefsCount > 0 ||
            (typeof attendancePercent === 'number' && attendancePercent < 75) ||
            (eligibility.requirements.mandatoryBriefs &&
              !eligibility.requirements.mandatoryBriefs.met) ||
            (eligibility.requirements.attendance &&
              !eligibility.requirements.attendance.met) ? (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50">
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-500">
                  Next Target Role
                </div>
                <div className="text-sm font-display font-bold text-foreground mt-0.5">
                  {eligibility.nextRoleTitle} ({eligibility.nextGradeLevel})
                </div>
                <p className="text-xs text-surface-foreground/70 font-body mt-1">
                  {pendingMandatoryBriefsCount > 0
                    ? `You have ${pendingMandatoryBriefsCount} incomplete mandatory brief${pendingMandatoryBriefsCount === 1 ? '' : 's'}. Complete all mandatory briefs for your level before qualifying, regardless of your aggregate score.`
                    : typeof attendancePercent === 'number' && attendancePercent < 75
                    ? `Your attendance is ${attendancePercent}%. At least 75% weekday check-in attendance is required to qualify for promotion.`
                    : eligibility.summary}
                </p>
              </div>

              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles
                        className={`w-4 h-4 ${
                          eligibility.requirements.performanceScore.met
                            ? 'text-emerald-500'
                            : 'text-amber-500'
                        }`}
                      />
                      <div>
                        <div className="text-xs font-bold font-heading text-foreground">
                          Promotion Grade (90–100%)
                        </div>
                        <div className="text-[11px] text-surface-foreground/65 font-body">
                          Composite: {eligibility.requirements.performanceScore.current}% · Target:{' '}
                          {eligibility.requirements.performanceScore.required}%–100%
                        </div>
                      </div>
                    </div>
                    <Badge
                      variant={eligibility.requirements.performanceScore.met ? 'success' : 'warning'}
                      size="sm"
                    >
                      {eligibility.requirements.performanceScore.met ? 'Met' : 'Below 90%'}
                    </Badge>
                  </div>
                  {eligibility.gradeBreakdown && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-outline-variant/30 text-[10px] font-body">
                      <div className="px-2 py-1 rounded-lg bg-surface-container text-center">
                        <div className="text-surface-foreground/60">Briefs (60%)</div>
                        <div className="font-display font-bold text-foreground">
                          {eligibility.gradeBreakdown.briefsScore}%
                        </div>
                      </div>
                      <div className="px-2 py-1 rounded-lg bg-surface-container text-center">
                        <div className="text-surface-foreground/60">Attendance (25%)</div>
                        <div className="font-display font-bold text-foreground">
                          {eligibility.gradeBreakdown.attendanceScore}%
                        </div>
                      </div>
                      <div className="px-2 py-1 rounded-lg bg-surface-container text-center">
                        <div className="text-surface-foreground/60">Engagement (15%)</div>
                        <div className="font-display font-bold text-foreground">
                          {eligibility.gradeBreakdown.engagementScore}%
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Briefcase
                      className={`w-4 h-4 ${
                        pendingMandatoryBriefsCount === 0 &&
                        (eligibility.requirements.mandatoryBriefs?.met ?? true)
                          ? 'text-emerald-500'
                          : 'text-amber-500'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-bold font-heading text-foreground">
                        Mandatory Level Briefs
                      </div>
                      <div className="text-[11px] text-surface-foreground/65 font-body">
                        {pendingMandatoryBriefsCount > 0
                          ? `${pendingMandatoryBriefsCount} incomplete · Required before qualifying`
                          : eligibility.requirements.mandatoryBriefs &&
                            eligibility.requirements.mandatoryBriefs.required > 0
                          ? `${eligibility.requirements.mandatoryBriefs.completed}/${eligibility.requirements.mandatoryBriefs.required} completed`
                          : 'All required briefs for this level completed'}
                      </div>
                    </div>
                  </div>
                  <Badge
                    variant={
                      pendingMandatoryBriefsCount === 0 &&
                      (eligibility.requirements.mandatoryBriefs?.met ?? true)
                        ? 'success'
                        : 'warning'
                    }
                    size="sm"
                  >
                    {pendingMandatoryBriefsCount === 0 &&
                    (eligibility.requirements.mandatoryBriefs?.met ?? true)
                      ? 'Met'
                      : 'Incomplete'}
                  </Badge>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock
                      className={`w-4 h-4 ${
                        eligibility.requirements.tenureGameDays.met
                          ? 'text-emerald-500'
                          : 'text-amber-500'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-bold font-heading text-foreground">
                        Agency Tenure
                      </div>
                      <div className="text-[11px] text-surface-foreground/65 font-body">
                        Current: {eligibility.requirements.tenureGameDays.current}d · Required:{' '}
                        {eligibility.requirements.tenureGameDays.required}d
                      </div>
                    </div>
                  </div>
                  <Badge
                    variant={eligibility.requirements.tenureGameDays.met ? 'success' : 'warning'}
                    size="sm"
                  >
                    {eligibility.requirements.tenureGameDays.met ? 'Met' : 'In Progress'}
                  </Badge>
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        (typeof attendancePercent === 'number'
                          ? attendancePercent >= 75
                          : eligibility.requirements.attendance?.met ?? true)
                          ? 'text-emerald-500'
                          : 'text-amber-500'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-bold font-heading text-foreground">
                        Attendance (Check-In)
                      </div>
                      <div className="text-[11px] text-surface-foreground/65 font-body">
                        Current:{' '}
                        {typeof attendancePercent === 'number'
                          ? attendancePercent
                          : eligibility.requirements.attendance?.current ?? 0}
                        % · Required: 75%
                      </div>
                    </div>
                  </div>
                  <Badge
                    variant={
                      (typeof attendancePercent === 'number'
                        ? attendancePercent >= 75
                        : eligibility.requirements.attendance?.met ?? true)
                        ? 'success'
                        : 'warning'
                    }
                    size="sm"
                  >
                    {(typeof attendancePercent === 'number'
                      ? attendancePercent >= 75
                      : eligibility.requirements.attendance?.met ?? true)
                      ? 'Met'
                      : 'Below 75%'}
                  </Badge>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Green Eligible for Promotion Card (Pay Band intentionally hidden) */}
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35">
                <div className="flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Eligible for Promotion</span>
                </div>
                <div className="text-sm sm:text-base font-display font-extrabold text-foreground mt-0.5">
                  {eligibility.nextRoleTitle} ({eligibility.nextGradeLevel})
                </div>
              </div>

              {/* Stage 1: Initial Player Salary Request */}
              {stage === 'ask' && (
                <form onSubmit={handleInitialAsk} className="space-y-3">
                  <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-2.5">
                    <label className="block text-[11px] font-heading font-semibold uppercase tracking-wider text-surface-foreground/70">
                      What monthly salary would you like to request? (₦)
                    </label>
                    <input
                      type="number"
                      min={currentSalary + 1}
                      step={1000}
                      value={requestedInput}
                      onChange={(e) => setRequestedInput(e.target.value)}
                      placeholder="Enter desired monthly salary in Naira"
                      className="w-full rounded-xl bg-surface border border-outline-variant/60 px-3.5 py-2.5 text-sm font-display font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                    <p className="text-[11px] text-surface-foreground/65 font-body">
                      HR will review your figure and respond with an offer.
                    </p>
                  </div>

                  {errorMsg && <p className="text-xs text-brand-red font-body">{errorMsg}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-xl bg-brand-red hover:bg-brand-red/90 disabled:opacity-60 text-white text-xs font-display font-bold transition-colors cursor-pointer shadow-elevation-2"
                  >
                    {submitting ? 'Submitting to HR...' : 'Submit Salary Request to HR'}
                  </button>
                </form>
              )}

              {/* Stage 2: HR First Offer (20% / 25% / 30% Slashed) -> Accept or 1 Counter-Offer */}
              {stage === 'first_offer' && (
                <div className="space-y-3.5">
                  <div className="p-4 rounded-xl bg-surface-container-low border border-amber-500/35 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-amber-500">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>HR Initial Offer</span>
                    </div>
                    <div className="text-xl sm:text-2xl font-display font-extrabold text-foreground">
                      ₦{firstOffer.toLocaleString()}
                      <span className="text-xs font-body font-normal text-surface-foreground/60">
                        /mo
                      </span>
                    </div>
                    <p className="text-xs text-surface-foreground/75 font-body leading-relaxed">
                      {hrMessage}
                    </p>
                  </div>

                  {showCounterForm ? (
                    <form onSubmit={handleCounterSubmit} className="space-y-2.5">
                      <label className="block text-[11px] font-heading font-semibold uppercase tracking-wider text-surface-foreground/70">
                        Your Counter-Offer (Must be ≥ ₦{firstOffer.toLocaleString()})
                      </label>
                      <input
                        type="number"
                        min={firstOffer}
                        step={1000}
                        value={counterInput}
                        onChange={(e) => setCounterInput(e.target.value)}
                        className="w-full rounded-xl bg-surface border border-outline-variant/60 px-3.5 py-2 text-sm font-display font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                      {errorMsg && <p className="text-xs text-brand-red font-body">{errorMsg}</p>}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="py-2.5 px-3 rounded-xl bg-brand-red hover:bg-brand-red/90 disabled:opacity-60 text-white text-xs font-display font-bold cursor-pointer"
                        >
                          {submitting ? 'Sending...' : 'Send Counter-Offer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCounterForm(false);
                            setErrorMsg(null);
                          }}
                          className="py-2.5 px-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-xs font-display font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      {errorMsg && <p className="text-xs text-brand-red font-body">{errorMsg}</p>}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleAcceptOffer(firstOffer)}
                          className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-display font-bold cursor-pointer shadow-elevation-2"
                        >
                          {submitting
                            ? 'Finalizing...'
                            : `Accept ₦${firstOffer.toLocaleString()}/mo`}
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            agencySound.playClick();
                            setErrorMsg(null);
                            setShowCounterForm(true);
                          }}
                          className="py-2.5 px-3.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/60 text-foreground text-xs font-display font-bold cursor-pointer"
                        >
                          Make Counter Offer (1 left)
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Stage 3: Final HR Offer after 1 Counter-Offer -> Accept or Reject (No Promotion) */}
              {stage === 'final_offer' && (
                <div className="space-y-3.5">
                  <div className="p-4 rounded-xl bg-surface-container-low border border-amber-500/45 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-amber-500">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>HR Final Offer</span>
                    </div>
                    <div className="text-xl sm:text-2xl font-display font-extrabold text-foreground">
                      ₦{finalOffer.toLocaleString()}
                      <span className="text-xs font-body font-normal text-surface-foreground/60">
                        /mo
                      </span>
                    </div>
                    <p className="text-xs text-surface-foreground/75 font-body leading-relaxed">
                      {hrMessage}
                    </p>
                  </div>

                  {errorMsg && <p className="text-xs text-brand-red font-body">{errorMsg}</p>}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleAcceptOffer(finalOffer)}
                      className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-display font-bold cursor-pointer shadow-elevation-2"
                    >
                      {submitting
                        ? 'Finalizing...'
                        : `Accept ₦${finalOffer.toLocaleString()}/mo`}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleRejectFinalOffer()}
                      className="py-2.5 px-3.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-500 text-xs font-display font-bold cursor-pointer"
                    >
                      Reject Offer (Stay at {currentGradeLevel})
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
