import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { syncClientSeoHead } from '../seo/routeMeta';

export type Language = 'pl' | 'de';

const LANG_STORAGE_KEY = 'rf24_lang';
const LANG_EVENT_NAME = 'rf24:lang-changed';

export function getCurrentLanguage(): Language {
  if (typeof window === 'undefined') return 'pl';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'de' || saved === 'pl') return saved;
  } catch {
    // ignore storage errors
  }
  return 'pl';
}

export function setCurrentLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
  window.dispatchEvent(new CustomEvent<Language>(LANG_EVENT_NAME, { detail: lang }));
}

export function subscribeLanguageChange(handler: (lang: Language) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<Language>;
    handler(customEvent.detail === 'de' ? 'de' : 'pl');
  };
  window.addEventListener(LANG_EVENT_NAME, listener);
  return () => window.removeEventListener(LANG_EVENT_NAME, listener);
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  isDe: boolean;
  locale: 'pl-PL' | 'de-DE';
  tr: (plText: string, deText: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => getCurrentLanguage());

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setCurrentLanguage(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === 'pl' ? 'de' : 'pl';
      setCurrentLanguage(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    if (typeof window !== 'undefined') {
      syncClientSeoHead(window.location.pathname, language);
    }
  }, [language]);

  useEffect(() => {
    const unsubscribe = subscribeLanguageChange((nextLang) => {
      setLanguageState((prev) => (prev === nextLang ? prev : nextLang));
    });
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && (e.newValue === 'pl' || e.newValue === 'de')) {
        setLanguageState(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const tr = useCallback(
    (plText: string, deText: string) => (language === 'de' ? deText : plText),
    [language]
  );

  const locale: 'pl-PL' | 'de-DE' = language === 'de' ? 'de-DE' : 'pl-PL';

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        isDe: language === 'de',
        locale,
        tr,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextType {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
