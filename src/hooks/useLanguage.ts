import { useCallback, useEffect, useMemo, useState } from "react";
import i18n from "@/lib/i18n";

const STORAGE_KEY = "mawid_lang";
type SupportedLanguage = "ar" | "en";

const getStoredLanguage = (): SupportedLanguage => {
  if (typeof window === "undefined") {
    return "ar";
  }

  const storedLanguage = window.localStorage.getItem(STORAGE_KEY);
  return storedLanguage === "en" ? "en" : "ar";
};

export const useLanguage = (): {
  lang: SupportedLanguage;
  toggleLanguage: () => void;
  isArabic: boolean;
} => {
  const [lang, setLang] = useState<SupportedLanguage>(() => {
    const currentLanguage = i18n.resolvedLanguage;
    return currentLanguage === "en" ? "en" : getStoredLanguage();
  });

  useEffect(() => {
    const syncLanguage = (nextLanguage: string): void => {
      const resolvedLanguage = nextLanguage === "en" ? "en" : "ar";
      setLang(resolvedLanguage);
      window.localStorage.setItem(STORAGE_KEY, resolvedLanguage);
      document.documentElement.dir = resolvedLanguage === "ar" ? "rtl" : "ltr";
      document.documentElement.lang = resolvedLanguage;
    };

    syncLanguage(lang);
    i18n.on("languageChanged", syncLanguage);

    return () => {
      i18n.off("languageChanged", syncLanguage);
    };
  }, [lang]);

  const toggleLanguage = useCallback((): void => {
    const nextLanguage: SupportedLanguage = lang === "ar" ? "en" : "ar";
    void i18n.changeLanguage(nextLanguage);
  }, [lang]);

  const isArabic = useMemo(() => lang === "ar", [lang]);

  return { lang, toggleLanguage, isArabic };
};
