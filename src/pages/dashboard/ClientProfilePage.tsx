import type {
  ApiResponse,
  ClientProfile,
  ClientProfileResponse,
  UpdateClientNotesResult
} from "@mawid/shared";
import axios from "axios";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { formatLbpFromUsd, formatUsd } from "@/lib/format";
import { useAuthStore } from "@/store/auth";

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
    return error.response.data.error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const formatDateTime = (value: string, language: string): string =>
  new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));

const getStatusTone = (status: string): string => {
  switch (status) {
    case "COMPLETED":
      return "bg-emerald-50 text-emerald-700";
    case "NO_SHOW":
      return "bg-amber-50 text-amber-700";
    case "CANCELLED":
      return "bg-rose-50 text-rose-700";
    default:
      return "bg-sky-50 text-sky-700";
  }
};

export const ClientProfilePage = (): JSX.Element => {
  const { clientId } = useParams();
  const { t, i18n } = useTranslation();
  const business = useAuthStore((state) => state.business);
  const [client, setClient] = useState<ClientProfile | null>(null);
  const [notes, setNotes] = useState("");
  const [savedNotes, setSavedNotes] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadClient = async (): Promise<void> => {
      if (!clientId) {
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await api.get<ApiResponse<ClientProfileResponse>>(`/clients/${clientId}`);

        if (!isMounted || !response.data.success) {
          return;
        }

        setClient(response.data.data.client);
        setNotes(response.data.data.client.notes ?? "");
        setSavedNotes(response.data.data.client.notes ?? "");
      } catch (error: unknown) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(extractApiError(error, t("dashboard.clientProfile.errors.loadFailed")));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadClient();

    return () => {
      isMounted = false;
    };
  }, [clientId, t]);

  const saveNotes = async (): Promise<void> => {
    if (!clientId || notes === savedNotes) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await api.patch<ApiResponse<UpdateClientNotesResult>>(`/clients/${clientId}/notes`, {
        notes: notes.trim() || undefined
      });

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      const result = response.data.data;

      setSavedNotes(result.client.notes ?? "");
      setClient((current) =>
        current
          ? {
              ...current,
              notes: result.client.notes,
              updatedAt: result.client.updatedAt
            }
          : current
      );
      setSuccessMessage(t("dashboard.clientProfile.feedback.notesSaved"));
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.clientProfile.errors.notesSaveFailed")));
    } finally {
      setIsSaving(false);
    }
  };

  const lbpRate = business?.lbpRate ?? 89500;

  if (isLoading) {
    return (
      <section className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
        <p className="text-sm font-medium text-brand-700">{t("common.loading")}</p>
      </section>
    );
  }

  if (!client) {
    return (
      <section className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
        <Link to="/dashboard/clients" className="text-sm font-semibold text-brand-700">
          {t("dashboard.clientProfile.back")}
        </Link>
        <p className="mt-4 text-sm text-rose-700">{errorMessage ?? t("dashboard.clientProfile.errors.loadFailed")}</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <Link to="/dashboard/clients" className="text-sm font-semibold text-brand-700">
          {t("dashboard.clientProfile.back")}
        </Link>
        <p className="mt-4 text-sm font-medium text-brand-700">{t("dashboard.clientProfile.eyebrow")}</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">{client.nameAr}</h1>
        <p dir="ltr" className="mt-3 text-base font-medium text-slate-600">
          {client.phone}
        </p>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500">
          {t("dashboard.clientProfile.lastVisit", {
            date: client.lastVisitAt ? formatDateTime(client.lastVisitAt, i18n.language) : t("dashboard.clients.never")
          })}
        </p>
        {errorMessage ? (
          <p className="mt-4 rounded-[1rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p>
        ) : null}
        {successMessage ? (
          <p className="mt-4 rounded-[1rem] bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.clientProfile.cards.totalVisits")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">{client.totalVisits}</p>
        </article>
        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.clientProfile.cards.completedVisits")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">{client.completedVisits}</p>
        </article>
        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.clientProfile.cards.confirmedVisits")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">{client.confirmedVisits}</p>
        </article>
        <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
          <p className="text-sm font-medium text-slate-500">{t("dashboard.clientProfile.cards.noShows")}</p>
          <p className="mt-4 text-3xl font-semibold text-slate-950">{client.noShowCount}</p>
        </article>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.clientProfile.notes.title")}</h2>
              <p className="mt-1 text-sm text-slate-500">{t("dashboard.clientProfile.notes.description")}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {isSaving ? t("dashboard.clientProfile.notes.saving") : t("dashboard.clientProfile.notes.blurHint")}
            </span>
          </div>
          <textarea
            rows={12}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            onBlur={() => {
              void saveNotes();
            }}
            placeholder={t("dashboard.clientProfile.notes.placeholder")}
            className="mt-5 w-full rounded-[1.5rem] border border-slate-300 bg-slate-50 px-4 py-4 outline-none transition focus:border-brand-500 focus:bg-white"
          />
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)]">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.clientProfile.visits.title")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("dashboard.clientProfile.visits.description")}</p>
          </div>

          <div className="mt-6 space-y-4">
            {client.visits.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
                {t("dashboard.home.empty")}
              </div>
            ) : (
              client.visits.map((visit) => (
                <article key={visit.id} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-semibold text-slate-950">{visit.service.nameAr}</h3>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusTone(visit.status)}`}>
                          {t(`dashboard.clients.status.${visit.status.toLowerCase()}`)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{visit.staff.nameAr}</p>
                      <p className="mt-2 text-sm leading-7 text-slate-500">
                        {formatDateTime(visit.startsAt, i18n.language)}
                      </p>
                      {visit.notes ? <p className="mt-3 text-sm leading-7 text-slate-600">{visit.notes}</p> : null}
                    </div>

                    <div className="rounded-[1.25rem] bg-white px-4 py-3 shadow-sm">
                      <p className="text-xs font-medium text-slate-500">{t("dashboard.clientProfile.visits.price")}</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {formatUsd(visit.service.priceUsd, i18n.language)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatLbpFromUsd(visit.service.priceUsd, lbpRate, i18n.language)}
                      </p>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
