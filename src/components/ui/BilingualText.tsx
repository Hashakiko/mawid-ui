import { useTranslation } from "react-i18next";

interface BilingualTextProps {
  translationKey: string;
  as?: "span" | "p" | "h1" | "h2" | "h3";
  arabicClassName?: string;
  englishClassName?: string;
  className?: string;
  prioritizeCurrentLanguage?: boolean;
  primaryClassName?: string;
  secondaryClassName?: string;
}

export const BilingualText = ({
  translationKey,
  as = "p",
  arabicClassName = "",
  englishClassName = "",
  className = "",
  prioritizeCurrentLanguage = false,
  primaryClassName,
  secondaryClassName
}: BilingualTextProps): JSX.Element => {
  const { i18n, t } = useTranslation();
  const Component = as;
  const currentLanguage = i18n.resolvedLanguage === "en" ? "en" : "ar";
  const orderedLanguages = prioritizeCurrentLanguage
    ? ([currentLanguage, currentLanguage === "ar" ? "en" : "ar"] as const)
    : (["ar", "en"] as const);

  return (
    <Component className={className}>
      {orderedLanguages.map((language, index) => {
        const isArabic = language === "ar";
        const textClassName =
          prioritizeCurrentLanguage && primaryClassName && secondaryClassName
            ? index === 0
              ? primaryClassName
              : secondaryClassName
            : isArabic
              ? arabicClassName
              : englishClassName;

        return (
          <span
            key={language}
            dir={isArabic ? "rtl" : "ltr"}
            className={`${index > 0 ? "mt-1 " : ""}block ${textClassName}`.trim()}
          >
            {t(translationKey, { lng: language })}
          </span>
        );
      })}
    </Component>
  );
};
