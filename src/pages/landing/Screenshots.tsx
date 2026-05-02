import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";

export const Screenshots = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="screenshots"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-[#F8FAFB] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]">{t("landing.screenshots.titleAr")}</h2>
          <p className="font-inter mt-3 text-base text-[#6B7280] sm:text-xl">{t("landing.screenshots.titleEn")}</p>
        </div>

        <div className="mt-12 flex snap-x gap-6 overflow-x-auto pb-4 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="min-w-[290px] snap-center"
          >
            <div className="rounded-[36px] border border-[#D7E1E7] bg-white p-4 shadow-sm">
              <div className="mx-auto w-full max-w-[240px] rounded-[28px] border border-[#E5E7EB] bg-[#FBFDFC] p-4">
                <div className="mb-4 flex items-center justify-between">
                  <span className="h-1.5 w-14 rounded-full bg-[#E5E7EB]" />
                  <span className="font-inter text-[10px] text-[#6B7280]">mawid.app/salon-rita</span>
                </div>
                <div className="space-y-3">
                  {[
                    ["Balayage", "$80"],
                    ["قص شعر", "$20"],
                    ["Blow dry", "$18"]
                  ].map(([service, price]) => (
                    <div key={service} className="rounded-2xl border border-[#E5E7EB] bg-white p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#1A1A2E]">{service}</span>
                        <span className="font-inter text-sm text-[#1D9E75]">{price}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" className="mt-4 w-full rounded-full bg-[#1D9E75] px-4 py-3 text-sm font-bold text-white">
                  {t("landing.screenshots.mockups.bookingPage.button")}
                </button>
              </div>
            </div>
            <h3 className="mt-5 text-base font-bold text-[#1A1A2E]">{t("landing.screenshots.mockups.bookingPage.captionAr")}</h3>
            <p className="font-inter mt-2 text-[13px] text-[#6B7280]">{t("landing.screenshots.mockups.bookingPage.captionEn")}</p>
          </motion.article>

          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : 0.1, ease: "easeOut" }}
            className="min-w-[320px] snap-center"
          >
            <div className="rounded-[28px] border border-[#D7E1E7] bg-white p-4 shadow-sm">
              <div className="rounded-[22px] border border-[#E5E7EB] bg-[#FBFDFC] p-4">
                <div className="grid grid-cols-6 gap-2 text-center text-xs text-[#6B7280]">
                  {["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map((day) => (
                    <div key={day} className="rounded-xl bg-white px-2 py-2">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-6 gap-2">
                  <div className="col-span-2 rounded-2xl bg-[#DDF8EE] p-3 text-xs text-[#0F6E56]">Maya · Color</div>
                  <div className="col-span-2 rounded-2xl bg-[#E7F0FF] p-3 text-xs text-[#2757A5]">Rita · Nails</div>
                  <div className="col-span-2 rounded-2xl bg-[#FFF1D6] p-3 text-xs text-[#9A6700]">Joe · Beard</div>
                  <div className="col-span-3 rounded-2xl bg-[#F7D9FF] p-3 text-xs text-[#7A2F9B]">Lara · Facial</div>
                  <div className="col-span-3 rounded-2xl bg-[#D9F4F8] p-3 text-xs text-[#0C7082]">Nadine · Botox</div>
                </div>
              </div>
            </div>
            <h3 className="mt-5 text-base font-bold text-[#1A1A2E]">{t("landing.screenshots.mockups.dashboard.captionAr")}</h3>
            <p className="font-inter mt-2 text-[13px] text-[#6B7280]">{t("landing.screenshots.mockups.dashboard.captionEn")}</p>
          </motion.article>

          <motion.article
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : 0.2, ease: "easeOut" }}
            className="min-w-[290px] snap-center"
          >
            <div className="rounded-[36px] border border-[#D7E1E7] bg-white p-4 shadow-sm">
              <div className="mx-auto w-full max-w-[240px] rounded-[28px] border border-[#E5E7EB] bg-[#EAFBF1] p-4">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] font-bold text-white">W</div>
                  <div>
                    <p className="text-sm font-semibold text-[#1A1A2E]">Salon Rita</p>
                    <p className="font-inter text-[11px] text-[#6B7280]">WhatsApp Business</p>
                  </div>
                </div>
                <div className="rounded-[22px] bg-[#DCF8C6] p-4 text-sm leading-7 text-[#1A1A2E]">
                  {t("landing.screenshots.mockups.whatsapp.message")}
                </div>
              </div>
            </div>
            <h3 className="mt-5 text-base font-bold text-[#1A1A2E]">{t("landing.screenshots.mockups.whatsapp.captionAr")}</h3>
            <p className="font-inter mt-2 text-[13px] text-[#6B7280]">{t("landing.screenshots.mockups.whatsapp.captionEn")}</p>
          </motion.article>
        </div>
      </div>
    </motion.section>
  );
};
