import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet } from "react-router-dom";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { useAuthStore } from "@/store/auth";

const dashboardNavKeys = [
  { key: "home", path: "/dashboard/home", upcoming: false },
  { key: "calendar", path: "/dashboard/calendar", upcoming: false },
  { key: "services", path: "/dashboard/services", upcoming: false },
  { key: "staff", path: "/dashboard/staff", upcoming: false },
  { key: "clients", path: "/dashboard/clients", upcoming: false },
  { key: "settings", path: "/dashboard/settings", upcoming: false }
] as const;

const getBusinessInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

export const DashboardShell = (): JSX.Element => {
  const { t } = useTranslation();
  const business = useAuthStore((state) => state.business);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const initials = useMemo(() => getBusinessInitials(business?.nameAr ?? t("common.brandEnglish")), [business?.nameAr, t]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(15,118,110,0.16),transparent_24%),linear-gradient(180deg,#f8fafc_0%,#ecfeff_100%)]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] gap-6 px-4 py-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:px-6">
        <aside className="rounded-[2rem] border border-slate-200/80 bg-slate-950 px-6 py-8 text-white shadow-[0_30px_80px_rgba(2,6,23,0.18)]">
          <div className="space-y-2 border-b border-white/10 pb-6">
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-teal-200">{t("dashboard.shell.ownerSpace")}</p>
            <h1 className="text-2xl font-semibold">{business?.nameAr ?? t("common.brandArabic")}</h1>
            <p className="text-sm text-slate-300">{business?.nameEn ?? t("dashboard.shell.readyToRun")}</p>
          </div>

          <nav className="mt-8 space-y-2">
            {dashboardNavKeys.map((item) => (
              item.upcoming ? (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-[1.25rem] px-4 py-3 text-sm font-medium text-slate-300"
                >
                  <span>{t(`dashboard.nav.${item.key}`)}</span>
                  <span className="text-[11px] text-slate-400">{t("dashboard.shell.soon")}</span>
                </div>
              ) : (
                <NavLink
                  key={item.key}
                  to={item.path}
                  className={({ isActive }) =>
                    [
                      "flex items-center justify-between rounded-[1.25rem] px-4 py-3 text-sm font-medium transition",
                      isActive ? "bg-white text-slate-950" : "text-slate-300 hover:bg-white/10 hover:text-white"
                    ].join(" ")
                  }
                >
                  <span>{t(`dashboard.nav.${item.key}`)}</span>
                </NavLink>
              )
            ))}
          </nav>

          <button
            type="button"
            onClick={clearAuth}
            className="mt-8 inline-flex w-full items-center justify-center rounded-full border border-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            {t("dashboard.shell.logout")}
          </button>
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <header className="rounded-[2rem] border border-white/80 bg-white/90 px-5 py-4 shadow-[0_20px_50px_rgba(15,23,42,0.08)] backdrop-blur">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-brand-700">{t("dashboard.shell.overview")}</p>
                <h2 className="text-2xl font-semibold text-slate-950">{business?.nameAr ?? t("common.brandArabic")}</h2>
              </div>

              <div className="flex items-center gap-4">
                <LanguageToggle fixed={false} />
                <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2">
                  {business?.logoUrl ? (
                    <img
                      src={business.logoUrl}
                      alt={business.nameAr}
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-white">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{business?.nameAr ?? t("common.brandArabic")}</p>
                    <p className="truncate text-xs text-slate-500">{business?.phone ?? t("dashboard.shell.ownerAccount")}</p>
                  </div>
                </div>
              </div>
            </div>
          </header>

          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
