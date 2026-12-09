import { AnimatePresence, motion } from 'framer-motion';
import { Brain, CheckCircle2, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AgentWarRoom } from './components/AgentWarRoom';
import { ConfettiBurst } from './components/ConfettiBurst';
import { EventForm } from './components/EventForm';
import { Header } from './components/Header';
import { LivingAuroraBg } from './components/LivingAuroraBg';
import { PlanDashboard } from './components/PlanDashboard';
import { SettingsModal } from './components/SettingsModal';
import { WorkspaceBanner } from './components/WorkspaceBanner';
import {
  AGENT_AVATARS,
  EVENT_ARTWORK_CARDS,
  getEventTheme,
} from './data/eventArtwork';
import { applyChaosScenario } from './engine/chaosEngine';
import { generatePlanWithGemini } from './engine/geminiEngine';
import { INITIAL_EVENT_INPUT } from './engine/presets';
import { generateSimulatedPlan } from './engine/simulationEngine';
import { fetchWeatherForLocationHierarchy } from './engine/weatherService';
import { useLanguage } from './i18n/LanguageContext';
import {
  AuditDecision,
  ChaosScenarioId,
  EngineMode,
  EventInput,
  EventPlan,
  ScriptLanguage,
  WeatherReport,
} from './types/planner';

const STORAGE_PLAN_KEY = 'agent-trio-plan-v7';
const STORAGE_THEME_KEY = 'agent-trio-theme-v1';
const STORAGE_ENGINE_KEY = 'agent-trio-engine-v1';
const STORAGE_API_KEY = 'agent-trio-gemini-key-v1';

function rehydratePlanInLanguage(
  current: EventPlan,
  preChaos: EventPlan | null,
  nextLang: ScriptLanguage
): EventPlan {
  if (current.engineUsed !== 'simulation') {
    return current;
  }

  const completedIds = new Set(
    current.checklist.filter((c) => c.completed).map((c) => c.id)
  );
  const decisionMap = new Map(
    current.warRoom.auditIssues.map((i) => [i.id, i.decision])
  );

  const baseSource = current.warRoom.chaosEvent && preChaos ? preChaos : current;
  const freshBase = generateSimulatedPlan(
    baseSource.input,
    baseSource.weather,
    nextLang
  );

  let rebuilt: EventPlan = freshBase;
  if (current.warRoom.chaosEvent) {
    rebuilt = applyChaosScenario(
      freshBase,
      current.warRoom.chaosEvent.scenarioId,
      nextLang
    );
  }

  return {
    ...rebuilt,
    id: current.id,
    generatedAt: current.generatedAt,
    warRoom: {
      ...rebuilt.warRoom,
      auditIssues: rebuilt.warRoom.auditIssues.map((issue) => ({
        ...issue,
        decision: decisionMap.get(issue.id) ?? issue.decision,
      })),
    },
    checklist: rebuilt.checklist.map((task) => ({
      ...task,
      completed: completedIds.has(task.id),
    })),
  };
}

