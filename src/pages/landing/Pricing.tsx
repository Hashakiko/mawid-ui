import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

interface PricingTier {
  badgeAr: string;
  badgeEn?: string;
  price: string;
  lbp: string;
  features: string[];
  featured?: boolean;
}

const tiers: PricingTier[] = [
  {
    badgeAr: "landing.pricing.tiers.0.badge",
    badgeEn: "landing.pricing.tiers.0.badgeAlt",
    price: "$29",
    lbp: "landing.pricing.tiers.0.lbp",
    features: [
      "landing.pricing.tiers.0.features.0",
      "landing.pricing.tiers.0.features.1",
      "landing.pricing.tiers.0.features.2",
      "landing.pricing.tiers.0.features.3",
      "landing.pricing.tiers.0.features.4"
    ]
  },
  {
    badgeAr: "landing.pricing.tiers.1.badge",
    price: "$59",
    lbp: "landing.pricing.tiers.1.lbp",
    features: [
      "landing.pricing.tiers.1.features.0",
      "landing.pricing.tiers.1.features.1",
      "landing.pricing.tiers.1.features.2",
      "landing.pricing.tiers.1.features.3",
      "landing.pricing.tiers.1.features.4",
      "landing.pricing.tiers.1.features.5"
    ],
    featured: true
  },
  {
    badgeAr: "landing.pricing.tiers.2.badge",
    badgeEn: "landing.pricing.tiers.2.badgeAlt",
    price: "$119",
    lbp: "landing.pricing.tiers.2.lbp",
    features: [
      "landing.pricing.tiers.2.features.0",
      "landing.pricing.tiers.2.features.1",
      "landing.pricing.tiers.2.features.2",
      "landing.pricing.tiers.2.features.3",
      "landing.pricing.tiers.2.features.4"
    ]
  }
];

export const Pricing = (): JSX.Element => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      id="pricing"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-[#F8FAFB] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <LocalizedPair
            arKey="landing.pricing.titleAr"
            enKey="landing.pricing.titleEn"
            as="h2"
            primaryClassName="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]"
            secondaryClassName="font-inter text-base text-[#6B7280] sm:text-xl"
          />
          <LocalizedPair
            arKey="landing.pricing.subtitleAr"
            enKey="landing.pricing.subtitleEn"
            className="mt-4"
            primaryClassName="text-base text-[#6B7280]"
            secondaryClassName="font-inter text-sm text-[#6B7280]"
          />
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {tiers.map((tier, index) => (
            <motion.article
              key={tier.badgeAr}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : index * 0.1, ease: "easeOut" }}
              className={`rounded-[28px] bg-white p-8 shadow-sm ${
                tier.featured ? "border-2 border-[#1D9E75]" : "border border-[#E5E7EB]"
              }`}
            >
              <div
                className={`inline-flex rounded-full px-4 py-2 ${
                  tier.featured ? "bg-[#1D9E75] text-white" : "border border-[#E5E7EB] text-[#1A1A2E]"
                }`}
              >
                <LocalizedPair
                  arKey={tier.badgeAr}
                  enKey={tier.badgeEn ?? tier.badgeAr}
                  as="span"
                  primaryClassName="text-sm font-semibold"
                  secondaryClassName="font-inter text-xs opacity-80"
                />
              </div>

              <div className="mt-6 flex items-end gap-2">
                <span className="font-inter text-5xl font-bold text-[#1A1A2E]">{tier.price}</span>
                <span className="font-inter pb-1 text-sm text-[#6B7280]">/mo</span>
              </div>
              <p className="mt-2 text-sm text-[#6B7280]">{t(tier.lbp)}</p>

              <div className="mt-8 space-y-4">
                {tier.features.map((feature) => (
                  <div key={feature} className="flex items-start gap-3 text-sm text-[#1A1A2E]">
                    <span className="mt-1 text-[#1D9E75]">✓</span>
                    <span>{t(feature)}</span>
                  </div>
                ))}
              </div>

              <Link
                to="/login"
                className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-6 py-4 text-base font-bold transition ${
                  tier.featured
                    ? "bg-[#1D9E75] text-white shadow-sm hover:bg-[#0F6E56] hover:shadow-md"
                    : "border border-[#1D9E75] text-[#1D9E75] hover:bg-[#1D9E75]/5"
                }`}
              >
                {t("landing.pricing.cta")}
              </Link>
            </motion.article>
          ))}
        </div>

        <div className="mt-8 text-center">
          <LocalizedPair
            arKey="landing.pricing.noteAr"
            enKey="landing.pricing.noteEn"
            primaryClassName="text-[13px] text-[#6B7280]"
            secondaryClassName="font-inter text-[13px] text-[#6B7280]"
          />
        </div>
      </div>
    </motion.section>
  );
};
