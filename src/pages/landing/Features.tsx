import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

interface FeatureCard {
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: JSX.Element;
}

const features: FeatureCard[] = [
  {
    titleAr: "landing.features.items.0.titleAr",
    titleEn: "landing.features.items.0.titleEn",
    descAr: "landing.features.items.0.descAr",
    descEn: "landing.features.items.0.descEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="5" width="16" height="15" rx="3" />
        <path d="M8 3v4M16 3v4M8 12l2.5 2.5L16 9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.features.items.1.titleAr",
    titleEn: "landing.features.items.1.titleEn",
    descAr: "landing.features.items.1.descAr",
    descEn: "landing.features.items.1.descEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#25D366]" fill="currentColor">
        <path d="M17.6 6.3A8.53 8.53 0 0 0 3.42 15.7L2 22l6.47-1.68a8.52 8.52 0 0 0 4.08 1.04h.01a8.55 8.55 0 0 0 5.04-15.06Zm-5.04 13.6h-.01a7.06 7.06 0 0 1-3.61-1l-.26-.16-3.84 1 1.03-3.74-.17-.27a7.11 7.11 0 1 1 6.86 4.17Zm3.9-5.3c-.22-.12-1.3-.64-1.5-.71-.2-.08-.34-.12-.48.11-.14.22-.56.71-.68.86-.12.15-.24.17-.46.06-.22-.11-.92-.34-1.75-1.08-.65-.58-1.09-1.3-1.22-1.52-.13-.22-.01-.34.1-.45.1-.1.22-.24.33-.36.11-.12.15-.21.23-.35.08-.14.04-.27-.02-.38-.06-.12-.48-1.16-.66-1.59-.17-.41-.34-.35-.48-.36h-.41c-.14 0-.38.05-.58.27-.2.22-.76.74-.76 1.81 0 1.07.78 2.1.89 2.24.11.15 1.52 2.32 3.69 3.25.52.22.93.35 1.25.45.53.17 1.02.15 1.41.09.43-.06 1.3-.53 1.49-1.04.19-.51.19-.95.13-1.04-.06-.09-.2-.14-.42-.25Z" />
      </svg>
    )
  },
  {
    titleAr: "landing.features.items.2.titleAr",
    titleEn: "landing.features.items.2.titleEn",
    descAr: "landing.features.items.2.descAr",
    descEn: "landing.features.items.2.descEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm8 1a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM4 19c.8-2.2 2.6-3.6 4.6-3.6S12.4 16.8 13.2 19M12 19c.7-1.8 2.4-3 4.5-3.3" strokeLinecap="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.features.items.3.titleAr",
    titleEn: "landing.features.items.3.titleEn",
    descAr: "landing.features.items.3.descAr",
    descEn: "landing.features.items.3.descEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 4v16M16 4v16M4 8h16M4 16h16" strokeLinecap="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.features.items.4.titleAr",
    titleEn: "landing.features.items.4.titleEn",
    descAr: "landing.features.items.4.descAr",
    descEn: "landing.features.items.4.descEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8" />
        <path d="M8 12h8M12 8v8M15.5 6.5l-7 11" strokeLinecap="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.features.items.5.titleAr",
    titleEn: "landing.features.items.5.titleEn",
    descAr: "landing.features.items.5.descAr",
    descEn: "landing.features.items.5.descEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="7" y="3" width="10" height="18" rx="3" />
        <path d="M10 6h4M11 18h2" strokeLinecap="round" />
      </svg>
    )
  }
];

export const Features = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="features"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <LocalizedPair
            arKey="landing.features.titleAr"
            enKey="landing.features.titleEn"
            as="h2"
            primaryClassName="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]"
            secondaryClassName="font-inter text-base text-[#6B7280] sm:text-xl"
          />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature, index) => (
            <motion.article
              key={feature.titleAr}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
              className="rounded-[24px] bg-[#F8FAFB] p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">{feature.icon}</div>
              <LocalizedPair
                arKey={feature.titleAr}
                enKey={feature.titleEn}
                as="h3"
                className="mt-5"
                primaryClassName="text-xl font-semibold text-[#1A1A2E]"
                secondaryClassName="font-inter text-sm text-[#6B7280]"
              />
              <LocalizedPair
                arKey={feature.descAr}
                enKey={feature.descEn}
                className="mt-4"
                primaryClassName="text-sm leading-7 text-[#6B7280]"
                secondaryClassName="font-inter text-xs leading-6 text-[#6B7280]"
              />
            </motion.article>
          ))}
        </div>
      </div>
    </motion.section>
  );
};
