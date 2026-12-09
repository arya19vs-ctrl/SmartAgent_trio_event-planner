import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  FastForward,
  Flame,
  RefreshCw,
  ShieldAlert,
  ShieldOff,
  Zap,
} from 'lucide-react';
import { AGENT_AVATARS } from '../data/eventArtwork';
import { formatMoney } from '../engine/presets';
import { computeDynamicRiskScore } from '../engine/riskCalculator';
import { useLanguage } from '../i18n/LanguageContext';
import { AuditDecision, EventPlan } from '../types/planner';
import { RiskOMeter } from './RiskOMeter';

interface AgentWarRoomProps {
  plan: EventPlan;
  visibleStage: number;
  isAnimating: boolean;
  isChaosFlashing: boolean;
  onSkipAnimation: () => void;
  onReplay: () => void;
  onAuditDecisionChange: (issueId: string, decision: AuditDecision) => void;
  onClearChaos?: () => void;
}

export function AgentWarRoom({
  plan,
  visibleStage,
  isAnimating,
  isChaosFlashing,
  onSkipAnimation,
  onReplay,
  onAuditDecisionChange,
  onClearChaos,
}: AgentWarRoomProps) {
  const { t } = useLanguage();
  const { warRoom, input } = plan;

  const progressPct = Math.min(100, Math.round((visibleStage / 4) * 100));

  const ignoredIssues = warRoom.auditIssues.filter((i) => i.decision === 'ignore');
  const riskScore = computeDynamicRiskScore(plan, visibleStage, isChaosFlashing);

  let riskSubtitle = t.riskSubApplied;
  if (isChaosFlashing) {
    riskSubtitle = t.riskSubShock;
  } else if (visibleStage <= 1) {
    riskSubtitle = t.riskSubScoping;
  } else if (visibleStage === 2) {
    riskSubtitle = t.riskSubV1;
  } else if (visibleStage === 3) {
    riskSubtitle = t.riskSubFlagged(warRoom.auditIssues.length);
  } else {
    riskSubtitle =
      ignoredIssues.length > 0
        ? t.riskSubIgnored(ignoredIssues.length)
        : warRoom.chaosEvent
        ? t.riskSubAdapted(warRoom.chaosEvent.label)
        : t.riskSubApplied;
  }

  return (
    <section className="no-print rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950/90 sm:p-6">
      {/* Header Bar with Live Risk-O-Meter */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 dark:border-zinc-800/80 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-2.5 w-2.5 rounded-full ${
                isChaosFlashing
                  ? 'animate-ping bg-rose-500'
                  : visibleStage < 4
                  ? 'animate-ping bg-amber-500'
                  : ignoredIssues.length > 0
                  ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]'
                  : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
              }`}
            />
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-lg">
              {t.warRoomTitle}
            </h2>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              {visibleStage < 4
                ? t.stageActive(visibleStage)
                : ignoredIssues.length > 0
                ? t.userOverridesBadge(ignoredIssues.length)
                : t.auditPassedBadge}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            {t.warRoomSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <RiskOMeter score={riskScore} subtitle={riskSubtitle} />

          {isAnimating && visibleStage < 4 ? (
            <button
              type="button"
              onClick={onSkipAnimation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <FastForward className="h-3.5 w-3.5" />
              {t.skipToVerified}
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.replayLoop}
            </button>
          )}
        </div>
      </div>

      {/* Progress Strip */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className={visibleStage >= 1 ? 'font-semibold text-indigo-500' : ''}>
              {t.stepMastermind}
            </span>
            <ArrowRight className="h-3 w-3" />
            <span className={visibleStage >= 2 ? 'font-semibold text-cyan-500' : ''}>
              {t.stepWorkhorseV1}
            </span>
            <ArrowRight className="h-3 w-3" />
            <span className={visibleStage >= 3 ? 'font-semibold text-rose-500' : ''}>
              {t.stepAdvocate}
            </span>
            <ArrowRight className="h-3 w-3" />
            <span className={visibleStage >= 4 ? 'font-semibold text-emerald-500' : ''}>
              {t.stepWorkhorseV2}
            </span>
          </div>
          <span className="font-mono">{progressPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-900">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {plan.fallbackNotice && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-700 dark:text-amber-300">
          {plan.fallbackNotice}
        </div>
      )}

      {/* Talking Cartoon Agents Debate Bar with Live Energy Flow Conduits */}
      <div
        data-testid="agent-debate-bar"
        className="mt-4 rounded-xl border border-slate-200/80 bg-gradient-to-r from-indigo-500/[0.06] via-cyan-500/[0.05] to-rose-500/[0.06] p-4 dark:border-zinc-800"
      >
        <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          {t.debateBarTitle}
        </div>
        <div className="relative grid grid-cols-1 gap-4 md:grid-cols-11 md:items-center md:gap-2">
          {/* Mastermind Talking Card */}
          <div className="flex items-start gap-3 md:col-span-3">
            <div className="relative shrink-0">
              {visibleStage === 1 && (
                <motion.span
                  animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-indigo-400"
                />
              )}
              <img
                src={AGENT_AVATARS.mastermind}
                alt={t.mastermindName}
                className={`animate-float relative h-12 w-12 rounded-2xl object-cover transition-all ${
                  visibleStage === 1
                    ? 'ring-4 ring-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.55)]'
                    : 'border border-indigo-400/50 opacity-95'
                }`}
              />
            </div>
            <motion.div
              key={`mm-bubble-${visibleStage}`}
              initial={{ opacity: 0, scale: 0.92, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="relative flex-1 rounded-2xl rounded-tl-sm border border-indigo-500/30 bg-white/95 px-3 py-2 text-xs shadow-sm dark:bg-zinc-900/95"
            >
              <div className="font-bold text-indigo-600 dark:text-indigo-400">
                {t.mastermindName}
              </div>
              <p className="mt-0.5 leading-snug text-slate-700 dark:text-zinc-200">
                {t.bubbleMastermind}
              </p>
            </motion.div>
          </div>

          {/* Animated Energy Flow Conduit 1 -> 2 */}
          <div
            aria-hidden="true"
            className="relative hidden h-4 items-center overflow-hidden md:col-span-1 md:flex"
          >
            <div className="h-[2px] w-full border-t-2 border-dashed border-cyan-500/45" />
            <span className="animate-energy-dot absolute left-0 h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          </div>

          {/* Workhorse Talking Card */}
          <div className="flex items-start gap-3 md:col-span-3">
            <div className="relative shrink-0">
              {(visibleStage === 2 || visibleStage === 4) && (
                <motion.span
                  animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-cyan-400"
                />
              )}
              <img
                src={AGENT_AVATARS.workhorse}
                alt={t.workhorseV1Name}
                className={`animate-float-delay-1 relative h-12 w-12 rounded-2xl object-cover transition-all ${
                  visibleStage === 2 || visibleStage === 4
                    ? 'ring-4 ring-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.55)]'
                    : 'border border-cyan-400/50 opacity-95'
                }`}
              />
            </div>
            <motion.div
              key={`wh-bubble-${visibleStage}-${ignoredIssues.length}`}
              initial={{ opacity: 0, scale: 0.92, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="relative flex-1 rounded-2xl rounded-tl-sm border border-cyan-500/30 bg-white/95 px-3 py-2 text-xs shadow-sm dark:bg-zinc-900/95"
            >
              <div className="font-bold text-cyan-600 dark:text-cyan-400">
                {visibleStage >= 4 ? t.workhorseV2Name : t.workhorseV1Name}
              </div>
              <p className="mt-0.5 leading-snug text-slate-700 dark:text-zinc-200">
                {visibleStage < 4
                  ? t.bubbleWorkhorseV1
                  : ignoredIssues.length > 0
                  ? t.bubbleWorkhorseOverride
                  : t.bubbleWorkhorseV2}
              </p>
            </motion.div>
          </div>

          {/* Animated Energy Flow Conduit 2 -> 3 */}
          <div
            aria-hidden="true"
            className="relative hidden h-4 items-center overflow-hidden md:col-span-1 md:flex"
          >
            <div className="h-[2px] w-full border-t-2 border-dashed border-rose-500/45" />
            <span
              style={{ animationDelay: '0.8s' }}
              className="animate-energy-dot absolute left-0 h-2.5 w-2.5 rounded-full bg-rose-400 shadow-[0_0_10px_#fb7185]"
            />
          </div>

          {/* Devil's Advocate Talking Card */}
          <div className="flex items-start gap-3 md:col-span-3">
            <div className="relative shrink-0">
              {(visibleStage === 3 || isChaosFlashing) && (
                <motion.span
                  animate={{ scale: [1, 1.35, 1], opacity: [0.8, 0, 0.8] }}
                  transition={{ duration: 1.3, repeat: Infinity }}
                  className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-rose-400"
                />
              )}
              <img
                src={AGENT_AVATARS.advocate}
                alt={t.advocateName}
                className={`animate-float-delay-2 relative h-12 w-12 rounded-2xl object-cover transition-all ${
                  visibleStage === 3 || isChaosFlashing
                    ? 'ring-4 ring-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.6)]'
                    : 'border border-rose-400/50 opacity-95'
                }`}
              />
            </div>
            <motion.div
              key={`da-bubble-${visibleStage}-${warRoom.chaosEvent?.scenarioId ?? 'base'}`}
              initial={{ opacity: 0, scale: 0.92, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="relative flex-1 rounded-2xl rounded-tl-sm border border-rose-500/30 bg-white/95 px-3 py-2 text-xs shadow-sm dark:bg-zinc-900/95"
            >
              <div className="font-bold text-rose-600 dark:text-rose-400">
                {t.advocateName}
              </div>
              <p className="mt-0.5 leading-snug text-slate-700 dark:text-zinc-200">
                {warRoom.chaosEvent
                  ? warRoom.chaosEvent.advocateAlert
                  : visibleStage >= 3
                  ? t.bubbleAdvocate
                  : t.advocateSub}
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Active Chaos Recovery Loop Banner with Shake Animation on Trigger */}
      {warRoom.chaosEvent && (
        <motion.div
          key={`${warRoom.chaosEvent.scenarioId}-${warRoom.chaosEvent.triggeredAt}`}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={
            isChaosFlashing
              ? {
                  opacity: 1,
                  scale: 1,
                  x: [0, -8, 8, -6, 6, -3, 3, 0],
                }
              : { opacity: 1, scale: 1, x: 0 }
          }
          transition={{ duration: 0.45 }}
          className={`mt-4 rounded-xl border p-4 transition-colors duration-500 ${
            isChaosFlashing
              ? 'border-rose-500 bg-rose-500/15 shadow-[0_0_28px_rgba(244,63,94,0.35)]'
              : 'border-amber-500/40 bg-gradient-to-r from-rose-500/[0.06] via-indigo-500/[0.06] to-cyan-500/[0.06]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                <Flame className="h-3.5 w-3.5" />
                {t.chaosActiveBadge}
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                {warRoom.chaosEvent.emoji} {warRoom.chaosEvent.label}
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                @{warRoom.chaosEvent.triggeredAt}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {warRoom.chaosEvent.impactMetrics.map((metric) => (
                <span
                  key={metric}
                  className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-300"
                >
                  {metric}
                </span>
              ))}
              {onClearChaos && (
                <button
                  type="button"
                  onClick={onClearChaos}
                  className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {t.restorePreChaos}
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-rose-500/30 bg-white/85 p-3 dark:bg-zinc-950/75">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-3.5 w-3.5" />
                {t.advocateAlertHeading}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                {warRoom.chaosEvent.advocateAlert}
              </p>
            </div>

            <div className="rounded-lg border border-indigo-500/30 bg-white/85 p-3 dark:bg-zinc-950/75">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                <Brain className="h-3.5 w-3.5" />
                {t.mastermindDirectiveHeading}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                {warRoom.chaosEvent.mastermindDirective}
              </p>
            </div>

            <div className="rounded-lg border border-cyan-500/30 bg-white/85 p-3 dark:bg-zinc-950/75">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-cyan-600 dark:text-cyan-400">
                <Zap className="h-3.5 w-3.5" />
                {t.workhorseAdaptHeading}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                {warRoom.chaosEvent.workhorseRecovery}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Timeline Steps */}
      <div className="mt-5 space-y-4">
        {/* Stage 1: Mastermind (Architect) */}
        {visibleStage >= 1 && (
          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.04] p-4 transition-all dark:bg-indigo-500/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={AGENT_AVATARS.mastermind}
                  alt={t.mastermindName}
                  className="animate-float h-10 w-10 shrink-0 rounded-xl border border-indigo-400/50 object-cover shadow-md transition-transform hover:scale-110"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.mastermindName}
                    </span>
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                      {t.architectRole}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {t.mastermindSub}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded-md border border-indigo-500/20 bg-white px-2 py-1 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
                  {formatMoney(warRoom.mastermindMetrics.perGuestBudget, input.currency)}/{t.perGuestUnit}
                </span>
                <span className="rounded-md border border-indigo-500/20 bg-white px-2 py-1 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
                  {warRoom.mastermindMetrics.plannedDurationHours} {t.spanUnit}
                </span>
                <span className="rounded-md border border-indigo-500/20 bg-white px-2 py-1 text-indigo-600 dark:bg-zinc-900 dark:text-indigo-300">
                  {t.riskTierLabels[warRoom.mastermindMetrics.riskTier]}
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 sm:text-sm">
              {warRoom.mastermindSummary}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {warRoom.mastermindSteps.map((step) => (
                <div
                  key={step.id}
                  className="rounded-lg border border-indigo-500/15 bg-white/80 p-3 dark:bg-zinc-900/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {step.pillar}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                      → {step.assignedTo}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-zinc-300">
                    {step.directive}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stage 2: Workhorse v1 (Executor) */}
        {visibleStage >= 2 && (
          <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.04] p-4 transition-all dark:bg-cyan-500/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={AGENT_AVATARS.workhorse}
                  alt={t.workhorseV1Name}
                  className="animate-float-delay-1 h-10 w-10 shrink-0 rounded-xl border border-cyan-400/50 object-cover shadow-md transition-transform hover:scale-110"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.workhorseV1Name}
                    </span>
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                      {t.executorRole}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {t.workhorseV1Sub}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-300">
                  {t.v1TotalLabel}: {formatMoney(warRoom.workhorseV1Stats.draftTotalBudget, input.currency)}
                </span>
                <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                  {plan.schedule.length} {t.slotsUnit}
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 sm:text-sm">
              {warRoom.workhorseV1Summary}
            </p>
          </div>
        )}

        {/* Stage 3: Devil's Advocate (Auditor) with Interactive Override or Approve */}
        {visibleStage >= 3 && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.04] p-4 transition-all dark:bg-rose-500/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={AGENT_AVATARS.advocate}
                  alt={t.advocateName}
                  className="animate-float-delay-2 h-10 w-10 shrink-0 rounded-xl border border-rose-400/50 object-cover shadow-md transition-transform hover:scale-110"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.advocateName}
                    </span>
                    <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-300">
                      {t.auditorRole}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {t.advocateSub}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {t.itemsFlaggedBadge(warRoom.auditIssues.length)}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 sm:text-sm">
              {warRoom.advocateSummary}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {warRoom.auditIssues.map((issue) => {
                const isCritical = issue.severity === 'critical';
                const isIgnored = issue.decision === 'ignore';

                return (
                  <div
                    key={issue.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      isIgnored
                        ? 'border-amber-500/60 bg-amber-500/15 ring-1 ring-amber-500/30 dark:bg-amber-950/40'
                        : isCritical
                        ? 'border-rose-500/35 bg-rose-500/10 dark:bg-rose-950/40'
                        : 'border-amber-500/35 bg-amber-500/10 dark:bg-amber-950/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            isCritical
                              ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {t.categoryLabels[issue.category]} • {t.riskWeightTag(issue.riskWeight)}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                          {issue.impactMetric}
                        </span>
                      </div>
                      <h4 className="mt-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        {issue.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
                        {issue.finding}
                      </p>
                    </div>

                    {/* Override or Approve Controls */}
                    <div className="mt-3 flex items-center gap-1.5 border-t border-slate-200/60 pt-2.5 dark:border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => onAuditDecisionChange(issue.id, 'apply')}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                          !isIgnored
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-white/80 text-slate-600 hover:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        {t.applyFix}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAuditDecisionChange(issue.id, 'ignore')}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                          isIgnored
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-white/80 text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-rose-950/50 dark:hover:text-rose-400'
                        }`}
                      >
                        <ShieldOff className="h-3 w-3" />
                        {t.ignoreRisk}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Stage 4: Workhorse v2 (Resolved or Overridden) */}
        {visibleStage >= 4 && (
          <div
            className={`rounded-xl border p-4 transition-all ${
              ignoredIssues.length > 0
                ? 'border-amber-500/40 bg-amber-500/[0.05] dark:bg-amber-500/[0.07]'
                : 'border-emerald-500/35 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.07]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={AGENT_AVATARS.workhorse}
                  alt={t.workhorseV2Name}
                  className={`animate-float h-10 w-10 shrink-0 rounded-xl border object-cover shadow-md transition-transform hover:scale-110 ${
                    ignoredIssues.length > 0
                      ? 'border-amber-400/60'
                      : 'border-emerald-400/60'
                  }`}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.workhorseV2Name}
                    </span>
                    {ignoredIssues.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        {t.ignoredByUserBadge(ignoredIssues.length)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        {t.allChecksPassedBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {ignoredIssues.length > 0
                      ? t.workhorseV2SubIgnored
                      : t.workhorseV2SubClean}
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 sm:text-sm">
              {warRoom.workhorseV2Summary}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {warRoom.auditIssues.map((issue) => {
                const isIgnored = issue.decision === 'ignore';
                return (
                  <div
                    key={`${issue.id}-resolved`}
                    className={`rounded-xl border p-3.5 ${
                      isIgnored
                        ? 'border-amber-500/40 bg-amber-500/10 dark:bg-zinc-900/90'
                        : 'border-emerald-500/30 bg-white/90 dark:bg-zinc-900/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                        {t.categoryLabels[issue.category]}{' '}
                        {isIgnored ? t.overrideSuffix : t.fixSuffix}
                      </span>
                      {isIgnored ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                          <ShieldOff className="h-3 w-3" />
                          {t.riskIgnoredPill}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          {t.resolvedPill}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-zinc-200">
                      {isIgnored
                        ? t.bypassedNote(issue.riskWeight)
                        : issue.resolutionSummary}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          isIgnored
                            ? 'bg-rose-500/20 font-semibold text-rose-700 dark:text-rose-300'
                            : 'bg-rose-500/10 text-rose-600 line-through dark:text-rose-400'
                        }`}
                      >
                        {issue.beforeValue}
                      </span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          isIgnored
                            ? 'bg-slate-200 text-slate-500 line-through dark:bg-zinc-800 dark:text-zinc-500'
                            : 'bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {issue.afterValue}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
