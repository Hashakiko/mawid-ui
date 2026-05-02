import type {
  AnalyticsDashboardResponse,
  AnalyticsHeatmapCell,
  AnalyticsRevenuePoint,
  AnalyticsTopService,
  ApiResponse
} from "@mawid/shared";
import axios from "axios";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { formatLbpFromUsd, formatUsd } from "@/lib/format";
import { useAuthStore } from "@/store/auth";

const dayTranslationKeys: Record<number, string> = {
  0: "sunday",
  1: "monday",
  2: "tuesday",
  3: "wednesday",
  4: "thursday",
  5: "friday",
  6: "saturday"
};

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
    return error.response.data.error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const formatPercent = (value: number, language: string): string =>
  new Intl.NumberFormat(language === "ar" ? "ar-LB" : "en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1
  }).format(value);

const formatHourLabel = (hour: number, language: string): string => {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    hour: "numeric",
    hour12: true
  }).format(date);
};

const getHeatmapTone = (count: number, maxCount: number): string => {
  if (count === 0 || maxCount === 0) {
    return "rgba(226,232,240,0.55)";
  }

  const intensity = count / maxCount;

  if (intensity >= 0.8) {
    return "rgba(15,118,110,0.95)";
  }

  if (intensity >= 0.6) {
    return "rgba(13,148,136,0.82)";
  }

  if (intensity >= 0.4) {
    return "rgba(20,184,166,0.68)";
  }

  if (intensity >= 0.2) {
    return "rgba(94,234,212,0.72)";
  }

  return "rgba(204,251,241,0.92)";
};

