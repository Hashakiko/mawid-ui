import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { Link as ScrollLink } from "react-scroll";
import { useLanguage } from "@/hooks/useLanguage";

interface NavItem {
  id: "how-it-works" | "features" | "pricing" | "faq";
  labelKey: string;
}

const navItems: NavItem[] = [
  { id: "how-it-works", labelKey: "landing.header.howItWorks" },
  { id: "features", labelKey: "landing.header.features" },
  { id: "pricing", labelKey: "landing.header.pricing" },
  { id: "faq", labelKey: "landing.header.faq" }
];

export const Header = (): JSX.Element => {
  const { t } = useTranslation();
  const { isArabic, toggleLanguage } = useLanguage();
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = (): void => {
      setIsScrolled(window.scrollY > 12);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToScreenshots = (): void => {
    const target = document.getElementById("screenshots");

    if (!target) {
      return;
    }

    const top = target.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
    setIsOpen(false);
  };

  useEffect(() => {
    const handleResize = (): void => {
      if (window.innerWidth >= 1024) {
        setIsOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 backdrop-blur-md transition ${
        isScrolled ? "border-b border-[#E5E7EB] bg-white/85" : "border-b border-transparent bg-white/60"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6">
        <div className="flex items-center gap-3 text-[#1D9E75]">
          <span className="text-[22px] font-bold leading-none">Mawid</span>
          <span className="h-6 w-px bg-[#1D9E75]/30" />
          <span className="text-[22px] font-bold leading-none">{t("common.brandArabic", { lng: "ar" })}</span>
        </div>

        <nav className="hidden items-center gap-8 lg:flex">
          {navItems.map((item) => (
            <ScrollLink
              key={item.id}
              to={item.id}
              smooth
              offset={-84}
              duration={prefersReducedMotion ? 0 : 500}
              className="cursor-pointer text-sm font-medium text-[#6B7280] transition hover:text-[#1A1A2E]"
            >
              <span className="font-inter">{t(item.labelKey)}</span>
            </ScrollLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#1A1A2E] transition hover:border-[#1D9E75] hover:text-[#1D9E75]"
            aria-label={isArabic ? t("common.toggleToEnglish") : t("common.toggleToArabic")}
          >
            <span className={isArabic ? "font-inter" : ""}>
              {isArabic ? t("common.toggleToEnglish") : t("common.toggleToArabic")}
            </span>
          </button>

          <button
            type="button"
            onClick={scrollToScreenshots}
            className="cursor-pointer rounded-full border border-[#1D9E75] px-5 py-2 text-sm font-semibold text-[#1D9E75] transition hover:bg-[#1D9E75]/5"
          >
            <span className="font-inter">{t("landing.header.seeDemo")}</span>
          </button>

          <Link
            to="/login"
            className="rounded-full bg-[#1D9E75] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F6E56] hover:shadow-md"
          >
            {t("landing.header.startFree")}
          </Link>
        </div>

        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] text-[#1A1A2E] lg:hidden"
          onClick={() => setIsOpen((current) => !current)}
          aria-label={t("landing.header.menu")}
          aria-expanded={isOpen}
        >
          <div className="flex flex-col gap-1.5">
            <span className={`block h-0.5 w-5 rounded-full bg-current transition ${isOpen ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`block h-0.5 w-5 rounded-full bg-current transition ${isOpen ? "opacity-0" : ""}`} />
            <span className={`block h-0.5 w-5 rounded-full bg-current transition ${isOpen ? "-translate-y-2 -rotate-45" : ""}`} />
          </div>
        </button>
      </div>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
            animate={prefersReducedMotion ? {} : { opacity: 1, height: "auto" }}
            exit={prefersReducedMotion ? {} : { opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="border-t border-[#E5E7EB] bg-white/95 px-6 pb-6 pt-4 lg:hidden"
          >
            <div className="flex flex-col gap-3">
              {navItems.map((item) => (
                <ScrollLink
                  key={item.id}
                  to={item.id}
                  smooth
                  offset={-84}
                  duration={prefersReducedMotion ? 0 : 500}
                  onClick={() => setIsOpen(false)}
                  className="cursor-pointer rounded-2xl px-4 py-3 text-sm font-medium text-[#6B7280] transition hover:bg-[#F8FAFB] hover:text-[#1A1A2E]"
                >
                  <span className="font-inter">{t(item.labelKey)}</span>
                </ScrollLink>
              ))}

              <button
                type="button"
                onClick={scrollToScreenshots}
                className="cursor-pointer rounded-full border border-[#1D9E75] px-5 py-3 text-center text-sm font-semibold text-[#1D9E75] transition hover:bg-[#1D9E75]/5"
              >
                <span className="font-inter">{t("landing.header.seeDemo")}</span>
              </button>

              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="rounded-full bg-[#1D9E75] px-5 py-3 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F6E56] hover:shadow-md"
              >
                {t("landing.header.startFree")}
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
};
