import { Cloud, CloudRain, Flame, MapPin, Sun, Thermometer } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { WeatherReport } from '../types/planner';

interface WeatherCardProps {
  weather: WeatherReport;
}

export function WeatherCard({ weather }: WeatherCardProps) {
  const { t } = useLanguage();

  const isRainy = weather.condition === 'rainy';
  const isHot = weather.condition === 'hot';
  const isCloudy = weather.condition === 'cloudy';

  const cardStyle = isRainy
    ? 'border-cyan-500/35 bg-cyan-500/[0.06]'
    : isHot
    ? 'border-amber-500/40 bg-amber-500/[0.06]'
    : 'border-emerald-500/25 bg-emerald-500/[0.04]';

  const Icon = isRainy ? CloudRain : isHot ? Flame : isCloudy ? Cloud : Sun;
  const iconColor = isRainy
    ? 'text-cyan-500'
    : isHot
    ? 'text-amber-500'
    : isCloudy
    ? 'text-slate-400'
    : 'text-amber-400';

  return (
    <div
      className={`flex h-full flex-col justify-between rounded-2xl border p-4 shadow-sm transition sm:p-5 ${cardStyle}`}
      data-testid="weather-card"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/90 shadow-sm dark:bg-zinc-900">
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {t.weatherCardTitle}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              <MapPin className="h-2.5 w-2.5 text-rose-500" />
              {weather.city}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                weather.source === 'live'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {weather.source === 'live' ? t.weatherLiveBadge : t.weatherSeasonalBadge}
            </span>
          </div>

          <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-700 dark:text-zinc-200">
            {t.weatherAdvice[weather.condition]}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/80 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex items-center gap-1.5">
          <Thermometer className={`h-4 w-4 shrink-0 ${iconColor}`} />
          <span className="font-mono text-lg font-bold text-slate-900 dark:text-zinc-100">
            {weather.temperatureC}°C
          </span>
        </div>
        <div className="border-l border-slate-200 pl-3 text-xs dark:border-zinc-700">
          <div className="font-semibold text-slate-900 dark:text-zinc-100">
            {t.weatherConditions[weather.condition]}
          </div>
          <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
            {t.weatherRainChance(weather.rainProbability)}
            {weather.humidity != null ? ` • ${t.weatherHumidity(weather.humidity)}` : ''}
          </div>
        </div>
      </div>
    </div>
  );
}
