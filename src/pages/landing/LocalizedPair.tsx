import { useTranslation } from "react-i18next";

interface LocalizedPairProps {
  arKey: string;
  enKey: string;
  as?: "span" | "p" | "h1" | "h2" | "h3";
  className?: string;
  primaryClassName: string;
  secondaryClassName: string;
}

export const LocalizedPair = ({
  arKey,
  enKey,
  as = "p",
  className = "",
  primaryClassName,
  secondaryClassName
}: LocalizedPairProps): JSX.Element => {
  const { i18n, t } = useTranslation();
  const Component = as;
  const isArabic = i18n.resolvedLanguage !== "en";
  const primary = isArabic ? { key: arKey, lng: "ar", dir: "rtl" as const } : { key: enKey, lng: "en", dir: "ltr" as const };
  const secondary = isArabic ? { key: enKey, lng: "en", dir: "ltr" as const } : { key: arKey, lng: "ar", dir: "rtl" as const };

  return (
    <Component className={className}>
      <span dir={primary.dir} className={`block ${primaryClassName}`.trim()}>
        {t(primary.key, { lng: primary.lng })}
      </span>
      <span dir={secondary.dir} className={`mt-2 block ${secondaryClassName}`.trim()}>
        {t(secondary.key, { lng: secondary.lng })}
      </span>
    </Component>
  );
};
