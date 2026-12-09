import React, { createContext, useContext, useState } from 'react';
import { ScriptLanguage } from '../types/planner';
import { TranslationBundle, TRANSLATIONS } from './translations';

const STORAGE_LANG_KEY = 'agent-trio-lang-v1';

interface LanguageContextValue {
  language: ScriptLanguage;
  setLanguage: (lang: ScriptLanguage) => void;
  t: TranslationBundle;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<ScriptLanguage>(() => {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return saved === 'hi' || saved === 'mr' ? saved : 'en';
  });

  const setLanguage = (lang: ScriptLanguage) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_LANG_KEY, lang);
  };

  const t = TRANSLATIONS[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
