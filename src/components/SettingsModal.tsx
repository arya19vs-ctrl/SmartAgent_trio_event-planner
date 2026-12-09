import { Cpu, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { EngineMode } from '../types/planner';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  engineMode: EngineMode;
  apiKey: string;
  onSave: (mode: EngineMode, key: string) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  engineMode,
  apiKey,
  onSave,
}: SettingsModalProps) {
  const { t } = useLanguage();
  const [draftMode, setDraftMode] = useState<EngineMode>(engineMode);
  const [draftKey, setDraftKey] = useState<string>(apiKey);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draftMode, draftKey.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3
              id="settings-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-zinc-100"
            >
              {t.settingsTitle}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              {t.settingsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-900 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDraftMode('simulation')}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                draftMode === 'simulation'
                  ? 'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-zinc-800 dark:hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                <Cpu className="h-4 w-4 text-cyan-500" />
                {t.demoEngineTitle}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
                {t.demoEngineDesc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDraftMode('gemini')}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                draftMode === 'gemini'
                  ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-zinc-800 dark:hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                {t.geminiEngineTitle}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
                {t.geminiEngineDesc}
              </p>
            </button>
          </div>

          <div>
            <label
              htmlFor="geminiApiKey"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-zinc-300"
            >
              <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
              {t.apiKeyLabel}
            </label>
            <input
              id="geminiApiKey"
              type="password"
              placeholder="AIzaSy..."
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
              {t.apiKeyNote}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              {t.saveSettings}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
