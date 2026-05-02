import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export const FinalCTA = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const scrollToScreenshots = (): void => {
    const target = document.getElementById("screenshots");

    if (!target) {
      return;
    }

    const top = target.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
  };

  return (
    <motion.section
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="bg-[#1D9E75] py-16 text-center text-white sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-6">
        <h2 className="text-3xl font-bold sm:text-[40px]">{t("landing.finalCta.titleAr")}</h2>
        <p className="font-inter mt-4 text-base text-white/70 sm:text-xl">{t("landing.finalCta.titleEn")}</p>
        <p className="mt-6 text-lg text-white">{t("landing.finalCta.bodyAr")}</p>
        <p className="font-inter mt-3 text-sm text-white/80">{t("landing.finalCta.bodyEn")}</p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            to="/login"
            className="inline-flex rounded-full bg-white px-10 py-4 text-lg font-bold text-[#1D9E75] shadow-sm transition hover:scale-105"
          >
            {t("landing.finalCta.primaryCta")}
          </Link>

          <button
            type="button"
            onClick={scrollToScreenshots}
            className="inline-flex cursor-pointer rounded-full border border-white px-10 py-4 text-lg font-bold text-white transition hover:bg-white/10"
          >
            {t("landing.finalCta.secondaryCta")}
          </button>
        </div>

        <p className="mt-5 text-xs text-white/60">{t("landing.finalCta.note")}</p>
      </div>
    </motion.section>
  );
};
