import { Languages, Moon, RotateCcw, Settings, Sparkles, Sun } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { EngineMode, ScriptLanguage } from '../types/planner';

interface HeaderProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  engineMode: EngineMode;
  hasApiKey: boolean;
  onOpenSettings: () => void;
  onReset: () => void;
  hasPlan: boolean;
}

const LANGUAGES: { code: ScriptLanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
];

export function Header({
  theme,
  onToggleTheme,
  engineMode,
  hasApiKey,
  onOpenSettings,
  onReset,
  hasPlan,
}: HeaderProps) {
  const { language, setLanguage, t } = useLanguage();
  const isLiveGemini = engineMode === 'gemini' && hasApiKey;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#09090b]/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-rose-500 p-[1.5px] shadow-sm">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-white dark:bg-zinc-950">
              <Sparkles className="h-4 w-4 text-indigo-500" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-base">
                {t.appTitle}
              </h1>
              <span className="hidden rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 sm:inline-flex">
                {t.appBadge}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Language Navbar Toggle (EN | हिंदी | मराठी) */}
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/90 p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
            role="group"
            aria-label="Language"
          >
            <Languages className="ml-1.5 h-3.5 w-3.5 text-indigo-500" />
            {LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={active}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
            title={t.settingsTitle}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLiveGemini
                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                  : 'bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.7)]'
              }`}
            />
            <span className="hidden sm:inline">
              {isLiveGemini ? t.engineGemini : t.engineDemo}
            </span>
            <Settings className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
          </button>

          {hasPlan && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.reset}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={t.toggleThemeLabel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
