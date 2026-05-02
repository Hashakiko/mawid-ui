import { Fragment } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";

interface StepDefinition {
  number: string;
  headingKey: string;
  bodyArKey: string;
  bodyEnKey: string;
  icon: JSX.Element;
}

const steps: StepDefinition[] = [
  {
    number: "01",
    headingKey: "landing.howItWorks.steps.0.heading",
    bodyArKey: "landing.howItWorks.steps.0.bodyAr",
    bodyEnKey: "landing.howItWorks.steps.0.bodyEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M5 6h14M5 12h14M5 18h9" strokeLinecap="round" />
      </svg>
    )
  },
  {
    number: "02",
    headingKey: "landing.howItWorks.steps.1.heading",
    bodyArKey: "landing.howItWorks.steps.1.bodyAr",
    bodyEnKey: "landing.howItWorks.steps.1.bodyEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M7 4v4M17 4v4M4 10h16M6 14h3M11 14h3M16 14h2M6 18h3M11 18h3" strokeLinecap="round" />
        <rect x="4" y="6" width="16" height="14" rx="3" />
      </svg>
    )
  },
  {
    number: "03",
    headingKey: "landing.howItWorks.steps.2.heading",
    bodyArKey: "landing.howItWorks.steps.2.bodyAr",
    bodyEnKey: "landing.howItWorks.steps.2.bodyEn",
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 20v-8M12 12l-3-3M12 12l3-3M6 6h12" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
];

export const HowItWorks = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="how-it-works"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]">{t("landing.howItWorks.titleAr")}</h2>
          <p className="font-inter mt-3 text-base text-[#6B7280] sm:text-xl">{t("landing.howItWorks.titleEn")}</p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-center">
          {steps.map((step, index) => (
            <Fragment key={step.number}>
              <motion.article
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
                className="rounded-3xl border border-[#E5E7EB] bg-[#F8FAFB] p-6 shadow-sm"
              >
                <div className="text-[48px] font-bold leading-none text-[#1D9E75]">{step.number}</div>
                <div className="mt-5">{step.icon}</div>
                <h3 className="mt-5 text-xl font-semibold text-[#1A1A2E]">{t(step.headingKey)}</h3>
                <p className="mt-3 text-sm leading-7 text-[#6B7280]">{t(step.bodyArKey)}</p>
                <p className="font-inter mt-3 text-xs leading-6 text-[#6B7280]">{t(step.bodyEnKey)}</p>
              </motion.article>

              {index < steps.length - 1 ? (
                <div className="hidden lg:block">
                  <div className="flex items-center gap-2 text-[#1D9E75]/40">
                    <div className="h-px w-14 border-t border-dashed border-current" />
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M5 12h14M14 7l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              ) : null}
            </Fragment>
          ))}
        </div>
      </div>
    </motion.section>
  );
};