const WeekRevenueChart = (props: {
  points: AnalyticsRevenuePoint[];
  language: string;
  lbpRate: number;
}): JSX.Element => {
  const { t } = useTranslation();
  const maxRevenue = Math.max(...props.points.map((point) => Number(point.revenueUsd)), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.home.weekRevenue.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("dashboard.home.weekRevenue.description")}</p>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-3">
        {props.points.map((point) => {
          const height = Math.max(12, (Number(point.revenueUsd) / maxRevenue) * 180);

          return (
            <article key={point.date} className="flex min-w-0 flex-col items-center gap-3 rounded-[1.5rem] bg-slate-50 px-3 py-4">
              <div className="flex h-[200px] w-full items-end justify-center rounded-[1.25rem] bg-white px-2 py-3 shadow-inner">
                <div
                  className="w-full rounded-full bg-gradient-to-t from-brand-700 via-teal-500 to-emerald-300"
                  style={{ height }}
                />
              </div>
              <div className="text-center">
                <p className="text-xs font-semibold text-slate-900">
                  {t(`wizard.days.${dayTranslationKeys[point.dayOfWeek]}`)}
                </p>
                <p className="mt-1 text-xs text-slate-500">{formatUsd(point.revenueUsd, props.language)}</p>
                <p className="text-[11px] text-slate-400">{formatLbpFromUsd(point.revenueUsd, props.lbpRate, props.language)}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

const TopServicesChart = (props: {
  services: AnalyticsTopService[];
  language: string;
  lbpRate: number;
}): JSX.Element => {
  const { t } = useTranslation();
  const maxBookings = Math.max(...props.services.map((service) => service.bookingsCount), 1);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.home.topServices.title")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("dashboard.home.topServices.description")}</p>
      </div>

      {props.services.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
          {t("dashboard.home.empty")}
        </div>
      ) : (
        <div className="space-y-4">
          {props.services.map((service) => (
            <article key={service.serviceId} className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{service.nameAr}</p>
                  <p className="truncate text-xs text-slate-500">
                    {t("dashboard.home.topServices.bookings", { count: service.bookingsCount })}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-sm font-semibold text-slate-900">{formatUsd(service.revenueUsd, props.language)}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatLbpFromUsd(service.revenueUsd, props.lbpRate, props.language)}
                  </p>
                </div>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
                  style={{ width: `${Math.max(12, (service.bookingsCount / maxBookings) * 100)}%` }}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

const BusiestHoursHeatmap = (props: {
  cells: AnalyticsHeatmapCell[];
  hourRangeStart: number;
  hourRangeEnd: number;
  language: string;
}): JSX.Element => {
  const { t } = useTranslation();
  const maxCount = Math.max(...props.cells.map((cell) => cell.count), 0);
  const hours = Array.from(
    { length: props.hourRangeEnd - props.hourRangeStart + 1 },
    (_, index) => props.hourRangeStart + index
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.home.heatmap.title")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("dashboard.home.heatmap.description")}</p>
      </div>

      <div className="overflow-x-auto">
        <div
          className="grid min-w-[760px] gap-2"
          style={{ gridTemplateColumns: `120px repeat(${hours.length}, minmax(44px, 1fr))` }}
        >
          <div />
          {hours.map((hour) => (
            <div key={hour} className="text-center text-xs font-medium text-slate-500">
              {formatHourLabel(hour, props.language)}
            </div>
          ))}

          {[0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => (
            <div key={dayOfWeek} className="contents">
              <div className="flex items-center text-sm font-semibold text-slate-700">
                {t(`wizard.days.${dayTranslationKeys[dayOfWeek]}`)}
              </div>
              {hours.map((hour) => {
                const cell = props.cells.find((entry) => entry.dayOfWeek === dayOfWeek && entry.hour === hour);
                const count = cell?.count ?? 0;

                return (
                  <div
                    key={`${dayOfWeek}-${hour}`}
                    className="flex h-12 items-center justify-center rounded-[1rem] text-xs font-semibold text-slate-900"
                    style={{ backgroundColor: getHeatmapTone(count, maxCount) }}
                    title={`${t(`wizard.days.${dayTranslationKeys[dayOfWeek]}`)} - ${formatHourLabel(hour, props.language)}: ${count}`}
                  >
                    {count > 0 ? count : ""}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DashboardHome = (): JSX.Element => {
  const { t, i18n } = useTranslation();
  const business = useAuthStore((state) => state.business);
  const [analytics, setAnalytics] = useState<AnalyticsDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadAnalytics = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await api.get<ApiResponse<AnalyticsDashboardResponse>>("/analytics/dashboard");

        if (!isMounted || !response.data.success) {
          return;
        }

        setAnalytics(response.data.data);
      } catch (error: unknown) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(extractApiError(error, t("dashboard.home.errors.loadFailed")));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadAnalytics();

    const intervalId = window.setInterval(() => {
      void loadAnalytics();
    }, 60_000);

    const handleFocus = (): void => {
      void loadAnalytics();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [t]);

  const lbpRate = business?.lbpRate ?? 89500;
  const weekRevenueTotal = analytics?.weekRevenue.reduce((sum, point) => sum + Number(point.revenueUsd), 0) ?? 0;

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-medium text-brand-700">{t("dashboard.home.eyebrow")}</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">
          {t("dashboard.home.title", { name: business?.nameAr ?? t("common.brandArabic") })}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">{t("dashboard.home.description")}</p>
        {errorMessage ? (
          <p className="mt-4 rounded-[1rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.home.today.appointments")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">
            {isLoading ? t("common.loading") : analytics?.today.appointmentsCount ?? 0}
          </p>
        </article>

        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.home.today.revenue")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">
            {isLoading || !analytics ? t("common.loading") : formatUsd(analytics.today.revenueUsd, i18n.language)}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {isLoading || !analytics
              ? ""
              : formatLbpFromUsd(analytics.today.revenueUsd, lbpRate, i18n.language)}
          </p>
        </article>

        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.home.today.weekRevenue")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">
            {isLoading ? t("common.loading") : formatUsd(String(weekRevenueTotal), i18n.language)}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {isLoading ? "" : formatLbpFromUsd(String(weekRevenueTotal), lbpRate, i18n.language)}
          </p>
        </article>

        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.home.today.noShowRate")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">
            {isLoading || !analytics ? t("common.loading") : `${formatPercent(analytics.noShowRate.percentage, i18n.language)}%`}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {isLoading || !analytics
              ? ""
              : t("dashboard.home.today.noShowMeta", {
                  missed: analytics.noShowRate.noShowCount,
                  total: analytics.noShowRate.totalConsidered
                })}
          </p>
        </article>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          {isLoading || !analytics ? (
            <p className="text-sm font-medium text-brand-700">{t("common.loading")}</p>
          ) : (
            <WeekRevenueChart points={analytics.weekRevenue} language={i18n.language} lbpRate={lbpRate} />
          )}
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          {isLoading || !analytics ? (
            <p className="text-sm font-medium text-brand-700">{t("common.loading")}</p>
          ) : (
            <TopServicesChart services={analytics.topServices} language={i18n.language} lbpRate={lbpRate} />
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.home.noShow.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("dashboard.home.noShow.description")}</p>

          <div className="mt-8 rounded-[1.75rem] bg-slate-50 p-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">{t("dashboard.home.noShow.rate")}</p>
                <p className="mt-3 text-5xl font-semibold text-slate-950">
                  {isLoading || !analytics ? t("common.loading") : `${formatPercent(analytics.noShowRate.percentage, i18n.language)}%`}
                </p>
              </div>
              <div className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
                {isLoading || !analytics
                  ? ""
                  : t("dashboard.home.noShow.counter", {
                      missed: analytics.noShowRate.noShowCount,
                      total: analytics.noShowRate.totalConsidered
                    })}
              </div>
            </div>

            <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400"
                style={{ width: `${Math.min(100, analytics?.noShowRate.percentage ?? 0)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          {isLoading || !analytics ? (
            <p className="text-sm font-medium text-brand-700">{t("common.loading")}</p>
          ) : (
            <BusiestHoursHeatmap
              cells={analytics.busiestHours.cells}
              hourRangeStart={analytics.busiestHours.hourRangeStart}
              hourRangeEnd={analytics.busiestHours.hourRangeEnd}
              language={i18n.language}
            />
          )}
        </div>
      </div>
    </section>
  );
};
