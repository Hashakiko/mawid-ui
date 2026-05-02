import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

const trustPills: string[] = [
  "landing.hero.trustPills.0",
  "landing.hero.trustPills.1",
  "landing.hero.trustPills.2",
  "landing.hero.trustPills.3",
  "landing.hero.trustPills.4"
];

export const Hero = (): JSX.Element => {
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
      id="hero"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="min-h-[calc(100vh-56px)] bg-white pt-10 sm:min-h-[calc(100vh-64px)] sm:pt-16"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-6 lg:min-h-[calc(100vh-64px)] lg:grid-cols-[1.05fr_0.95fr] lg:py-10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center rounded-full bg-[#1D9E75]/10 px-4 py-2 text-sm font-semibold text-[#1D9E75]">
            <span>{t("landing.hero.eyebrowAr")}</span>
            <span className="mx-2 h-1 w-1 rounded-full bg-[#1D9E75]/40" />
            <span className="font-inter text-xs sm:text-sm">{t("landing.hero.eyebrowEn")}</span>
          </div>

          <LocalizedPair
            arKey="landing.hero.titleAr"
            enKey="landing.hero.titleEn"
            as="h1"
            className="mt-6 max-w-xl"
            primaryClassName="text-[42px] font-bold leading-[1.2] text-[#1A1A2E] sm:text-[56px]"
            secondaryClassName="font-inter text-base text-[#6B7280] sm:text-lg"
          />

          <LocalizedPair
            arKey="landing.hero.bodyAr"
            enKey="landing.hero.bodyEn"
            className="mt-6 max-w-xl"
            primaryClassName="text-lg leading-[1.8] text-[#1A1A2E]"
            secondaryClassName="font-inter text-sm leading-7 text-[#6B7280]"
          />

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full bg-[#1D9E75] px-8 py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#0F6E56] hover:shadow-md"
              >
                {t("landing.hero.primaryCta")}
              </Link>
              <p className="font-inter mt-3 text-xs text-[#6B7280]">{t("landing.hero.primaryNote")}</p>
            </div>

            <button
              type="button"
              onClick={scrollToScreenshots}
              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[#1D9E75] px-8 py-4 text-base font-bold text-[#1D9E75] transition hover:bg-[#1D9E75]/5"
            >
              {t("landing.hero.secondaryCta")}
            </button>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            {trustPills.map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-[#E5E7EB] bg-[#F8FAFB] px-3 py-1 text-xs font-medium text-[#6B7280]"
              >
                {t(pill)}
              </span>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[520px] pb-8 pt-10">
          <div
            className="absolute right-3 top-0 z-10 w-[170px] rounded-[28px] border border-[#E5E7EB] bg-white p-4 shadow-sm"
            style={{ animation: prefersReducedMotion ? "none" : "landing-float 5s ease-in-out infinite" }}
          >
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span className="font-inter">Tuesday</span>
              <span className="font-inter">21 May</span>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-[10px] text-[#9CA3AF]">
              {["9", "10", "11", "12", "1", "2", "3", "4"].map((hour) => (
                <span key={hour} className="font-inter text-center">
                  {hour}
                </span>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              <div className="rounded-2xl bg-[#DDF8EE] px-3 py-2 text-xs text-[#0F6E56]">Maya · 10:00</div>
              <div className="rounded-2xl bg-[#E7F0FF] px-3 py-2 text-xs text-[#2757A5]">Rita · 12:30</div>
              <div className="rounded-2xl bg-[#FFF1D6] px-3 py-2 text-xs text-[#9A6700]">Sara · 3:00</div>
            </div>
          </div>

          <div
            className="relative mx-auto rounded-[32px] border border-[#DDE7E3] bg-white p-6 shadow-[0_24px_70px_rgba(16,24,40,0.08)]"
            style={{ animation: prefersReducedMotion ? "none" : "landing-float 6s ease-in-out infinite" }}
          >
            <div className="rounded-[28px] bg-[#E7FFF2] p-5 text-right shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-lg font-bold text-white">
                  W
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-[#0F6E56]">{t("landing.hero.mockup.confirmationTitleAr")}</p>
                  <p className="font-inter text-xs text-[#0F6E56]/70">{t("landing.hero.mockup.confirmationTitleEn")}</p>
                </div>
              </div>
              <div className="mt-5 space-y-3 text-[#1A1A2E]">
                <div>
                  <p className="text-sm font-semibold">{t("landing.hero.mockup.salonName")}</p>
                  <p className="font-inter text-xs text-[#6B7280]">{t("landing.hero.mockup.serviceLine")}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/80 p-3">
                    <p className="text-xs text-[#6B7280]">{t("landing.hero.mockup.dateLabel")}</p>
                    <p className="font-inter mt-1 text-sm font-semibold text-[#1A1A2E]">24 Mar 2026</p>
                  </div>
                  <div className="rounded-2xl bg-white/80 p-3">
                    <p className="text-xs text-[#6B7280]">{t("landing.hero.mockup.timeLabel")}</p>
                    <p className="font-inter mt-1 text-sm font-semibold text-[#1A1A2E]">3:00 PM</p>
                  </div>
                </div>
                <div className="rounded-2xl bg-white/80 p-3">
                  <p className="text-xs text-[#6B7280]">{t("landing.hero.mockup.staffLabel")}</p>
                  <p className="mt-1 text-sm font-semibold text-[#1A1A2E]">{t("landing.hero.mockup.staffName")}</p>
                </div>
              </div>
            </div>
          </div>

          <div
            className="absolute bottom-0 left-0 z-10 w-[220px] rounded-[24px] border border-[#E5E7EB] bg-white p-4 shadow-sm"
            style={{ animation: prefersReducedMotion ? "none" : "landing-float 5.5s ease-in-out infinite" }}
          >
            <p className="text-xs font-semibold text-[#1D9E75]">{t("landing.hero.mockup.notificationTitle")}</p>
            <p className="mt-2 text-sm font-semibold text-[#1A1A2E]">{t("landing.hero.mockup.notificationBody")}</p>
            <p className="font-inter mt-1 text-xs text-[#6B7280]">Rita Khalil · Hair color · Tomorrow 3pm</p>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
