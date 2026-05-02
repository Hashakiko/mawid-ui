import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LocalizedPair } from "@/pages/landing/LocalizedPair";

interface FaqItem {
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
}

const faqItems: FaqItem[] = [
  {
    questionAr: "landing.faq.items.0.questionAr",
    questionEn: "landing.faq.items.0.questionEn",
    answerAr: "landing.faq.items.0.answerAr",
    answerEn: "landing.faq.items.0.answerEn"
  },
  {
    questionAr: "landing.faq.items.1.questionAr",
    questionEn: "landing.faq.items.1.questionEn",
    answerAr: "landing.faq.items.1.answerAr",
    answerEn: "landing.faq.items.1.answerEn"
  },
  {
    questionAr: "landing.faq.items.2.questionAr",
    questionEn: "landing.faq.items.2.questionEn",
    answerAr: "landing.faq.items.2.answerAr",
    answerEn: "landing.faq.items.2.answerEn"
  },
  {
    questionAr: "landing.faq.items.3.questionAr",
    questionEn: "landing.faq.items.3.questionEn",
    answerAr: "landing.faq.items.3.answerAr",
    answerEn: "landing.faq.items.3.answerEn"
  },
  {
    questionAr: "landing.faq.items.4.questionAr",
    questionEn: "landing.faq.items.4.questionEn",
    answerAr: "landing.faq.items.4.answerAr",
    answerEn: "landing.faq.items.4.answerEn"
  },
  {
    questionAr: "landing.faq.items.5.questionAr",
    questionEn: "landing.faq.items.5.questionEn",
    answerAr: "landing.faq.items.5.answerAr",
    answerEn: "landing.faq.items.5.answerEn"
  }
];

export const FAQ = (): JSX.Element => {
  const prefersReducedMotion = useReducedMotion();
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <motion.section
      id="faq"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="scroll-mt-24 bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-6">
        <div className="text-center">
          <LocalizedPair
            arKey="landing.faq.titleAr"
            enKey="landing.faq.titleEn"
            as="h2"
            primaryClassName="text-3xl font-bold text-[#1A1A2E] sm:text-[36px]"
            secondaryClassName="font-inter text-base text-[#6B7280] sm:text-xl"
          />
        </div>

        <div className="mt-12 divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index;

            return (
              <div key={item.questionAr}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 py-5 text-right"
                  onClick={() => setOpenIndex(index)}
                >
                  <LocalizedPair
                    arKey={item.questionAr}
                    enKey={item.questionEn}
                    className="text-start"
                    primaryClassName="text-lg font-semibold text-[#1A1A2E]"
                    secondaryClassName="font-inter text-sm text-[#6B7280]"
                  />
                  <motion.span
                    animate={prefersReducedMotion ? {} : { rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="text-[#1D9E75]"
                  >
                    ⌄
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={prefersReducedMotion ? {} : { opacity: 1, height: "auto" }}
                      exit={prefersReducedMotion ? {} : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="overflow-hidden pb-5"
                    >
                      <LocalizedPair
                        arKey={item.answerAr}
                        enKey={item.answerEn}
                        primaryClassName="text-sm leading-7 text-[#6B7280]"
                        secondaryClassName="font-inter text-sm leading-7 text-[#6B7280]"
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
};
