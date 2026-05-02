import { useTranslation } from "react-i18next";
import { useLanguage } from "@/hooks/useLanguage";

interface LanguageToggleProps {
  fixed?: boolean;
}

export const LanguageToggle = ({ fixed = true }: LanguageToggleProps): JSX.Element => {
  const { t } = useTranslation();
  const { isArabic, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`rounded-full border border-slate-300/80 bg-white/85 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur transition hover:border-brand-500 hover:text-brand-700 ${
        fixed ? `fixed top-5 z-50 ${isArabic ? "left-5" : "right-5"}` : ""
      }`}
      aria-label={isArabic ? t("common.toggleToEnglish") : t("common.toggleToArabic")}
    >
      {isArabic ? t("common.toggleToEnglish") : t("common.toggleToArabic")}
    </button>
  );
};