export function App() {
  const { language, t } = useLanguage();

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [engineMode, setEngineMode] = useState<EngineMode>(() => {
    const saved = localStorage.getItem(STORAGE_ENGINE_KEY);
    return saved === 'gemini' ? 'gemini' : 'simulation';
  });

  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem(STORAGE_API_KEY) || '';
  });

  const [plan, setPlan] = useState<EventPlan | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PLAN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as EventPlan;
      if (parsed?.input) {
        parsed.input.startTime = parsed.input.startTime || '10:00';
        parsed.input.endTime = parsed.input.endTime || '16:00';
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [activePage, setActivePage] = useState<'setup' | 'workspace'>(() =>
    plan ? 'workspace' : 'setup'
  );
  const [printScope, setPrintScope] = useState<'full' | 'script'>('full');

  const [preChaosPlan, setPreChaosPlan] = useState<EventPlan | null>(null);

  const [input, setInput] = useState<EventInput>(() => {
    if (plan?.input) return plan.input;
    return INITIAL_EVENT_INPUT;
  });

  const [visibleStage, setVisibleStage] = useState<number>(() => (plan ? 4 : 0));
  const [isAnimating, setIsAnimating] = useState(false);
  const [isChaosFlashing, setIsChaosFlashing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const timersRef = useRef<number[]>([]);
  const warRoomRef = useRef<HTMLDivElement>(null);
  const prevLangRef = useRef<ScriptLanguage>(language);

  const activeMood = getEventTheme(input.eventType);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (plan) {
      localStorage.setItem(STORAGE_PLAN_KEY, JSON.stringify(plan));
    } else {
      localStorage.removeItem(STORAGE_PLAN_KEY);
    }
  }, [plan]);

  useEffect(() => {
    if (prevLangRef.current === language) return;
    prevLangRef.current = language;

    const currentPreChaos = preChaosPlan;
    setPlan((prev) =>
      prev ? rehydratePlanInLanguage(prev, currentPreChaos, language) : prev
    );
    setPreChaosPlan((prev) =>
      prev ? rehydratePlanInLanguage(prev, null, language) : prev
    );
  }, [language, preChaosPlan]);

  const clearAnimationTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAnimationTimers();
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const runWarRoomAnimation = () => {
    clearAnimationTimers();
    setIsAnimating(true);
    setVisibleStage(1);

    const t2 = window.setTimeout(() => setVisibleStage(2), 700);
    const t3 = window.setTimeout(() => setVisibleStage(3), 1450);
    const t4 = window.setTimeout(() => {
      setVisibleStage(4);
      setIsAnimating(false);
      setConfettiKey((k) => k + 1);
    }, 2300);

    timersRef.current = [t2, t3, t4];
  };

  const handleSkipAnimation = () => {
    clearAnimationTimers();
    setVisibleStage(4);
    setIsAnimating(false);
    setConfettiKey((k) => k + 1);
  };

  const handleRunPlan = async (
    overrideInput?: EventInput,
    prefetchedWeather?: WeatherReport
  ) => {
    const targetInput = overrideInput ?? input;
    setIsGenerating(true);
    setPreChaosPlan(null);
    setIsChaosFlashing(false);

    const weather =
      prefetchedWeather ?? (await fetchWeatherForLocationHierarchy(targetInput));

    let generated: EventPlan;
    if (engineMode === 'gemini' && apiKey.trim()) {
      generated = await generatePlanWithGemini(
        targetInput,
        apiKey,
        weather,
        language
      );
    } else {
      generated = generateSimulatedPlan(targetInput, weather, language);
    }

    setPlan(generated);
    setIsGenerating(false);
    setActivePage('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    runWarRoomAnimation();
  };

  const handleRequestPrint = (scope: 'full' | 'script') => {
    setPrintScope(scope);
    window.setTimeout(() => window.print(), 40);
  };

  const handleUpdateBudgetItem = (id: string, nextAmount: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        budget: prev.budget.map((b) =>
          b.id === id ? { ...b, amount: nextAmount } : b
        ),
      };
    });
  };

  const handleRebalanceBudget = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      const fresh = generateSimulatedPlan(prev.input, prev.weather, language);
      return {
        ...prev,
        budget: fresh.budget,
      };
    });
    showToast(t.toastBudgetReset);
  };

  const handleToggleTask = (id: string) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.map((task) =>
          task.id === id ? { ...task, completed: !task.completed } : task
        ),
      };
    });
  };

  const handleAuditDecisionChange = (issueId: string, decision: AuditDecision) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nextIssues = prev.warRoom.auditIssues.map((issue) =>
        issue.id === issueId ? { ...issue, decision } : issue
      );
      if (
        decision === 'apply' &&
        nextIssues.every((i) => i.decision === 'apply')
      ) {
        setConfettiKey((k) => k + 1);
      }
      return {
        ...prev,
        warRoom: {
          ...prev.warRoom,
          auditIssues: nextIssues,
        },
      };
    });
    showToast(decision === 'ignore' ? t.toastRiskIgnored : t.toastRiskRestored);
  };

  const handleInjectChaos = (scenarioId: ChaosScenarioId) => {
    if (!plan) return;
    const base = preChaosPlan ?? plan;
    if (!preChaosPlan) {
      setPreChaosPlan(plan);
    }

    const adaptedPlan = applyChaosScenario(base, scenarioId, language);
    setPlan(adaptedPlan);
    setInput(adaptedPlan.input);
    setVisibleStage(4);
    setIsAnimating(false);

    setIsChaosFlashing(true);
    const tFlash = window.setTimeout(() => {
      setIsChaosFlashing(false);
    }, 1100);
    timersRef.current.push(tFlash);

    warRoomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    if (adaptedPlan.warRoom.chaosEvent) {
      showToast(
        t.toastChaosAdapted(
          adaptedPlan.warRoom.chaosEvent.emoji,
          adaptedPlan.warRoom.chaosEvent.label
        )
      );
    }
  };

  const handleClearChaos = () => {
    if (!preChaosPlan) return;
    setPlan(preChaosPlan);
    setInput(preChaosPlan.input);
    setPreChaosPlan(null);
    setIsChaosFlashing(false);
    showToast(t.toastPreChaosRestored);
  };

  const handleSaveSettings = (mode: EngineMode, key: string) => {
    setEngineMode(mode);
    setApiKey(key);
    localStorage.setItem(STORAGE_ENGINE_KEY, mode);
    if (key) {
      localStorage.setItem(STORAGE_API_KEY, key);
    } else {
      localStorage.removeItem(STORAGE_API_KEY);
    }
    showToast(mode === 'gemini' && key ? t.toastEngineGemini : t.toastEngineDemo);
  };

  const handleReset = () => {
    clearAnimationTimers();
    setPlan(null);
    setPreChaosPlan(null);
    setActivePage('setup');
    setVisibleStage(0);
    setIsAnimating(false);
    setIsChaosFlashing(false);
    setInput(INITIAL_EVENT_INPUT);
    localStorage.removeItem(STORAGE_PLAN_KEY);
    showToast(t.toastWorkspaceReset);
  };

  return (
    <div className="relative min-h-screen bg-slate-50 bg-subtle-grid text-slate-900 dark:bg-[#09090b] dark:text-zinc-100">
      {/* Animated Living Aurora Mesh Gradient Background */}
      <LivingAuroraBg />

      {/* Dynamic Event Mood Ambient Backdrop */}
      <div
        aria-hidden="true"
        className={`no-print pointer-events-none fixed inset-x-0 top-0 z-0 h-[420px] bg-gradient-to-b ${activeMood.ambientGlow} opacity-85 blur-3xl transition-all duration-700`}
      />

      {/* Dramatic Red Screen-Edge Pulse when Inject Chaos Triggers */}
      {isChaosFlashing && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.9, 0.35, 0.85, 0] }}
          transition={{ duration: 1.05 }}
          className="no-print pointer-events-none fixed inset-0 z-40 shadow-[inset_0_0_90px_rgba(244,63,94,0.75)]"
        />
      )}

      <ConfettiBurst triggerKey={confettiKey} />

      <Header
        theme={theme}
        onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
        engineMode={engineMode}
        hasApiKey={Boolean(apiKey.trim())}
        onOpenSettings={() => setSettingsOpen(true)}
        onReset={handleReset}
        hasPlan={Boolean(plan)}
      />

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
        <AnimatePresence mode="wait">
          {activePage === 'setup' || !plan ? (
            <motion.div
              key="page-setup"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.28 }}
              className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
            >
              {/* Page 1 Left Column: Visual Showcase + 3 Floating Agent Mascots + Clickable Mood Preview */}
              <div className="no-print space-y-4 lg:col-span-5">
                <div
                  className={`relative overflow-hidden rounded-2xl border bg-white/85 p-5 shadow-xl shadow-indigo-950/15 backdrop-blur-xl transition-colors duration-500 dark:bg-zinc-950/80 ${activeMood.cardBorder}`}
                >
                  <span
                    aria-hidden="true"
                    className="animate-sparkle pointer-events-none absolute right-8 top-5 h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]"
                  />
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: '1.1s' }}
                    className="animate-sparkle pointer-events-none absolute right-20 top-12 h-1.5 w-1.5 rounded-full bg-fuchsia-400 shadow-[0_0_10px_#e879f9]"
                  />

                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-3 py-1 text-[11px] font-bold text-white shadow-sm ${activeMood.accentGradient}`}
                  >
                    <Sparkles className="h-3 w-3" />
                    {activeMood.moodLabels[language]}
                  </div>

                  <h2 className="mt-3 bg-gradient-to-r from-slate-900 via-indigo-700 to-cyan-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent dark:from-white dark:via-indigo-200 dark:to-cyan-300 sm:text-2xl">
                    {t.heroTitle}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                    {t.heroBodyPrefix}
                  </p>

                  {/* 3 Floating Cartoon Agent Mascots with Glowing Neon Rings */}
                  <div className="mt-4 space-y-2.5">
                    <motion.div
                      whileHover={{ x: 4, scale: 1.01 }}
                      className="flex items-center gap-3 rounded-xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 to-transparent p-2.5 shadow-sm"
                    >
                      <div className="relative shrink-0">
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-xl bg-indigo-500/35 blur-sm"
                        />
                        <img
                          src={AGENT_AVATARS.mastermind}
                          alt={t.heroMastermindRole}
                          className="animate-float relative h-11 w-11 rounded-xl border border-indigo-400/70 object-cover shadow-md"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          <Brain className="h-3.5 w-3.5 shrink-0" />
                          {t.heroMastermindRole}
                        </div>
                        <p className="truncate text-[11px] text-slate-600 dark:text-zinc-400">
                          {t.heroMastermindDesc}
                        </p>
                      </div>
                    </motion.div>

                    <motion.div
                      whileHover={{ x: 4, scale: 1.01 }}
                      className="flex items-center gap-3 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-transparent p-2.5 shadow-sm"
                    >
                      <div className="relative shrink-0">
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-xl bg-cyan-500/35 blur-sm"
                        />
                        <img
                          src={AGENT_AVATARS.workhorse}
                          alt={t.heroWorkhorseRole}
                          className="animate-float-delay-1 relative h-11 w-11 rounded-xl border border-cyan-400/70 object-cover shadow-md"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400">
                          <Zap className="h-3.5 w-3.5 shrink-0" />
                          {t.heroWorkhorseRole}
                        </div>
                        <p className="truncate text-[11px] text-slate-600 dark:text-zinc-400">
                          {t.heroWorkhorseDesc}
                        </p>
                      </div>
                    </motion.div>

                    <motion.div
                      whileHover={{ x: 4, scale: 1.01 }}
                      className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-gradient-to-r from-rose-500/10 to-transparent p-2.5 shadow-sm"
                    >
                      <div className="relative shrink-0">
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-xl bg-rose-500/35 blur-sm"
                        />
                        <img
                          src={AGENT_AVATARS.advocate}
                          alt={t.heroAdvocateRole}
                          className="animate-float-delay-2 relative h-11 w-11 rounded-xl border border-rose-400/70 object-cover shadow-md"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          {t.heroAdvocateRole}
                        </div>
                        <p className="truncate text-[11px] text-slate-600 dark:text-zinc-400">
                          {t.heroAdvocateDesc}
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </div>

                {/* Compact Clickable Cartoon Event Mood Preview Strip */}
                <section
                  aria-label={t.galleryHeading}
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-3.5 shadow-md backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/75"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {t.galleryHeading}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r px-2 py-0.5 text-[9px] font-bold text-white ${activeMood.accentGradient}`}
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      {activeMood.moodLabels[language]}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {EVENT_ARTWORK_CARDS.map((card, idx) => {
                      const isActive = activeMood.id === card.id;
                      return (
                        <motion.button
                          key={card.id}
                          type="button"
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.05 * idx }}
                          whileHover={{ y: -4, scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            setInput((prev) => ({
                              ...prev,
                              eventType: card.defaultEventType,
                            }))
                          }
                          className={`group overflow-hidden rounded-xl border text-left transition-all ${
                            isActive
                              ? card.mood.activeRing
                              : 'border-slate-200 hover:border-indigo-400/70 dark:border-zinc-800'
                          }`}
                        >
                          <div className="aspect-video w-full overflow-hidden">
                            <img
                              src={card.image}
                              alt={card.labels[language]}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="bg-white/95 px-1.5 py-1 dark:bg-zinc-900/95">
                            <span className="block truncate text-[10px] font-semibold text-slate-900 dark:text-zinc-100">
                              {card.labels[language]}
                            </span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Page 1 Right Column: Compact Glass Form */}
              <div className="lg:col-span-7">
                <EventForm
                  input={input}
                  onChange={setInput}
                  onSubmit={handleRunPlan}
                  onNotify={showToast}
                  isRunning={isGenerating}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="page-workspace"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              {/* Page 2 Top: Action Bar, Cover Banner (Date + Timing) & Live Weather Card */}
              <WorkspaceBanner
                plan={plan}
                liveEventType={input.eventType}
                onBackToEdit={() => {
                  setActivePage('setup');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onInjectChaos={handleInjectChaos}
                onPrintPlan={() => handleRequestPrint('full')}
                onNotify={showToast}
              />

              {/* Live Agent War Room (with Risk-O-Meter & Cartoon Debate) */}
              <div ref={warRoomRef}>
                <AgentWarRoom
                  plan={plan}
                  visibleStage={visibleStage}
                  isAnimating={isAnimating}
                  isChaosFlashing={isChaosFlashing}
                  onSkipAnimation={handleSkipAnimation}
                  onReplay={runWarRoomAnimation}
                  onAuditDecisionChange={handleAuditDecisionChange}
                  onClearChaos={preChaosPlan ? handleClearChaos : undefined}
                />
              </div>

              {/* 4-Tab Interactive Plan Dashboard Below War Room */}
              {visibleStage >= 4 && (
                <PlanDashboard
                  plan={plan}
                  liveEventType={input.eventType}
                  printScope={printScope}
                  onRequestPrint={handleRequestPrint}
                  onUpdateBudgetItem={handleUpdateBudgetItem}
                  onRebalanceBudget={handleRebalanceBudget}
                  onToggleTask={handleToggleTask}
                  onNotify={showToast}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        engineMode={engineMode}
        apiKey={apiKey}
        onSave={handleSaveSettings}
      />

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl dark:bg-zinc-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
