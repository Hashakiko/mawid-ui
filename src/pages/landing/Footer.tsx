import { useTranslation } from "react-i18next";
import { Link as ScrollLink } from "react-scroll";
import { useLanguage } from "@/hooks/useLanguage";

interface FooterLinkGroup {
  heading: string;
  headingEn: string;
  links: Array<{ label: string; labelEn?: string; target?: string }>;
}

const footerGroups: FooterLinkGroup[] = [
  {
    heading: "landing.footer.groups.product.heading",
    headingEn: "landing.footer.groups.product.headingEn",
    links: [
      { label: "landing.footer.groups.product.links.0", labelEn: "landing.footer.groups.product.linksEn.0", target: "features" },
      { label: "landing.footer.groups.product.links.1", labelEn: "landing.footer.groups.product.linksEn.1", target: "pricing" },
      { label: "landing.footer.groups.product.links.2", labelEn: "landing.footer.groups.product.linksEn.2", target: "how-it-works" },
      { label: "landing.footer.groups.product.links.3", labelEn: "landing.footer.groups.product.linksEn.3", target: "faq" }
    ]
  },
  {
    heading: "landing.footer.groups.company.heading",
    headingEn: "landing.footer.groups.company.headingEn",
    links: [
      { label: "landing.footer.groups.company.links.0", labelEn: "landing.footer.groups.company.linksEn.0" },
      { label: "landing.footer.groups.company.links.1", labelEn: "landing.footer.groups.company.linksEn.1" },
      { label: "landing.footer.groups.company.links.2", labelEn: "landing.footer.groups.company.linksEn.2" },
      { label: "landing.footer.groups.company.links.3", labelEn: "landing.footer.groups.company.linksEn.3" }
    ]
  },
  {
    heading: "landing.footer.groups.legal.heading",
    headingEn: "landing.footer.groups.legal.headingEn",
    links: [
      { label: "landing.footer.groups.legal.links.0", labelEn: "landing.footer.groups.legal.linksEn.0" },
      { label: "landing.footer.groups.legal.links.1", labelEn: "landing.footer.groups.legal.linksEn.1" },
      { label: "landing.footer.groups.legal.links.2", labelEn: "landing.footer.groups.legal.linksEn.2" }
    ]
  }
];

const SocialIcon = ({ children }: { children: JSX.Element }): JSX.Element => (
  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 transition hover:border-[#1D9E75] hover:text-[#1D9E75]">
    {children}
  </span>
);

export const Footer = (): JSX.Element => {
  const { t } = useTranslation();
  const { isArabic, toggleLanguage } = useLanguage();

  return (
    <footer className="bg-[#1A1A2E] py-16 text-white">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-2xl font-bold">Mawid | {t("common.brandArabic", { lng: "ar" })}</p>
            <p className="mt-4 text-base text-white/80">{t("landing.footer.taglineAr")}</p>
            <p className="font-inter mt-2 text-sm text-white/60">{t("landing.footer.taglineEn")}</p>

            <div className="mt-6 flex gap-3">
              <a href="https://www.instagram.com/mawid_bookingservice?igsh=MXJ0NWtlNTU1MnB6OA==" target="_blank" rel="noreferrer" aria-label="Instagram">
                <SocialIcon>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="4" y="4" width="16" height="16" rx="5" />
                    <circle cx="12" cy="12" r="3.5" />
                    <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
                  </svg>
                </SocialIcon>
              </a>
              <a href="https://www.linkedin.com/company/112506808/admin/?lipi=urn%3Ali%3Apage%3Ad_flagship3_people%3BWLy5jAvNQDyHRZPKyMuH5Q%3D%3D" target="_blank" rel="noreferrer" aria-label="LinkedIn">
                <SocialIcon>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                    <path d="M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3A1.97 1.97 0 1 0 5.3 6.94 1.97 1.97 0 0 0 5.25 3ZM20 20h-3.37v-5.58c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.95V20H9.25V8.5h3.24v1.57h.05c.45-.85 1.56-1.75 3.22-1.75 3.45 0 4.09 2.27 4.09 5.22V20Z" />
                  </svg>
                </SocialIcon>
              </a>
              <a href="https://www.facebook.com/share/18BTtA9y1w/" target="_blank" rel="noreferrer" aria-label="Facebook">
                <SocialIcon>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                    <path d="M13.5 21v-7h2.35l.35-2.73H13.5V9.53c0-.79.22-1.33 1.36-1.33h1.45V5.76c-.25-.03-1.1-.11-2.09-.11-2.06 0-3.47 1.26-3.47 3.57v2.05H8.4V14h2.35v7h2.75Z" />
                  </svg>
                </SocialIcon>
              </a>
              <a href="https://wa.me/96176340009" target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <SocialIcon>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                    <path d="M17.6 6.3A8.53 8.53 0 0 0 3.42 15.7L2 22l6.47-1.68a8.52 8.52 0 0 0 4.08 1.04h.01a8.55 8.55 0 0 0 5.04-15.06Zm-5.04 13.6h-.01a7.06 7.06 0 0 1-3.61-1l-.26-.16-3.84 1 1.03-3.74-.17-.27a7.11 7.11 0 1 1 6.86 4.17Z" />
                  </svg>
                </SocialIcon>
              </a>
            </div>
          </div>

          {footerGroups.map((group) => (
            <div key={group.heading}>
              <p className="text-sm font-semibold text-white">{t(group.heading)} <span className="font-inter text-xs text-white/60">{t(group.headingEn)}</span></p>
              <div className="mt-5 flex flex-col gap-3">
                {group.links.map((link) =>
                  link.target ? (
                    <ScrollLink
                      key={link.label}
                      to={link.target}
                      smooth
                      offset={-84}
                      duration={400}
                      className="cursor-pointer text-sm text-white/60 transition hover:text-white"
                    >
                      {t(link.label)} <span className="font-inter text-xs">{link.labelEn ? t(link.labelEn) : ""}</span>
                    </ScrollLink>
                  ) : (
                    <span key={link.label} className="text-sm text-white/60">
                      {t(link.label)} <span className="font-inter text-xs">{link.labelEn ? t(link.labelEn) : ""}</span>
                    </span>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 border-t border-white/10 pt-8">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="font-inter text-sm text-white/60">{t("landing.footer.copyright")}</p>
            <button
              type="button"
              onClick={toggleLanguage}
              className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:border-white hover:text-white"
            >
              <span className={isArabic ? "font-inter" : ""}>
                {isArabic ? t("common.toggleToEnglish") : t("common.toggleToArabic")}
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
