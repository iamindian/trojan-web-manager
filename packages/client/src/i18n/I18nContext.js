import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, translate } from "./messages";

export const I18nContext = createContext({
  locale: DEFAULT_LOCALE,
  locales: SUPPORTED_LOCALES,
  setLocale: () => {},
  t: (key, params) => translate(DEFAULT_LOCALE, key, params),
});

export function useI18n() {
  return useContext(I18nContext);
}
