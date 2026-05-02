import type { ApiResponse, ClientListItem, ClientListResponse } from "@mawid/shared";
import axios from "axios";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
    return error.response.data.error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const formatDateTime = (value: string | null, language: string, emptyLabel: string): string => {
  if (!value) {
    return emptyLabel;
  }

  return new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
};

const getStatusTone = (status: ClientListItem["lastBookingStatus"]): string => {
  switch (status) {
    case "COMPLETED":
      return "bg-emerald-50 text-emerald-700";
    case "NO_SHOW":
      return "bg-amber-50 text-amber-700";
    case "CANCELLED":
      return "bg-rose-50 text-rose-700";
    case "CONFIRMED":
      return "bg-sky-50 text-sky-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
};

export const ClientsPage = (): JSX.Element => {
  const { t, i18n } = useTranslation();
  const [clients, setClients] = useState<ClientListItem[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setPage(1);
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    let isMounted = true;

    const loadClients = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const searchParams = new URLSearchParams({
          page: String(page),
          pageSize: "10"
        });

        if (query.trim()) {
          searchParams.set("query", query.trim());
        }

        const response = await api.get<ApiResponse<ClientListResponse>>(`/clients?${searchParams.toString()}`);

        if (!isMounted || !response.data.success) {
          return;
        }

        setClients(response.data.data.clients);
        setTotalPages(response.data.data.pagination.totalPages);
        setTotalItems(response.data.data.pagination.totalItems);
      } catch (error: unknown) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(extractApiError(error, t("dashboard.clients.errors.loadFailed")));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadClients();

    return () => {
      isMounted = false;
    };
  }, [page, query, t]);

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-medium text-brand-700">{t("dashboard.clients.eyebrow")}</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">{t("dashboard.clients.title")}</h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">{t("dashboard.clients.description")}</p>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_160px]">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("dashboard.clients.searchPlaceholder")}
            className="rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:bg-white"
          />
          <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3 text-center">
            <p className="text-xs font-medium text-slate-500">{t("dashboard.clients.totalLabel")}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">{totalItems}</p>
          </div>
        </div>

        {errorMessage ? (
          <p className="mt-4 rounded-[1rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p>
        ) : null}
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
        {isLoading ? (
          <p className="text-sm font-medium text-brand-700">{t("common.loading")}</p>
        ) : clients.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.clients.emptyTitle")}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-500">{t("dashboard.clients.emptyDescription")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {clients.map((client) => (
              <Link
                key={client.id}
                to={`/dashboard/clients/${client.id}`}
                className="block rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-[0_18px_40px_rgba(15,23,42,0.06)]"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="truncate text-xl font-semibold text-slate-950">{client.nameAr}</h2>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusTone(client.lastBookingStatus)}`}>
                        {client.lastBookingStatus
                          ? t(`dashboard.clients.status.${client.lastBookingStatus.toLowerCase()}`)
                          : t("dashboard.clients.status.none")}
                      </span>
                    </div>
                    <p dir="ltr" className="mt-2 text-sm font-medium text-slate-600">
                      {client.phone}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {t("dashboard.clients.lastVisit", {
                        date: formatDateTime(client.lastVisitAt, i18n.language, t("dashboard.clients.never"))
                      })}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-[1.25rem] bg-white px-4 py-3 text-center shadow-sm">
                      <p className="text-xs font-medium text-slate-500">{t("dashboard.clients.cards.visits")}</p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">{client.totalVisits}</p>
                    </div>
                    <div className="rounded-[1.25rem] bg-white px-4 py-3 text-center shadow-sm">
                      <p className="text-xs font-medium text-slate-500">{t("dashboard.clients.cards.completed")}</p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">{client.completedVisits}</p>
                    </div>
                    <div className="rounded-[1.25rem] bg-white px-4 py-3 text-center shadow-sm">
                      <p className="text-xs font-medium text-slate-500">{t("dashboard.clients.cards.noShows")}</p>
                      <p className="mt-2 text-2xl font-semibold text-slate-950">{client.noShowCount}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("dashboard.clients.actions.previous")}
          </button>
          <p className="text-sm text-slate-500">
            {t("dashboard.clients.pagination", { page, totalPages })}
          </p>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages}
            className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("dashboard.clients.actions.next")}
          </button>
        </div>
      </div>
    </section>
  );
};
