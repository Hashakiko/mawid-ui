import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";

const items: string[] = [
  "landing.socialProof.items.0",
  "landing.socialProof.items.1",
  "landing.socialProof.items.2",
  "landing.socialProof.items.3",
  "landing.socialProof.items.4"
];

const CheckIcon = (): JSX.Element => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#1D9E75]" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M5 12.5 9.2 17 19 7.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SocialProof = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="social-proof"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="bg-[#F8FAFB] py-12"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-5 px-6 lg:flex-row lg:gap-0">
        {items.map((item, index) => (
          <div
            key={item}
            className={`flex items-center gap-3 px-5 text-sm text-[#6B7280] ${
              index < items.length - 1 ? "lg:border-e lg:border-[#E5E7EB]" : ""
            }`}
          >
            <CheckIcon />
            <span className="font-inter">{t(item)}</span>
          </div>
        ))}
      </div>
    </motion.section>
  );
};
