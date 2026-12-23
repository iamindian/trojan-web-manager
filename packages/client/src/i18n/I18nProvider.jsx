import { useCallback, useEffect, useMemo, useState } from "react";
import { I18nContext } from "./I18nContext";
import {
  STORAGE_KEY,
  SUPPORTED_LOCALES,
  detectLocale,
  normalizeLocale,
  translate,
} from "./messages";

// eslint-disable-next-line react/prop-types
export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState(detectLocale);

  const setLocale = useCallback((nextLocale) => {
    const normalized = normalizeLocale(nextLocale);
    if (!normalized) return;
    setLocaleState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Ignore storage write errors in restricted browser contexts.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({
    locale,
    locales: SUPPORTED_LOCALES,
    setLocale,
    t: (key, params) => translate(locale, key, params),
  }), [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
