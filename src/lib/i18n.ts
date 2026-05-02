import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";

const storedLanguage =
  typeof window !== "undefined" && window.localStorage.getItem("mawid_lang") === "en" ? "en" : "ar";

void i18n.use(initReactI18next).init({
  lng: storedLanguage,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false
  },
  resources: {
    ar: {
      translation: ar
    },
    en: {
      translation: en
    }
  }
});

export default i18n;
