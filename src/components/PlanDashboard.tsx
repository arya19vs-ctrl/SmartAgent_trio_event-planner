import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ListChecks,
  MapPin,
  Mic,
  PieChart as PieChartIcon,
  Printer,
  RotateCcw,
  Scissors,
  Square,
  User,
  Wallet,
  Wand2,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getEventTheme } from '../data/eventArtwork';
import {
  buildAnchorScript,
  DEFAULT_SCRIPT_OPTIONS,
} from '../engine/anchorScriptEngine';
import { formatMoney, localizeEventType } from '../engine/presets';
import {
  computeDurationLabel,
  countScheduleClashes,
  formatMinutes12h,
  timeToMinutes,
} from '../engine/simulationEngine';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AnchorScriptOptions,
  BudgetCategory,
  ChecklistTask,
  EventPlan,
  PriorityLevel,
  ScriptLength,
  ScriptTone,
} from '../types/planner';
import { AnimatedNumber } from './AnimatedNumber';

type DashboardTab = 'schedule' | 'budget' | 'checklist' | 'script';
type ChartKind = 'donut' | 'bar';

interface PlanDashboardProps {
  plan: EventPlan;
  liveEventType?: string;
  printScope: 'full' | 'script';
  onRequestPrint: (scope: 'full' | 'script') => void;
  onUpdateBudgetItem: (id: string, nextAmount: number) => void;
  onRebalanceBudget: () => void;
  onToggleTask: (id: string) => void;
  onNotify: (message: string) => void;
}

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  High: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  Medium: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  Low: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

