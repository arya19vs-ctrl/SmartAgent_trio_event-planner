import { useLanguage } from '../i18n/LanguageContext';
import { AnimatedNumber } from './AnimatedNumber';

interface RiskOMeterProps {
  score: number; // 0 - 100
  subtitle?: string;
}

export function RiskOMeter({ score, subtitle }: RiskOMeterProps) {
  const { t } = useLanguage();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const isHigh = clamped >= 50;
  const isModerate = clamped >= 20 && clamped < 50;

  const strokeColor = isHigh
    ? '#f43f5e'
    : isModerate
    ? '#f59e0b'
    : '#10b981';

  const badgeText = isHigh
    ? t.riskHigh
    : isModerate
    ? t.riskElevated
    : t.riskPassed;

  const badgeClass = isHigh
    ? 'border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-300'
    : isModerate
    ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300'
    : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';

  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/80"
      aria-label={`${t.riskOMeterTitle}: ${clamped}% (${badgeText})`}
    >
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
        <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="5.5"
            className="text-slate-200 dark:text-zinc-800"
          />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <AnimatedNumber
          value={clamped}
          formatter={(v) => `${v}%`}
          className="absolute font-mono text-xs font-bold text-slate-900 dark:text-zinc-100"
        />
      </div>

      <div className="min-w-[116px]">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          {t.riskOMeterTitle}
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
          >
            {badgeText}
          </span>
        </div>
        {subtitle && (
          <p className="mt-1 text-[10px] text-slate-500 dark:text-zinc-400">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
