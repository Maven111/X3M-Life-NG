'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  Send,
  Sparkles,
  Trophy,
  X
} from 'lucide-react';
import { Badge } from '@/components/ui';
import { agencySound } from '@/lib/audio/agencySoundEngine';
import type {
  EmployeeAssessmentOverviewDTO,
  PlayerBriefAssignmentDTO,
  SupportingReference
} from '@/services/brief-assessment.service';

export interface BriefAttemptResultDTO {
  assignmentId: string;
  attemptNumber: number;
  maxAttempts: number;
  score: number;
  minRequiredScore: number;
  passed: boolean;
  canRetry: boolean;
  summary: string;
  feedback: string;
  strengths: string | null;
  improvements: string | null;
  supportingReferences?: SupportingReference[];
  newPerformanceScore: number;
  rewardCredited: number;
  newWalletBalance: number | null;
}

interface LiveBriefsModalProps {
  leadName: string;
  leadRole: string;
  onAttemptGraded?: (result: BriefAttemptResultDTO, briefTitle: string) => void;
  onOverviewLoaded?: (overview: EmployeeAssessmentOverviewDTO) => void;
  onClose: () => void;
}

function formatDeadlineBadge(
  dueAtIso: string,
  nowMs: number
): { label: string; tone: 'normal' | 'soon' | 'urgent' | 'overdue' } {
  const dueMs = new Date(dueAtIso).getTime();
  if (!Number.isFinite(dueMs)) return { label: 'No deadline', tone: 'normal' };
  const diffMs = dueMs - nowMs;
  if (diffMs <= 0) return { label: 'Overdue', tone: 'overdue' };
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days >= 1) return { label: `${days}d ${hours}h left`, tone: 'normal' };
  if (hours >= 1) return { label: `${hours}h ${mins}m left`, tone: 'soon' };
  return { label: `${Math.max(1, mins)}m left`, tone: 'urgent' };
}

