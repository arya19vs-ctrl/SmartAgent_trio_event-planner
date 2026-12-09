import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Printer,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getEventTheme } from '../data/eventArtwork';
import { getLocalizedChaosScenarios } from '../engine/chaosEngine';
import { formatMoney, formatShortDate, localizeEventType } from '../engine/presets';
import {
  computeDurationLabel,
  countScheduleClashes,
  formatMinutes12h,
  timeToMinutes,
} from '../engine/simulationEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { ChaosScenarioId, EventPlan } from '../types/planner';
import { WeatherCard } from './WeatherCard';

interface WorkspaceBannerProps {
  plan: EventPlan;
  liveEventType?: string;
  onBackToEdit: () => void;
  onInjectChaos: (scenarioId: ChaosScenarioId) => void;
  onPrintPlan: () => void;
  onNotify: (message: string) => void;
}

export function WorkspaceBanner({
  plan,
  liveEventType,
  onBackToEdit,
  onInjectChaos,
  onPrintPlan,
  onNotify,
}: WorkspaceBannerProps) {
  const { language, t } = useLanguage();
  const [chaosMenuOpen, setChaosMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const chaosMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (chaosMenuRef.current && !chaosMenuRef.current.contains(e.target as Node)) {
        setChaosMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const ignoreBudgetAudit =
    plan.warRoom.auditIssues.find((i) => i.id === 'audit-budget')?.decision === 'ignore';
  const ignoreScheduleAudit =
    plan.warRoom.auditIssues.find((i) => i.id === 'audit-schedule')?.decision === 'ignore';
  const ignoreLogisticsAudit =
    plan.warRoom.auditIssues.find((i) => i.id === 'audit-logistics')?.decision === 'ignore';

  const effectiveSchedule = useMemo(() => {
    if (!ignoreScheduleAudit) return plan.schedule;
    return plan.schedule.map((slot) =>
      slot.v1StartTime && slot.v1EndTime
        ? { ...slot, startTime: slot.v1StartTime, endTime: slot.v1EndTime }
        : slot
    );
  }, [plan.schedule, ignoreScheduleAudit]);

  const effectiveBudget = useMemo(() => {
    if (!ignoreBudgetAudit) return plan.budget;
    return plan.budget.map((b) => ({ ...b, amount: b.v1Amount }));
  }, [plan.budget, ignoreBudgetAudit]);

  const effectiveChecklist = useMemo(() => {
    if (!ignoreLogisticsAudit) return plan.checklist;
    return plan.checklist.filter((c) => !c.addedByAudit);
  }, [plan.checklist, ignoreLogisticsAudit]);

  const clashCount = useMemo(
    () => countScheduleClashes(effectiveSchedule),
    [effectiveSchedule]
  );

  const totalAllocated = useMemo(
    () => effectiveBudget.reduce((sum, item) => sum + item.amount, 0),
    [effectiveBudget]
  );
  const isOverBudget = plan.input.budget - totalAllocated < 0;

  const adaptedTotal = useMemo(() => {
    const s = effectiveSchedule.filter((i) => i.adaptedByChaos).length;
    const b = effectiveBudget.filter((i) => i.adaptedByChaos).length;
    const c = effectiveChecklist.filter((i) => i.adaptedByChaos).length;
    return s + b + c;
  }, [effectiveSchedule, effectiveBudget, effectiveChecklist]);

  const localizedScenarios = useMemo(
    () => getLocalizedChaosScenarios(language),
    [language]
  );

  const activeEventName = (liveEventType ?? plan.input.eventType).trim() || plan.input.eventType;
  const localizedEventTitle = localizeEventType(activeEventName, language);
  const localizedDate = formatShortDate(plan.input.date, language);
  const startLabel = formatMinutes12h(timeToMinutes(plan.input.startTime || '10:00'), language);
  const endLabel = formatMinutes12h(timeToMinutes(plan.input.endTime || '16:00'), language);
  const timingWindowText = `${startLabel} – ${endLabel}`;
  const activeTheme = getEventTheme(activeEventName);

  const handleCopySummary = async () => {
    const completedTasks = effectiveChecklist.filter((c) => c.completed).length;
    const lines = [
      `${t.appTitle} — ${localizedEventTitle}`,
      `${localizedDate} (${timingWindowText}) | ${plan.weather.city} | ${plan.input.guests} ${t.guestsWord} | ${t.capLabel}: ${formatMoney(plan.input.budget, plan.input.currency)}`,
      ``,
      `${t.tabSchedule} (${clashCount === 0 ? t.zeroClashesVerified : t.clashesDetected(clashCount)}):`,
      ...effectiveSchedule.map(
        (s) =>
          `- ${formatMinutes12h(timeToMinutes(s.startTime), language)}–${formatMinutes12h(timeToMinutes(s.endTime), language)} (${computeDurationLabel(s.startTime, s.endTime, language)}): ${s.title} [${s.location}]`
      ),
      ``,
      `${t.tabBudget} (${formatMoney(totalAllocated, plan.input.currency)}):`,
      ...effectiveBudget.map((b) => {
        const pct = totalAllocated > 0 ? ((b.amount / totalAllocated) * 100).toFixed(1) : '0.0';
        return `- ${b.category}: ${formatMoney(b.amount, plan.input.currency)} (${pct}%)`;
      }),
      ``,
      `${t.tabChecklist} (${completedTasks}/${effectiveChecklist.length}):`,
      ...effectiveChecklist.map(
        (c) =>
          `- [${c.completed ? 'x' : ' '}] (${t.priorityLabels[c.priority]}) ${c.title} — ${c.dueLabel}`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      onNotify(t.toastSummaryCopied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(t.toastClipboardUnavailable);
    }
  };

  return (
    <div className="space-y-4">
      {/* Page 2 Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-md backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/85">
        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            type="button"
            data-testid="edit-event-btn"
            whileHover={{ scale: 1.03, x: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={onBackToEdit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:border-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-indigo-500/60 dark:hover:text-indigo-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.editEventButton}
          </motion.button>

          <div className="hidden items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 sm:flex">
            <span className="font-bold text-slate-900 dark:text-zinc-100">
              {localizedEventTitle}
            </span>
            <span>•</span>
            <span className="font-mono">{timingWindowText}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Glowing Inject Chaos Stress-Test Dropdown */}
          <div className="relative" ref={chaosMenuRef}>
            <motion.button
              type="button"
              data-testid="inject-chaos-btn"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setChaosMenuOpen((open) => !open)}
              aria-expanded={chaosMenuOpen}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow-[0_0_18px_rgba(244,63,94,0.35)] transition hover:brightness-110"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              {t.injectChaos}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  chaosMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </motion.button>

            {chaosMenuOpen && (
              <div
                role="menu"
                aria-label={t.chaosMenuHeading}
                className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 sm:w-80"
              >
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  {t.chaosMenuHeading}
                </div>
                <div className="space-y-1">
                  {localizedScenarios.map((scenario) => {
                    const isActive =
                      plan.warRoom.chaosEvent?.scenarioId === scenario.id;
                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setChaosMenuOpen(false);
                          onInjectChaos(scenario.id);
                        }}
                        className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                          isActive
                            ? 'border border-rose-500/30 bg-rose-500/10'
                            : 'hover:bg-slate-100 dark:hover:bg-zinc-900'
                        }`}
                      >
                        <span className="text-lg leading-none">{scenario.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                              {scenario.label}
                            </span>
                            <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                              {scenario.severityLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                            {scenario.shortDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? t.copied : t.copySummary}
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={onPrintPlan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Printer className="h-3.5 w-3.5" />
            {t.exportPrint}
          </motion.button>
        </div>
      </div>

      {/* Top Hero Strip: Cartoon Event Cover Banner (Date & Timing) + Live Weather Card */}
      <div className="no-print grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          className={`relative overflow-hidden rounded-2xl border shadow-lg lg:col-span-7 ${activeTheme.cardBorder}`}
        >
          <div className="relative h-48 w-full overflow-hidden sm:h-52">
            <img
              src={activeTheme.image}
              alt={localizedEventTitle}
              data-testid="dashboard-cover-image"
              className="animate-ken-burns h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/95 via-zinc-950/50 to-transparent" />

            <span
              aria-hidden="true"
              className="animate-sparkle pointer-events-none absolute left-[12%] top-[24%] h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]"
            />
            <span
              aria-hidden="true"
              style={{ animationDelay: '0.9s' }}
              className="animate-sparkle pointer-events-none absolute left-[42%] top-[18%] h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_#fcd34d]"
            />
            <span
              aria-hidden="true"
              style={{ animationDelay: '1.7s' }}
              className="animate-sparkle pointer-events-none absolute right-[16%] top-[24%] h-2 w-2 rounded-full bg-indigo-300 shadow-[0_0_10px_#a5b4fc]"
            />

            <div className="absolute inset-x-0 bottom-0 space-y-2 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur-sm">
                  <Sparkles className="h-3 w-3" />
                  {t.coverBannerBadge}
                </span>
                {clashCount === 0 && !isOverBudget ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur-sm">
                    <ShieldCheck className="h-3 w-3" />
                    {t.auditVerifiedPlan}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-rose-200 backdrop-blur-sm">
                    <AlertTriangle className="h-3 w-3" />
                    {t.riskOverrideActive}
                  </span>
                )}
                {plan.warRoom.chaosEvent && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200 backdrop-blur-sm">
                    {plan.warRoom.chaosEvent.emoji} {t.adaptedCountPill(adaptedTotal)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-white drop-shadow sm:text-xl">
                    {localizedEventTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-200">
                    {plan.weather.city} • {plan.input.guests} {t.guestsWord} •{' '}
                    {t.capLabel}{' '}
                    <span className="font-mono font-semibold text-emerald-300">
                      {formatMoney(plan.input.budget, plan.input.currency)}
                    </span>
                  </p>
                </div>

                <div
                  data-testid="banner-date-timing"
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] font-medium text-zinc-100 backdrop-blur-sm"
                >
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-cyan-300" />
                    {localizedDate}
                  </span>
                  <span className="text-zinc-500">|</span>
                  <span className="inline-flex items-center gap-1 font-mono text-amber-200">
                    <Clock className="h-3 w-3 text-amber-300" />
                    {timingWindowText}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <WeatherCard weather={plan.weather} />
        </div>
      </div>
    </div>
  );
}
