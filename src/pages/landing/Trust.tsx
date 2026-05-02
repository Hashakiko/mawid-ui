import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

interface TrustPoint {
  titleAr: string;
  titleEn: string;
  desc: string;
  icon: JSX.Element;
}

const points: TrustPoint[] = [
  {
    titleAr: "landing.trust.points.0.titleAr",
    titleEn: "landing.trust.points.0.titleEn",
    desc: "landing.trust.points.0.desc",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3 5 6v5c0 4.3 2.8 8.2 7 10 4.2-1.8 7-5.7 7-10V6l-7-3Z" />
        <path d="m9 12 2 2 4-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.trust.points.1.titleAr",
    titleEn: "landing.trust.points.1.titleEn",
    desc: "landing.trust.points.1.desc",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M6 9a6 6 0 1 1 12 0c0 6-6 10-6 10S6 15 6 9Z" />
        <path d="m10.5 9.5 1.2 1.2 2.3-2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.trust.points.2.titleAr",
    titleEn: "landing.trust.points.2.titleEn",
    desc: "landing.trust.points.2.desc",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 1 1 8 0v3" strokeLinecap="round" />
      </svg>
    )
  },
  {
    titleAr: "landing.trust.points.3.titleAr",
    titleEn: "landing.trust.points.3.titleEn",
    desc: "landing.trust.points.3.desc",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" strokeLinecap="round" />
        <path d="m9 3 3-2 3 2" strokeLinecap="round" />
      </svg>
    )
  }
];

export const Trust = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="trust"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-[#1D9E75] py-16 text-white sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <LocalizedPair
            arKey="landing.trust.titleAr"
            enKey="landing.trust.titleEn"
            as="h2"
            primaryClassName="text-3xl font-bold sm:text-[36px]"
            secondaryClassName="font-inter text-base text-white/70 sm:text-xl"
          />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {points.map((point, index) => (
            <motion.article
              key={point.titleAr}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
              className="rounded-[24px] border border-white/15 bg-white/10 p-6"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">{point.icon}</div>
              <LocalizedPair
                arKey={point.titleAr}
                enKey={point.titleEn}
                as="h3"
                className="mt-5"
                primaryClassName="text-xl font-semibold"
                secondaryClassName="font-inter text-sm text-white/75"
              />
              <p className="mt-4 text-sm leading-7 text-white/85">{t(point.desc)}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </motion.section>
  );
};