export function LiveBriefsModal({
  leadName,
  leadRole,
  onAttemptGraded,
  onOverviewLoaded,
  onClose
}: LiveBriefsModalProps) {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<EmployeeAssessmentOverviewDTO | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [objectiveAnswers, setObjectiveAnswers] = useState<Record<string, string>>({});
  const [writtenResponse, setWrittenResponse] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<BriefAttemptResultDTO | null>(null);
  const [retryingMode, setRetryingMode] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/briefs/assignments');
      const data = await res.json();
      if (!res.ok || !data?.overview) {
        throw new Error(data?.error || 'Could not load your briefs.');
      }
      const ov = data.overview as EmployeeAssessmentOverviewDTO;
      setOverview(ov);
      onOverviewLoaded?.(ov);
      if (ov.assignments.length > 0) {
        setSelectedId((prev) =>
          prev && ov.assignments.some((a) => a.assignmentId === prev)
            ? prev
            : ov.assignments[0].assignmentId
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load briefs');
    } finally {
      setLoading(false);
    }
  }, [onOverviewLoaded]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeBrief: PlayerBriefAssignmentDTO | null =
    overview?.assignments.find((a) => a.assignmentId === selectedId) ??
    overview?.assignments[0] ??
    null;

  const selectBrief = (brief: PlayerBriefAssignmentDTO) => {
    setSelectedId(brief.assignmentId);
    setObjectiveAnswers({});
    setWrittenResponse('');
    setSubmitError(null);
    setLastResult(null);
    setRetryingMode(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBrief || submitting) return;

    const unanswered = activeBrief.questions.filter(
      (q) => !(objectiveAnswers[q.id] || '').trim()
    );
    if (unanswered.length > 0) {
      setSubmitError(
        `Please answer all ${activeBrief.questions.length} objective questions before submitting (${unanswered.length} remaining).`
      );
      return;
    }

    const needsWritten =
      activeBrief.evaluationMethod === 'SUBJECTIVE_AI_RUBRIC' ||
      activeBrief.evaluationMethod === 'HYBRID';
    if (needsWritten && writtenResponse.trim().length < 20) {
      setSubmitError('Please write a thoughtful response to the scenario challenge (at least 20 characters).');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/briefs/assignments/${activeBrief.assignmentId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectiveAnswers,
          writtenResponse: writtenResponse.trim() || undefined
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.result) {
        throw new Error(data?.error || 'Submission failed.');
      }
      const graded = data.result as BriefAttemptResultDTO;
      setLastResult(graded);
      setRetryingMode(false);
      if (data.overview) {
        const nextOv = data.overview as EmployeeAssessmentOverviewDTO;
        setOverview(nextOv);
        onOverviewLoaded?.(nextOv);
      }
      if (graded.passed) {
        agencySound.playReward();
      } else {
        agencySound.playClick();
      }
      onAttemptGraded?.(graded, activeBrief.title);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to grade submission.');
    } finally {
      setSubmitting(false);
    }
  };

  const latestSubmission =
    activeBrief && activeBrief.submissions.length > 0
      ? activeBrief.submissions[activeBrief.submissions.length - 1]
      : null;

  const showForm =
    Boolean(activeBrief) &&
    (activeBrief!.attemptsUsed === 0 || (retryingMode && activeBrief!.canRetry));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Client Briefs and Assessments"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl bg-[#0F131C]/96 border border-white/15 shadow-elevation-5 text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 bg-gradient-to-r from-brand-red/18 via-transparent to-amber-500/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-brand-red/20 border border-brand-red/40 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5 text-brand-red" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-display font-extrabold tracking-tight text-white truncate">
                {overview?.assessmentSet?.title || 'Client Briefs & Assessments'}
              </h2>
              <p className="text-[11px] font-body text-white/65 truncate">
                Reviewed by <span className="text-amber-300 font-semibold">{leadName}</span> ({leadRole}) · Pass mark: 75% (up to 2 retries · latest score counts)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Client Briefs"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        {overview && (
          <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-white/[0.02]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-[11px] font-display font-bold">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                Mandatory: {overview.summary.mandatoryCompleted}/{overview.summary.mandatoryRequired}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-display font-bold ${
                  overview.summary.meetsAggregateThreshold
                    ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Brief Average: {overview.summary.aggregateScore ?? '—'}% (60% of 90% Promotion Grade)
              </span>
            </div>
            <span className="text-[11px] font-body text-white/55">
              60% Objective + 40% AI Scenario · Pass mark: 75% per brief
            </span>
          </div>
        )}

        {/* Body */}
        {loading ? (
          <div className="p-12 text-center text-xs font-body text-white/70">
            Loading your career-level briefs...
          </div>
        ) : errorMsg ? (
          <div className="p-10 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
            <p className="text-sm font-display font-bold text-rose-200">{errorMsg}</p>
            <button
              type="button"
              onClick={() => void loadAssignments()}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-display font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : !overview || overview.assignments.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-display font-bold text-white/85">
              No active assessment briefs assigned for your role yet.
            </p>
            <p className="text-xs font-body text-white/55">
              Check back soon — your Lead will drop new campaign briefs shortly.
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* Sidebar List of Level Briefs */}
            <aside className="md:w-72 border-b md:border-b-0 md:border-r border-white/10 p-3 space-y-2 overflow-y-auto shrink-0 bg-white/[0.015]">
              {overview.assignments.map((b, idx) => {
                const isSelected = activeBrief?.assignmentId === b.assignmentId;
                const passed =
                  b.latestScore !== null && b.latestScore >= b.minRequiredScore;
                return (
                  <button
                    key={b.assignmentId}
                    type="button"
                    onClick={() => selectBrief(b)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-brand-red/15 border-brand-red/50 shadow-sm'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-display font-bold uppercase tracking-wider ${
                          b.isMidweek ? 'text-sky-300' : 'text-amber-300'
                        }`}
                      >
                        {b.isMidweek
                          ? 'Mid-Week Brief · Generic'
                          : `Brief ${idx + 1} ${b.isMandatory ? '· Mandatory' : '· Bonus'}`}
                      </span>
                      {b.latestScore !== null ? (
                        <Badge variant={passed ? 'success' : 'warning'} size="sm">
                          {b.latestScore}%
                        </Badge>
                      ) : (
                        <Badge variant="default" size="sm">
                          Pending
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs font-display font-bold text-white leading-snug">
                      {b.title}
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-body text-white/55">
                      <span>
                        Attempt {b.attemptsUsed}/{b.maxAttempts}
                      </span>
                      <span className="text-emerald-300 font-semibold">
                        +₦{b.baseReward.toLocaleString()}
                      </span>
                    </div>
                    {b.status === 'PENDING' && (() => {
                      const dl = formatDeadlineBadge(b.dueAt, nowMs);
                      const cls =
                        dl.tone === 'overdue'
                          ? 'text-rose-300 bg-rose-500/15 border-rose-400/35'
                          : dl.tone === 'urgent'
                            ? 'text-rose-200 bg-rose-500/15 border-rose-400/30'
                            : dl.tone === 'soon'
                              ? 'text-amber-200 bg-amber-500/15 border-amber-400/35'
                              : 'text-white/65 bg-white/[0.05] border-white/10';
                      return (
                        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-display font-bold ${cls}`}>
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span>{dl.label}</span>
                        </div>
                      );
                    })()}
                  </button>
                );
              })}
            </aside>

            {/* Active Brief Workspace */}
            {activeBrief && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary" size="sm">
                      {activeBrief.evaluationMethod === 'OBJECTIVE_DETERMINISTIC'
                        ? `${activeBrief.questions.length} Agency Questions`
                        : `${activeBrief.questions.length} Objective + 1 Scenario`}
                    </Badge>
                    {activeBrief.isMidweek && (
                      <Badge variant="info" size="sm">
                        Mid-Week Pulse
                      </Badge>
                    )}
                    <Badge variant="info" size="sm">
                      Attempts: {activeBrief.attemptsUsed}/{activeBrief.maxAttempts}
                    </Badge>
                    <Badge variant="success" size="sm">
                      Reward: ₦{activeBrief.baseReward.toLocaleString()}
                    </Badge>
                    {activeBrief.status === 'PENDING' && (() => {
                      const dl = formatDeadlineBadge(activeBrief.dueAt, nowMs);
                      return (
                        <Badge
                          variant={
                            dl.tone === 'overdue' || dl.tone === 'urgent'
                              ? 'error'
                              : dl.tone === 'soon'
                                ? 'warning'
                                : 'default'
                          }
                          size="sm"
                        >
                          <Clock className="w-3 h-3 mr-1 inline" />
                          {dl.label}
                        </Badge>
                      );
                    })()}
                  </div>
                  <h3 className="text-base sm:text-lg font-display font-extrabold text-white">
                    {activeBrief.title}
                  </h3>
                  <p className="text-xs font-body text-white/70 leading-relaxed">
                    {activeBrief.introduction}
                  </p>
                </div>

                {/* Evaluation Result Panel (shown after grading or when already attempted and not actively retrying) */}
                {!showForm && (lastResult || latestSubmission?.evaluation) && (
                  <div className="rounded-2xl p-4 border border-white/15 bg-white/[0.04] space-y-3">
                    {(() => {
                      const score = lastResult?.score ?? latestSubmission!.evaluation!.score;
                      const summary = lastResult?.summary ?? latestSubmission!.evaluation!.summary;
                      const feedback =
                        lastResult?.feedback ?? latestSubmission!.evaluation!.feedback;
                      const strengths =
                        lastResult?.strengths ?? latestSubmission!.evaluation!.strengths;
                      const improvements =
                        lastResult?.improvements ?? latestSubmission!.evaluation!.improvements;
                      const supportingReferences =
                        lastResult?.supportingReferences ??
                        latestSubmission!.evaluation!.supportingReferences ??
                        [];
                      const passed = score >= activeBrief.minRequiredScore;
                      return (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {passed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              ) : (
                                <Sparkles className="w-5 h-5 text-amber-400" />
                              )}
                              <span className="text-sm font-display font-extrabold text-white">
                                Latest Score: {score}%{' '}
                                <span className="text-xs font-normal text-white/60">
                                  (Attempt {activeBrief.attemptsUsed}/{activeBrief.maxAttempts})
                                </span>
                              </span>
                            </div>
                            <Badge variant={passed ? 'success' : 'warning'} size="sm">
                              {passed ? 'Requirement Met (90%+)' : `Below ${activeBrief.minRequiredScore}%`}
                            </Badge>
                          </div>

                          <p className="text-xs font-body text-white/85 leading-relaxed">
                            {summary}
                          </p>
                          <div className="p-3 rounded-xl bg-black/30 border border-white/10 text-xs font-body text-white/80 leading-relaxed">
                            <span className="font-display font-bold text-amber-300">
                              {leadName}&apos;s Review:{' '}
                            </span>
                            {feedback}
                          </div>

                          {strengths && (
                            <div className="text-[11px] font-body text-emerald-200/90 whitespace-pre-line">
                              <span className="font-display font-bold text-emerald-300 block mb-0.5">
                                Strengths:
                              </span>
                              {strengths}
                            </div>
                          )}
                          {improvements && (
                            <div className="text-[11px] font-body text-amber-200/90 whitespace-pre-line">
                              <span className="font-display font-bold text-amber-300 block mb-0.5">
                                Areas to Improve:
                              </span>
                              {improvements}
                            </div>
                          )}

                          {supportingReferences.length > 0 && (
                            <div className="text-[11px] font-body text-sky-200/90">
                              <span className="font-display font-bold text-sky-300 block mb-1">
                                Supporting References:
                              </span>
                              <ul className="space-y-1">
                                {supportingReferences.map((ref, idx) => (
                                  <li
                                    key={`${ref.documentId ?? ref.sourceTitle}-${ref.section ?? ''}-${idx}`}
                                    className="flex flex-wrap items-center gap-1.5"
                                  >
                                    <span className="font-display font-bold text-sky-300">
                                      {ref.documentId || ref.sourceTitle}
                                    </span>
                                    <span className="text-white/70">
                                      {ref.documentId ? `${ref.sourceTitle}` : ''}
                                      {ref.section ? ` — ${ref.section}` : ''}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {activeBrief.canRetry ? (
                            <button
                              type="button"
                              onClick={() => {
                                setObjectiveAnswers({});
                                setWrittenResponse('');
                                setSubmitError(null);
                                setRetryingMode(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white text-xs font-display font-bold transition-all cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Retry Brief (Attempt {activeBrief.attemptsUsed + 1} of{' '}
                              {activeBrief.maxAttempts})
                            </button>
                          ) : (
                            <p className="text-[11px] font-body text-white/55">
                              {passed
                                ? 'Minimum required score achieved — no further attempt needed.'
                                : 'All attempts used for this brief. Latest score is recorded.'}
                            </p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Submission Form (Objective MCQs + True/False + Fill-in-the-Gap + Written Scenario) */}
                {showForm && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Questions */}
                    <div className="space-y-3">
                      {activeBrief.questions.map((q) => (
                        <div
                          key={q.id}
                          className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5"
                        >
                          <p className="text-xs sm:text-[13px] font-body font-medium text-white leading-relaxed">
                            <span className="font-display font-bold text-amber-300 mr-1.5">
                              Q{q.orderIndex}.
                            </span>
                            {q.prompt}
                          </p>

                          {q.questionType === 'fill_gap' ? (
                            <input
                              type="text"
                              value={objectiveAnswers[q.id] || ''}
                              onChange={(e) =>
                                setObjectiveAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value
                                }))
                              }
                              placeholder="Type your exact answer..."
                              className="w-full rounded-xl bg-black/35 border border-white/15 focus:border-amber-400/60 px-3 py-2 text-xs font-body text-white placeholder:text-white/40 focus:outline-none"
                            />
                          ) : (
                            <div
                              className={`grid gap-2 ${
                                q.questionType === 'true_false'
                                  ? 'grid-cols-2'
                                  : 'grid-cols-1 sm:grid-cols-2'
                              }`}
                            >
                              {q.options.map((opt) => {
                                const selected = objectiveAnswers[q.id] === opt.key;
                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() =>
                                      setObjectiveAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: opt.key
                                      }))
                                    }
                                    className={`text-left px-3 py-2 rounded-xl border text-xs font-body transition-all cursor-pointer flex items-start gap-2 ${
                                      selected
                                        ? 'bg-brand-red/20 border-brand-red text-white font-semibold'
                                        : 'bg-white/[0.03] border-white/10 text-white/75 hover:bg-white/[0.07]'
                                    }`}
                                  >
                                    <span className="font-display font-bold text-amber-300 shrink-0">
                                      {q.questionType === 'true_false' ? '' : `${opt.key}.`}
                                    </span>
                                    <span>{opt.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Written Scenario Challenge (Hybrid / Subjective briefs only; skipped for Mid-Week Objective sprints) */}
                    {(activeBrief.evaluationMethod === 'HYBRID' ||
                      activeBrief.evaluationMethod === 'SUBJECTIVE_AI_RUBRIC') && (
                      <div className="p-4 rounded-2xl bg-amber-500/[0.06] border border-amber-400/30 space-y-2.5">
                        <div className="text-[11px] font-display font-bold uppercase tracking-wider text-amber-300">
                          Scenario Brief
                        </div>
                        <p className="text-xs font-body text-white/85 leading-relaxed whitespace-pre-line">
                          {activeBrief.instructions}
                        </p>
                        <textarea
                          rows={5}
                          value={writtenResponse}
                          onChange={(e) => setWrittenResponse(e.target.value)}
                          placeholder="Write your strategic / creative response clearly addressing all points above..."
                          className="w-full rounded-xl bg-black/40 border border-white/15 focus:border-amber-400/60 p-3 text-xs font-body text-white placeholder:text-white/40 focus:outline-none resize-y"
                        />
                      </div>
                    )}

                    {submitError && (
                      <p className="text-xs font-body text-rose-300">{submitError}</p>
                    )}

                    <div className="flex items-center justify-end gap-2.5">
                      {retryingMode && (
                        <button
                          type="button"
                          onClick={() => setRetryingMode(false)}
                          className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-display font-bold text-white cursor-pointer"
                        >
                          Cancel Retry
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red/90 disabled:opacity-60 text-white text-xs font-display font-bold transition-all cursor-pointer shadow-elevation-2"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {submitting
                            ? 'Grading with Lead...'
                            : `Submit Attempt ${activeBrief.attemptsUsed + 1} of ${activeBrief.maxAttempts}`}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
