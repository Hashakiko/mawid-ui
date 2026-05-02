import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BilingualText } from "@/components/ui/BilingualText";

const cardKeys = [
  {
    title: "home.cards.authTitle",
    body: "home.cards.authBody"
  },
  {
    title: "home.cards.servicesTitle",
    body: "home.cards.servicesBody"
  },
  {
    title: "home.cards.foundationTitle",
    body: "home.cards.foundationBody"
  }
] as const;

export const HomePage = (): JSX.Element => {
  const { i18n, t } = useTranslation();
  const isArabic = i18n.resolvedLanguage !== "en";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-6 py-20">
      <section className="w-full rounded-[2rem] border border-white/70 bg-white/85 p-8 shadow-[0_30px_80px_rgba(15,118,110,0.15)] backdrop-blur md:p-12">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <div className="space-y-6">
            <span className="inline-flex rounded-full bg-brand-50 px-4 py-1 text-sm font-medium text-brand-700">
              {t("home.eyebrow", { lng: isArabic ? "ar" : "en" })}
            </span>

            <BilingualText
              translationKey="home.title"
              as="h1"
              prioritizeCurrentLanguage
              className="max-w-3xl"
              primaryClassName="text-4xl font-semibold leading-tight text-slate-950 md:text-5xl"
              secondaryClassName="text-sm font-medium text-slate-500 md:text-base"
            />

            <BilingualText
              translationKey="home.description"
              prioritizeCurrentLanguage
              className="max-w-3xl"
              primaryClassName="text-lg leading-8 text-slate-700 md:text-xl"
              secondaryClassName="text-sm leading-7 text-slate-500 md:text-base"
            />

            <div className="flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex items-center rounded-full bg-brand-700 px-6 py-3 text-base font-semibold text-white transition hover:bg-brand-900"
              >
                {t("home.cta", { lng: isArabic ? "ar" : "en" })}
              </Link>
            </div>
          </div>

          <aside className="rounded-[1.75rem] border border-brand-100 bg-brand-50/80 p-6">
            <BilingualText
              translationKey="status.readyTitle"
              as="h2"
              prioritizeCurrentLanguage
              primaryClassName="text-2xl font-semibold text-brand-900"
              secondaryClassName="text-sm font-medium text-brand-700/80"
            />
            <BilingualText
              translationKey="status.readyBody"
              prioritizeCurrentLanguage
              className="mt-4"
              primaryClassName="text-base leading-7 text-brand-900/90"
              secondaryClassName="text-sm leading-6 text-brand-700/80"
            />
          </aside>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {cardKeys.map((card) => (
            <article key={card.title} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6">
              <BilingualText
                translationKey={card.title}
                as="h2"
                prioritizeCurrentLanguage
                primaryClassName="text-xl font-semibold text-slate-900"
                secondaryClassName="text-xs font-medium uppercase tracking-[0.12em] text-slate-500"
              />
              <BilingualText
                translationKey={card.body}
                prioritizeCurrentLanguage
                className="mt-4"
                primaryClassName="text-base leading-7 text-slate-700"
                secondaryClassName="text-sm leading-6 text-slate-500"
              />
            </article>
          ))}
        </div>
      </section>
    </main>
  );
};
