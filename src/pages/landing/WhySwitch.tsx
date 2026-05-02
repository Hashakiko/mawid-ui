import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

interface SwitchCard {
  icon: JSX.Element;
  problemAr: string;
  problemEn: string;
  solutionAr: string;
  solutionEn: string;
}

const cards: SwitchCard[] = [
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#E05B52]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M5 7h14v10H8l-3 3V7Z" />
        <path d="m9 10 6 6M15 10l-6 6" strokeLinecap="round" />
      </svg>
    ),
    problemAr: "landing.whySwitch.cards.0.problemAr",
    problemEn: "landing.whySwitch.cards.0.problemEn",
    solutionAr: "landing.whySwitch.cards.0.solutionAr",
    solutionEn: "landing.whySwitch.cards.0.solutionEn"
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#E05B52]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="5" width="16" height="15" rx="3" />
        <path d="M8 3v4M16 3v4M7 12h10M9 9l6 6M15 9l-6 6" strokeLinecap="round" />
      </svg>
    ),
    problemAr: "landing.whySwitch.cards.1.problemAr",
    problemEn: "landing.whySwitch.cards.1.problemEn",
    solutionAr: "landing.whySwitch.cards.1.solutionAr",
    solutionEn: "landing.whySwitch.cards.1.solutionEn"
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#D19815]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M8 12a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm8 2a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM4 19c.8-2.1 2.6-3.5 4.6-3.5s3.8 1.4 4.6 3.5M12 19c.7-1.6 2-2.8 3.8-3.2" strokeLinecap="round" />
        <path d="M18.5 18v-4M18.5 21h.01" strokeLinecap="round" />
      </svg>
    ),
    problemAr: "landing.whySwitch.cards.2.problemAr",
    problemEn: "landing.whySwitch.cards.2.problemEn",
    solutionAr: "landing.whySwitch.cards.2.solutionAr",
    solutionEn: "landing.whySwitch.cards.2.solutionEn"
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#D19815]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" strokeLinecap="round" />
      </svg>
    ),
    problemAr: "landing.whySwitch.cards.3.problemAr",
    problemEn: "landing.whySwitch.cards.3.problemEn",
    solutionAr: "landing.whySwitch.cards.3.solutionAr",
    solutionEn: "landing.whySwitch.cards.3.solutionEn"
  }
];

export const WhySwitch = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="why-switch"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-[#F8FAFB] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-3xl">
          <LocalizedPair
            arKey="landing.whySwitch.titleAr"
            enKey="landing.whySwitch.titleEn"
            as="h2"
            primaryClassName="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]"
            secondaryClassName="font-inter text-base text-[#6B7280] sm:text-xl"
          />
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {cards.map((card, index) => (
            <motion.article
              key={card.problemAr}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
              className="rounded-3xl border-s-4 border-[#1D9E75] bg-white p-6 shadow-sm"
            >
              <div className="flex items-start gap-4">
                <div className="rounded-2xl bg-[#F8FAFB] p-3">{card.icon}</div>
                <div>
                  <LocalizedPair
                    arKey={card.problemAr}
                    enKey={card.problemEn}
                    as="h3"
                    primaryClassName="text-xl font-semibold text-[#1A1A2E]"
                    secondaryClassName="font-inter text-sm leading-6 text-[#6B7280]"
                  />
                  <LocalizedPair
                    arKey={card.solutionAr}
                    enKey={card.solutionEn}
                    className="mt-4"
                    primaryClassName="text-sm font-semibold leading-7 text-[#1D9E75]"
                    secondaryClassName="font-inter text-xs leading-6 text-[#6B7280]"
                  />
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </motion.section>
  );
};