export function PlanDashboard({
  plan,
  liveEventType,
  printScope,
  onRequestPrint,
  onUpdateBudgetItem,
  onRebalanceBudget,
  onToggleTask,
  onNotify,
}: PlanDashboardProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<DashboardTab>('schedule');
  const [chartKind, setChartKind] = useState<ChartKind>('donut');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [copiedScript, setCopiedScript] = useState(false);
  const [scriptOptions, setScriptOptions] = useState<AnchorScriptOptions>(
    DEFAULT_SCRIPT_OPTIONS
  );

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
        ? {
            ...slot,
            startTime: slot.v1StartTime,
            endTime: slot.v1EndTime,
          }
        : slot
    );
  }, [plan.schedule, ignoreScheduleAudit]);

  const effectiveBudget = useMemo(() => {
    if (!ignoreBudgetAudit) return plan.budget;
    return plan.budget.map((b) => ({
      ...b,
      amount: b.v1Amount,
    }));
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

  const budgetDelta = plan.input.budget - totalAllocated;
  const isOverBudget = budgetDelta < 0;

  const completedTasks = useMemo(
    () => effectiveChecklist.filter((t) => t.completed).length,
    [effectiveChecklist]
  );
  const completionPct =
    effectiveChecklist.length > 0
      ? Math.round((completedTasks / effectiveChecklist.length) * 100)
      : 0;

  const groupedChecklist = useMemo(() => {
    const filtered =
      priorityFilter === 'All'
        ? effectiveChecklist
        : effectiveChecklist.filter((task) => task.priority === priorityFilter);

    const groups: Record<string, ChecklistTask[]> = {};
    for (const task of filtered) {
      if (!groups[task.category]) groups[task.category] = [];
      groups[task.category].push(task);
    }
    return Object.entries(groups);
  }, [effectiveChecklist, priorityFilter]);

  const chartData = useMemo(
    () =>
      effectiveBudget.map((b: BudgetCategory) => ({
        name: b.category.length > 18 ? `${b.category.slice(0, 17)}…` : b.category,
        fullName: b.category,
        amount: b.amount,
        pct: totalAllocated > 0 ? Number(((b.amount / totalAllocated) * 100).toFixed(1)) : 0,
        color: b.color,
      })),
    [effectiveBudget, totalAllocated]
  );

  const adaptedCount = useMemo(() => {
    const s = effectiveSchedule.filter((i) => i.adaptedByChaos).length;
    const b = effectiveBudget.filter((i) => i.adaptedByChaos).length;
    const c = effectiveChecklist.filter((i) => i.adaptedByChaos).length;
    return { schedule: s, budget: b, checklist: c, total: s + b + c };
  }, [effectiveSchedule, effectiveBudget, effectiveChecklist]);

  const anchorSections = useMemo(() => {
    const planForScript: EventPlan = {
      ...plan,
      schedule: effectiveSchedule,
    };
    return buildAnchorScript(planForScript, language, scriptOptions);
  }, [plan, effectiveSchedule, language, scriptOptions]);

  const handleCycleDraft = (delta: number) => {
    setScriptOptions((prev) => ({
      ...prev,
      draftIndex: (((prev.draftIndex + delta) % 3 + 3) % 3) as 0 | 1 | 2,
    }));
  };

  const handlePrintScriptOnly = () => {
    onRequestPrint('script');
  };

  const activeEventName = (liveEventType ?? plan.input.eventType).trim() || plan.input.eventType;
  const localizedEventTitle = localizeEventType(activeEventName, language);
  const langDisplayName = t.languageDisplayNames[language];
  const activeTheme = getEventTheme(activeEventName);

  const handleCopyScript = async () => {
    const lines: string[] = [
      `${t.tabAnchorScript} — ${localizedEventTitle} (${langDisplayName})`,
      `${plan.weather.city} | ${plan.input.guests} ${t.guestsWord}`,
      ``,
    ];

    for (const sec of anchorSections) {
      lines.push(`=== ${sec.title} [${sec.timingCue}] ===`);
      lines.push(`(${t.stageDirectionPrefix} ${sec.stageDirection})`);
      lines.push(sec.spokenText);
      if (sec.transitions && sec.transitions.length > 0) {
        for (const tr of sec.transitions) {
          lines.push(`  • ${tr.slotTime} | ${tr.sessionTitle} (${tr.location})`);
          lines.push(`    ${tr.cueLine}`);
        }
      }
      lines.push('');
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedScript(true);
      onNotify(t.toastScriptCopied(langDisplayName));
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      onNotify(t.toastClipboardUnavailable);
    }
  };

  return (
    <section
      className={`print-container overflow-hidden rounded-2xl border bg-white/95 shadow-lg transition-all duration-500 dark:bg-zinc-950/90 ${activeTheme.cardBorder}`}
    >
      {/* 4 Clean Interactive Tabs */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 dark:border-zinc-800/80 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'schedule'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5 text-indigo-500" />
              {t.tabSchedule}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-zinc-700">
                {effectiveSchedule.length}
              </span>
              {adaptedCount.schedule > 0 && (
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('budget')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'budget'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Wallet className="h-3.5 w-3.5 text-cyan-500" />
              {t.tabBudget}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-zinc-700">
                {effectiveBudget.length}
              </span>
              {adaptedCount.budget > 0 && (
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('checklist')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'checklist'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5 text-emerald-500" />
              {t.tabChecklist}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-zinc-700">
                {completedTasks}/{effectiveChecklist.length}
              </span>
              {adaptedCount.checklist > 0 && (
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('script')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'script'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Mic className="h-3.5 w-3.5 text-rose-500" />
              {t.tabAnchorScript}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-zinc-700">
                {langDisplayName}
              </span>
              {plan.warRoom.chaosEvent && (
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
              )}
            </button>
          </div>

          {activeTab === 'schedule' && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                clashCount === 0
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              {clashCount === 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              {clashCount === 0 ? t.zeroClashesVerified : t.clashesDetected(clashCount)}
            </span>
          )}

          {activeTab === 'budget' && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold ${
                isOverBudget
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {isOverBudget ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  {t.overBudgetBy(formatMoney(Math.abs(budgetDelta), plan.input.currency))}
                </>
              ) : budgetDelta === 0 ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t.exactCapMatch(formatMoney(totalAllocated, plan.input.currency))}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t.unallocatedSurplus(formatMoney(budgetDelta, plan.input.currency))}
                </>
              )}
            </span>
          )}

          {activeTab === 'checklist' && (
            <AnimatedNumber
              value={completionPct}
              formatter={(v) => t.percentReady(v)}
              className="font-mono text-xs font-semibold text-slate-600 dark:text-zinc-300"
            />
          )}

          {activeTab === 'script' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <Mic className="h-3.5 w-3.5" />
              {langDisplayName}
            </span>
          )}
        </div>

        {/* Tab Content (Screen) with Smooth AnimatePresence Transitions */}
        <div className="no-print overflow-hidden p-5 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {/* TAB 1: SCHEDULE */}
          {activeTab === 'schedule' && (
            <div className="space-y-3">
              {effectiveSchedule.map((slot, index) => {
                const start12 = formatMinutes12h(timeToMinutes(slot.startTime), language);
                const end12 = formatMinutes12h(timeToMinutes(slot.endTime), language);
                const duration = computeDurationLabel(
                  slot.startTime,
                  slot.endTime,
                  language
                );

                return (
                  <div
                    key={slot.id}
                    className={`relative flex flex-col gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-start sm:gap-5 ${
                      slot.adaptedByChaos
                        ? 'border-cyan-500/50 bg-cyan-500/[0.06] shadow-[0_0_16px_rgba(6,182,212,0.12)]'
                        : slot.wasRevised && !ignoreScheduleAudit
                        ? 'border-emerald-500/30 bg-emerald-500/[0.03] dark:bg-emerald-500/[0.05]'
                        : 'border-slate-200 bg-slate-50/50 dark:border-zinc-800/90 dark:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex shrink-0 items-center justify-between sm:w-48 sm:flex-col sm:items-start">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-500/15 text-[10px] text-indigo-600 dark:text-indigo-400">
                          {index + 1}
                        </span>
                        {start12} – {end12}
                      </div>
                      <span className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-500 shadow-sm dark:bg-zinc-900 dark:text-zinc-400">
                        <Clock className="h-3 w-3 text-cyan-500" />
                        {duration}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                          {slot.title}
                        </h3>
                        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {slot.track}
                        </span>
                        {slot.adaptedByChaos && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-700 shadow-[0_0_10px_rgba(34,211,238,0.3)] dark:text-cyan-300">
                            <Zap className="h-3 w-3" />
                            {t.adaptedBadge}
                          </span>
                        )}
                        {slot.wasRevised && !ignoreScheduleAudit && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            {t.conflictResolvedBadge}
                          </span>
                        )}
                        {slot.wasRevised && ignoreScheduleAudit && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="h-3 w-3" />
                            {t.v1OverlapActiveBadge}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
                        {slot.description}
                      </p>

                      {slot.adaptationNote && (
                        <p className="mt-1.5 text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                          ⚡ {t.chaosAdaptationPrefix} {slot.adaptationNote}
                        </p>
                      )}

                      {slot.revisionNote && !ignoreScheduleAudit && (
                        <p className="mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          ↳ {t.auditFixPrefix} {slot.revisionNote}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-rose-500" />
                          {slot.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3 text-indigo-500" />
                          {slot.owner}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: BUDGET SPLIT */}
          {activeTab === 'budget' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40 lg:col-span-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.allocationVizTitle}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.allocationVizSub}
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
                    <button
                      type="button"
                      onClick={() => setChartKind('donut')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                        chartKind === 'donut'
                          ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500'
                      }`}
                    >
                      <PieChartIcon className="h-3 w-3" />
                      {t.donutLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartKind('bar')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                        chartKind === 'bar'
                          ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500'
                      }`}
                    >
                      <BarChart3 className="h-3 w-3" />
                      {t.barLabel}
                    </button>
                  </div>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartKind === 'donut' ? (
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="amount"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={95}
                          paddingAngle={3}
                        >
                          {chartData.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={entry.color} stroke="transparent" />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) =>
                            formatMoney(value, plan.input.currency)
                          }
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid rgba(148,163,184,0.25)',
                            backgroundColor: '#18181b',
                            color: '#f4f4f5',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    ) : (
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10, fill: '#94a3b8' }}
                          angle={-22}
                          textAnchor="end"
                          interval={0}
                        />
                        <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                        <Tooltip
                          formatter={(value: number) =>
                            formatMoney(value, plan.input.currency)
                          }
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid rgba(148,163,184,0.25)',
                            backgroundColor: '#18181b',
                            color: '#f4f4f5',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                          {chartData.map((entry, idx) => (
                            <Cell key={`bar-${idx}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>

                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {chartData.map((entry) => (
                    <div
                      key={entry.fullName}
                      className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] dark:bg-zinc-950/70"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="truncate text-slate-700 dark:text-zinc-300">
                          {entry.fullName}
                        </span>
                      </div>
                      <span className="ml-2 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                        {entry.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.itemizedBreakdownTitle}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {ignoreBudgetAudit
                        ? t.itemizedBreakdownSubIgnored
                        : t.sliderHint}
                    </p>
                  </div>

                  {budgetDelta !== 0 && !ignoreBudgetAudit && (
                    <button
                      type="button"
                      onClick={onRebalanceBudget}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-500/20 dark:text-indigo-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t.resetVerifiedSplit}
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {effectiveBudget.map((item) => {
                    const pct =
                      totalAllocated > 0
                        ? ((item.amount / totalAllocated) * 100).toFixed(1)
                        : '0.0';
                    const sliderMax = Math.max(
                      plan.input.budget,
                      Math.round(item.amount * 1.5),
                      1000
                    );

                    return (
                      <div
                        key={item.id}
                        className={`cartoon-card-hover rounded-xl border p-3.5 transition ${
                          item.adaptedByChaos
                            ? 'border-cyan-500/50 bg-cyan-500/[0.06] shadow-[0_0_16px_rgba(6,182,212,0.1)]'
                            : 'border-slate-200 bg-slate-50/70 hover:border-indigo-400/50 dark:border-zinc-800 dark:bg-zinc-900/60'
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                                {item.category}
                              </span>
                              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                                {pct}%
                              </span>
                              {item.adaptedByChaos && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-700 shadow-[0_0_10px_rgba(34,211,238,0.3)] dark:text-cyan-300">
                                  <Zap className="h-3 w-3" />
                                  {t.adaptedBadge}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                              {item.notes}
                            </p>
                            {item.adaptationNote && (
                              <p className="mt-1 text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                                ⚡ {item.adaptationNote}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                                {plan.input.currency === 'INR' ? '₹' : '$'}
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={100}
                                disabled={ignoreBudgetAudit}
                                aria-label={item.category}
                                value={item.amount}
                                onChange={(e) =>
                                  onUpdateBudgetItem(
                                    item.id,
                                    Math.max(0, Math.round(Number(e.target.value) || 0))
                                  )
                                }
                                className="w-32 rounded-lg border border-slate-200 bg-white py-1.5 pl-6 pr-2.5 text-right font-mono text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Interactive Budget Range Slider */}
                        <div className="mt-3 flex items-center gap-3">
                          <input
                            type="range"
                            min={0}
                            max={sliderMax}
                            step={100}
                            disabled={ignoreBudgetAudit}
                            aria-label={`${item.category} slider`}
                            value={item.amount}
                            onChange={(e) =>
                              onUpdateBudgetItem(
                                item.id,
                                Math.max(0, Math.round(Number(e.target.value) || 0))
                              )
                            }
                            style={{ accentColor: item.color }}
                            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-800"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                    {t.totalAllocatedVsCap(
                      formatMoney(plan.input.budget, plan.input.currency)
                    )}
                  </span>
                  <AnimatedNumber
                    value={totalAllocated}
                    formatter={(v) => formatMoney(v, plan.input.currency)}
                    className={`font-mono text-sm font-bold ${
                      isOverBudget
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {t.readinessTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      {t.readinessProgressSub(completedTasks, effectiveChecklist.length)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setPriorityFilter(level)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          priorityFilter === level
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                        }`}
                      >
                        {level === 'All' ? t.filterAll : t.priorityLabels[level]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                  <motion.div
                    initial={false}
                    animate={{ width: `${completionPct}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 22 }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {groupedChecklist.map(([category, tasks]) => (
                  <div
                    key={category}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        {category}
                      </h4>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                        {tasks.filter((task) => task.completed).length}/{tasks.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                            task.completed
                              ? 'border-emerald-500/25 bg-emerald-500/[0.04] opacity-75'
                              : task.adaptedByChaos
                              ? 'border-cyan-500/50 bg-cyan-500/[0.07] shadow-[0_0_12px_rgba(6,182,212,0.12)] hover:border-cyan-400'
                              : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-indigo-500/40'
                          }`}
                        >
                          {task.completed ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
                          )}

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-medium leading-snug ${
                                task.completed
                                  ? 'text-slate-500 line-through dark:text-zinc-500'
                                  : 'text-slate-900 dark:text-zinc-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLES[task.priority]}`}
                              >
                                {t.priorityLabels[task.priority]}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                                {task.dueLabel}
                              </span>
                              {task.adaptedByChaos && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                                  <Zap className="h-2.5 w-2.5" />
                                  {t.adaptedBadge}
                                </span>
                              )}
                              {task.addedByAudit && (
                                <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                                  {t.addedByAudit}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: INTERACTIVE ANCHOR SCRIPT STUDIO */}
          {activeTab === 'script' && (
            <div className="space-y-4">
              {/* Top Header + Copy & Print Script Actions */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/60 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                    {t.anchorTitle(langDisplayName)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {t.anchorSubtitle(localizedEventTitle, plan.input.guests)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                  >
                    {copiedScript ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedScript ? t.scriptCopied : t.copyScript}
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintScriptOnly}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    {t.downloadPrintScript}
                  </button>
                </div>
              </div>

              {/* Interactive Gemini/ChatGPT-Style Controls Toolbar */}
              <div className="space-y-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.03] p-4 dark:bg-indigo-500/[0.05]">
                {/* Length & Tone Rows */}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {t.scriptLengthLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['short', 'medium', 'long'] as ScriptLength[]).map((len) => (
                        <button
                          key={len}
                          type="button"
                          onClick={() =>
                            setScriptOptions((prev) => ({ ...prev, length: len }))
                          }
                          aria-pressed={scriptOptions.length === len}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            scriptOptions.length === len
                              ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                          }`}
                        >
                          {t.scriptLengthOptions[len]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {t.scriptToneLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        ['formal', 'energetic', 'warm', 'professional'] as ScriptTone[]
                      ).map((toneKey) => (
                        <button
                          key={toneKey}
                          type="button"
                          onClick={() =>
                            setScriptOptions((prev) => ({ ...prev, tone: toneKey }))
                          }
                          aria-pressed={scriptOptions.tone === toneKey}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            scriptOptions.tone === toneKey
                              ? 'border-cyan-500 bg-cyan-600 text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                          }`}
                        >
                          {t.scriptToneOptions[toneKey]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Refine Chips + Regenerate Draft 1/2/3 */}
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/60 pt-3 dark:border-zinc-800/80">
                  <div className="inline-flex items-center overflow-hidden rounded-full border border-indigo-500/35 bg-white dark:bg-zinc-950">
                    <button
                      type="button"
                      onClick={() => handleCycleDraft(-1)}
                      aria-label={t.prevDraftLabel}
                      className="px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleDraft(1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-zinc-900"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {t.regenerateNewOption}
                      <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px]">
                        {t.draftLabel(scriptOptions.draftIndex + 1, 3)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleDraft(1)}
                      aria-label={t.nextDraftLabel}
                      className="px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setScriptOptions((prev) => ({
                        ...prev,
                        includeIcebreaker: !prev.includeIcebreaker,
                      }))
                    }
                    aria-pressed={scriptOptions.includeIcebreaker}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      scriptOptions.includeIcebreaker
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                    }`}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {t.icebreakerChip}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setScriptOptions((prev) => ({
                        ...prev,
                        simplerWords: !prev.simplerWords,
                      }))
                    }
                    aria-pressed={scriptOptions.simplerWords}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      scriptOptions.simplerWords
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                    }`}
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    {t.simplerWordsChip}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {anchorSections.map((section) => (
                  <div
                    key={section.id}
                    className={`rounded-xl border p-4 transition sm:p-5 ${
                      section.isEmergency
                        ? 'border-rose-500/50 bg-gradient-to-br from-rose-500/[0.08] via-amber-500/[0.05] to-cyan-500/[0.06] shadow-[0_0_20px_rgba(244,63,94,0.12)]'
                        : 'border-slate-200 bg-slate-50/50 dark:border-zinc-800 dark:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                          {section.title}
                        </h4>
                        {section.isEmergency && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-700 shadow-[0_0_10px_rgba(34,211,238,0.3)] dark:text-cyan-300">
                            <Zap className="h-3 w-3" />
                            {t.liveAnnouncementTag}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                        <Clock className="h-3 w-3 text-indigo-500" />
                        {section.timingCue}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] italic text-slate-500 dark:text-zinc-400">
                      {t.stageDirectionPrefix} {section.stageDirection}
                    </p>

                    <blockquote className="mt-3 rounded-xl border border-slate-200/80 bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                      {section.spokenText}
                    </blockquote>

                    {section.transitions && section.transitions.length > 0 && (
                      <div className="mt-3 space-y-2.5">
                        {section.transitions.map((tr, idx) => (
                          <div
                            key={`${tr.slotTime}-${idx}`}
                            className="rounded-xl border border-slate-200/80 bg-white/90 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/90"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                                {tr.sessionTitle}
                              </span>
                              <div className="flex items-center gap-2 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                                <span>{tr.location}</span>
                                <span>•</span>
                                <span className="font-semibold text-slate-700 dark:text-zinc-300">
                                  {tr.slotTime}
                                </span>
                              </div>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                              {tr.cueLine}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Print-Only Comprehensive View (Full Plan or Script-Only) */}
        <div className="hidden print-only space-y-6 p-6">
          {printScope === 'full' && (
            <>
              <div className="print-break-inside-avoid">
                <h3 className="mb-2 border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wider">
                  {t.printScheduleHeading(clashCount)}
                </h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 text-slate-600">
                      <th className="py-1.5 pr-3">{t.printColTime}</th>
                      <th className="py-1.5 pr-3">{t.printColSession}</th>
                      <th className="py-1.5 pr-3">{t.printColLocation}</th>
                      <th className="py-1.5">{t.printColOwner}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {effectiveSchedule.map((slot) => (
                      <tr key={slot.id} className="border-b border-slate-200">
                        <td className="py-1.5 pr-3 font-mono">
                          {formatMinutes12h(timeToMinutes(slot.startTime), language)}–
                          {formatMinutes12h(timeToMinutes(slot.endTime), language)}
                        </td>
                        <td className="py-1.5 pr-3 font-medium">{slot.title}</td>
                        <td className="py-1.5 pr-3">{slot.location}</td>
                        <td className="py-1.5">{slot.owner}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="print-break-inside-avoid">
                <h3 className="mb-2 border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wider">
                  {t.printBudgetHeading(formatMoney(totalAllocated, plan.input.currency))}
                </h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 text-slate-600">
                      <th className="py-1.5 pr-3">{t.printColCategory}</th>
                      <th className="py-1.5 pr-3">{t.printColAmount}</th>
                      <th className="py-1.5 pr-3">{t.printColShare}</th>
                      <th className="py-1.5">{t.printColNotes}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {effectiveBudget.map((b) => (
                      <tr key={b.id} className="border-b border-slate-200">
                        <td className="py-1.5 pr-3 font-medium">{b.category}</td>
                        <td className="py-1.5 pr-3 font-mono">
                          {formatMoney(b.amount, plan.input.currency)}
                        </td>
                        <td className="py-1.5 pr-3 font-mono">
                          {totalAllocated > 0
                            ? ((b.amount / totalAllocated) * 100).toFixed(1)
                            : '0.0'}
                          %
                        </td>
                        <td className="py-1.5">{b.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="print-break-inside-avoid">
                <h3 className="mb-2 border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wider">
                  {t.printChecklistHeading(completedTasks, effectiveChecklist.length)}
                </h3>
                <ul className="space-y-1 text-xs">
                  {effectiveChecklist.map((task) => (
                    <li key={task.id}>
                      [{task.completed ? 'x' : ' '}]{' '}
                      <strong>({t.priorityLabels[task.priority]})</strong> {task.title} —{' '}
                      <em>{task.dueLabel}</em>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div className="print-break-inside-avoid">
            <h3 className="mb-2 border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wider">
              {t.printScriptHeading(langDisplayName)} •{' '}
              {t.scriptLengthOptions[scriptOptions.length]} •{' '}
              {t.scriptToneOptions[scriptOptions.tone]} •{' '}
              {t.draftLabel(scriptOptions.draftIndex + 1, 3)}
            </h3>
            <div className="space-y-3 text-xs">
              {anchorSections.map((sec) => (
                <div key={sec.id} className="border-l-2 border-slate-400 pl-3">
                  <p className="font-bold">
                    {sec.title} ({sec.timingCue})
                  </p>
                  <p className="mt-0.5 text-slate-700">{sec.spokenText}</p>
                  {sec.transitions && sec.transitions.length > 0 && (
                    <ul className="mt-1 space-y-1 pl-3">
                      {sec.transitions.map((tr, i) => (
                        <li key={i}>
                          <strong>{tr.slotTime}</strong> — {tr.sessionTitle}: {tr.cueLine}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
  );
}
