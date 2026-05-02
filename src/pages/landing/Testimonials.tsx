import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

interface Testimonial {
  quoteAr: string;
  quoteEn: string;
  name: string;
  business: string;
  initials: string;
}

const testimonials: Testimonial[] = [
  {
    quoteAr: "landing.testimonials.items.0.quoteAr",
    quoteEn: "landing.testimonials.items.0.quoteEn",
    name: "landing.testimonials.items.0.name",
    business: "landing.testimonials.items.0.business",
    initials: "م"
  },
  {
    quoteAr: "landing.testimonials.items.1.quoteAr",
    quoteEn: "landing.testimonials.items.1.quoteEn",
    name: "landing.testimonials.items.1.name",
    business: "landing.testimonials.items.1.business",
    initials: "ك"
  },
  {
    quoteAr: "landing.testimonials.items.2.quoteAr",
    quoteEn: "landing.testimonials.items.2.quoteEn",
    name: "landing.testimonials.items.2.name",
    business: "landing.testimonials.items.2.business",
    initials: "ل"
  }
];

export const Testimonials = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="testimonials"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <LocalizedPair
            arKey="landing.testimonials.titleAr"
            enKey="landing.testimonials.titleEn"
            as="h2"
            primaryClassName="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]"
            secondaryClassName="font-inter text-base text-[#6B7280] sm:text-xl"
          />
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {testimonials.map((item, index) => (
            <motion.article
              key={item.name}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
              className="rounded-[24px] border border-[#E5E7EB] p-6 shadow-sm"
            >
              <div className="text-5xl leading-none text-[#1D9E75]">“</div>
              <LocalizedPair
                arKey={item.quoteAr}
                enKey={item.quoteEn}
                className="mt-4"
                primaryClassName="text-base leading-8 text-[#1A1A2E]"
                secondaryClassName="font-inter text-sm leading-7 text-[#6B7280]"
              />
              <div className="mt-6 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1D9E75]/10 text-lg font-bold text-[#1D9E75]">
                  {item.initials}
                </div>
                <div>
                  <p className="font-semibold text-[#1A1A2E]">{t(item.name)}</p>
                  <p className="text-sm text-[#6B7280]">{t(item.business)}</p>
                </div>
              </div>
              <div className="mt-4 flex gap-1 text-[#1D9E75]">
                {Array.from({ length: 5 }).map((_, starIndex) => (
                  <span key={starIndex}>★</span>
                ))}
              </div>
            </motion.article>
          ))}
        </div>

        <p className="font-inter mt-8 text-center text-xs text-[#6B7280]">{t("landing.testimonials.disclaimer")}</p>
      </div>
    </motion.section>
  );
};
