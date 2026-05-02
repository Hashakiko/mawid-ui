import type {
  ApiResponse,
  Business,
  BusinessSettingsResponse,
  BusinessUsageSummary,
  UpdateBusinessInput,
  UpdateWorkingHoursInput,
  UploadBusinessLogoResult,
  WorkingHours
} from "@mawid/shared";
import { DEFAULT_WORKING_HOURS, MAX_ADVANCE_DAYS } from "@mawid/shared";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { mapBusinessToAuthenticatedBusiness } from "@/lib/business";
import { useAuthStore } from "@/store/auth";

interface SettingsFormState {
  nameAr: string;
  nameEn: string;
  address: string;
  googleMapsUrl: string;
  instagramHandle: string;
  advanceDays: number;
  bufferMinutes: number;
  isOpen: boolean;
  closedBookingMessageAr: string;
  logoUrl: string | null;
}

const dayTranslationKeys = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday"
] as const;

const bufferOptions = [0, 5, 10, 15] as const;

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
    return error.response.data.error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const createInitialState = (business: Business | null): SettingsFormState => ({
  nameAr: business?.nameAr ?? "",
  nameEn: business?.nameEn ?? "",
  address: business?.address ?? "",
  googleMapsUrl: business?.googleMapsUrl ?? "",
  instagramHandle: business?.instagramHandle ?? "",
  advanceDays: business?.advanceDays ?? 30,
  bufferMinutes: business?.bufferMinutes ?? 0,
  isOpen: business?.isOpen ?? true,
  closedBookingMessageAr: business?.closedBookingMessageAr ?? "",
  logoUrl: business?.logoUrl ?? null
});

const normalizeWorkingHours = (workingHours: WorkingHours[]): WorkingHours[] => {
  const byDay = new Map(workingHours.map((entry) => [entry.dayOfWeek, entry]));

  return DEFAULT_WORKING_HOURS.map((entry) => {
    const existing = byDay.get(entry.dayOfWeek);

    return {
      id: existing?.id ?? `settings-day-${entry.dayOfWeek}`,
      businessId: existing?.businessId ?? "",
      dayOfWeek: entry.dayOfWeek,
      isOpen: existing?.isOpen ?? entry.isOpen,
      openTime: existing?.openTime ?? entry.openTime,
      closeTime: existing?.closeTime ?? entry.closeTime
    };
  });
};

const formatBusinessDate = (value: string | null, language: string, fallback: string): string => {
  if (!value) {
    return fallback;
  }

  return new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(value));
};

const formatUsageMonth = (usage: BusinessUsageSummary | null, language: string, fallback: string): string => {
  if (!usage) {
    return fallback;
  }

  return new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    month: "long",
    year: "numeric"
  }).format(new Date(usage.monthStart));
};

export const SettingsPage = (): JSX.Element => {
  const { t, i18n } = useTranslation();
  const setBusiness = useAuthStore((state) => state.setBusiness);
  const [loadedBusiness, setLoadedBusiness] = useState<Business | null>(null);
  const [usage, setUsage] = useState<BusinessUsageSummary | null>(null);
  const [workingHours, setWorkingHours] = useState<WorkingHours[]>(() => normalizeWorkingHours([]));
  const [formState, setFormState] = useState<SettingsFormState>(() => createInitialState(null));
  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadSettings = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await api.get<ApiResponse<BusinessSettingsResponse>>("/business/settings");

        if (isCancelled || !response.data.success) {
          return;
        }

        const nextBusiness = response.data.data.business;
        setLoadedBusiness(nextBusiness);
        setBusiness(mapBusinessToAuthenticatedBusiness(nextBusiness));
        setUsage(response.data.data.usage);
        setWorkingHours(normalizeWorkingHours(response.data.data.workingHours));
        setFormState(createInitialState(nextBusiness));
        setLogoPreviewUrl(nextBusiness.logoUrl);
      } catch (error: unknown) {
        if (!isCancelled) {
          setErrorMessage(extractApiError(error, t("dashboard.settings.errors.loadFailed")));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadSettings();

    return () => {
      isCancelled = true;
    };
  }, [setBusiness, t]);

  useEffect(() => {
    return () => {
      if (logoPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreviewUrl);
      }
    };
  }, [logoPreviewUrl]);

  const publicBookingUrl = useMemo(() => {
    if (!loadedBusiness?.slug) {
      return null;
    }

    const origin =
      typeof window !== "undefined" && window.location.origin.length > 0
        ? window.location.origin
        : "https://mawid.app";

    return `${origin}/${loadedBusiness.slug}`;
  }, [loadedBusiness?.slug]);

  const nextBillingDate = loadedBusiness?.nextBillingAt ?? loadedBusiness?.trialEndsAt ?? null;

  const handleFieldChange =
    (field: keyof SettingsFormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): void => {
      const rawValue = event.target.value;
      setSuccessMessage(null);
      setErrorMessage(null);
      setFormState((current) => ({
        ...current,
        [field]:
          field === "advanceDays" || field === "bufferMinutes"
            ? Number(rawValue)
            : field === "isOpen"
              ? rawValue === "true"
              : rawValue
      }));
    };

  const handleOpenToggle = (nextIsOpen: boolean): void => {
    setSuccessMessage(null);
    setErrorMessage(null);
    setFormState((current) => ({
      ...current,
      isOpen: nextIsOpen
    }));
  };

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      return;
    }

    if (logoPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreviewUrl);
    }

    setSelectedLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
  };

  const handleWorkingHourChange = (
    dayOfWeek: number,
    field: "isOpen" | "openTime" | "closeTime",
    value: boolean | string
  ): void => {
    setSuccessMessage(null);
    setErrorMessage(null);
    setWorkingHours((current) =>
      current.map((entry) => (entry.dayOfWeek === dayOfWeek ? { ...entry, [field]: value } : entry))
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!formState.nameAr.trim()) {
      setErrorMessage(t("dashboard.settings.errors.nameRequired"));
      return;
    }

    const invalidDay = workingHours.find((entry) => entry.isOpen && entry.openTime >= entry.closeTime);

    if (invalidDay) {
      setErrorMessage(t("dashboard.settings.errors.invalidWorkingHours"));
      return;
    }

    setIsSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      let logoUrl = formState.logoUrl;

      if (selectedLogoFile) {
        const formData = new FormData();
        formData.append("file", selectedLogoFile);

        const uploadResponse = await api.post<ApiResponse<UploadBusinessLogoResult>>("/business/logo", formData, {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        });

        if (!uploadResponse.data.success) {
          throw new Error(uploadResponse.data.error.message);
        }

        logoUrl = uploadResponse.data.data.logoUrl;
      }

      const businessPayload: UpdateBusinessInput = {
        nameAr: formState.nameAr.trim(),
        nameEn: formState.nameEn.trim(),
        address: formState.address.trim(),
        googleMapsUrl: formState.googleMapsUrl.trim(),
        instagramHandle: formState.instagramHandle.trim(),
        advanceDays: formState.advanceDays,
        bufferMinutes: formState.bufferMinutes,
        isOpen: formState.isOpen,
        closedBookingMessageAr: formState.closedBookingMessageAr.trim(),
        ...(logoUrl ? { logoUrl } : {})
      };

      const workingHoursPayload: UpdateWorkingHoursInput = {
        workingHours: workingHours.map((entry) => ({
          dayOfWeek: entry.dayOfWeek,
          isOpen: entry.isOpen,
          openTime: entry.openTime,
          closeTime: entry.closeTime
        }))
      };

      const [businessResponse, workingHoursResponse] = await Promise.all([
        api.patch<ApiResponse<{ business: Business }>>("/business", businessPayload),
        api.put<ApiResponse<{ workingHours: WorkingHours[] }>>("/business/working-hours", workingHoursPayload)
      ]);

      if (!businessResponse.data.success || !workingHoursResponse.data.success) {
        throw new Error(t("dashboard.settings.errors.saveFailed"));
      }

      const nextBusiness = businessResponse.data.data.business;
      setLoadedBusiness(nextBusiness);
      setBusiness(mapBusinessToAuthenticatedBusiness(nextBusiness));
      setFormState(createInitialState(nextBusiness));
      setWorkingHours(normalizeWorkingHours(workingHoursResponse.data.data.workingHours));
      setSelectedLogoFile(null);
      setLogoPreviewUrl(nextBusiness.logoUrl);
      setSuccessMessage(t("dashboard.settings.feedback.saved"));
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.settings.errors.saveFailed")));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <section className="rounded-[2rem] border border-white/80 bg-white/90 px-8 py-10 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-medium text-brand-700">{t("dashboard.settings.loading")}</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-brand-700">{t("dashboard.settings.eyebrow")}</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">{t("dashboard.settings.title")}</h1>
            <p className="mt-4 text-base leading-8 text-slate-600">{t("dashboard.settings.description")}</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-[1.5rem] border border-brand-100 bg-brand-50 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">
                {t("dashboard.settings.publicBookingLink")}
              </p>
              <p className="mt-2 text-sm font-semibold text-brand-950" dir="ltr">
                {publicBookingUrl ?? t("dashboard.settings.notAvailable")}
              </p>
            </div>
            <div
              className={`rounded-[1.5rem] px-5 py-4 ${
                formState.isOpen ? "border border-emerald-100 bg-emerald-50" : "border border-amber-100 bg-amber-50"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                {t("dashboard.settings.bookingStatus.title")}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-950">
                {formState.isOpen
                  ? t("dashboard.settings.bookingStatus.open")
                  : t("dashboard.settings.bookingStatus.closed")}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="space-y-6 rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-[0_18px_40px_rgba(15,23,42,0.05)]"
        >
          <section className="space-y-5 rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.settings.identity.title")}</h2>
                <p className="mt-2 text-sm leading-7 text-slate-500">{t("dashboard.settings.identity.description")}</p>
              </div>
              <div className="rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white">
                {t("dashboard.settings.identity.badge")}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-[180px_minmax(0,1fr)]">
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.logo")}</label>
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-[1.5rem] border border-dashed border-slate-300 bg-white">
                  {logoPreviewUrl ? (
                    <img
                      src={logoPreviewUrl}
                      alt={formState.nameAr || t("common.brandArabic")}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="px-4 text-center text-sm font-semibold text-slate-500">
                      {t("wizard.fields.logoPlaceholder")}
                    </span>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                  onChange={handleLogoChange}
                />
                <p className="text-sm text-slate-500">{t("dashboard.settings.identity.logoHint")}</p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.nameAr")}</label>
                  <input
                    value={formState.nameAr}
                    onChange={handleFieldChange("nameAr")}
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.nameEn")}</label>
                  <input
                    value={formState.nameEn}
                    onChange={handleFieldChange("nameEn")}
                    dir="ltr"
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.address")}</label>
                  <textarea
                    value={formState.address}
                    onChange={handleFieldChange("address")}
                    rows={4}
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.googleMapsUrl")}</label>
                  <input
                    value={formState.googleMapsUrl}
                    onChange={handleFieldChange("googleMapsUrl")}
                    dir="ltr"
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    {t("wizard.fields.instagramPageName")}
                  </label>
                  <div className="flex items-center rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                    <span className="text-sm font-semibold text-slate-500">@</span>
                    <input
                      value={formState.instagramHandle}
                      onChange={handleFieldChange("instagramHandle")}
                      dir="ltr"
                      className="w-full bg-transparent px-3 text-base outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-5 rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.settings.bookingControls.title")}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-500">{t("dashboard.settings.bookingControls.description")}</p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
              <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5">
                <p className="text-sm font-semibold text-slate-900">{t("dashboard.settings.bookingControls.openToggle")}</p>
                <p className="mt-2 text-sm leading-7 text-slate-500">{t("dashboard.settings.bookingControls.openHint")}</p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenToggle(true)}
                    className={`rounded-full px-5 py-3 text-sm font-semibold transition ${
                      formState.isOpen
                        ? "bg-emerald-600 text-white"
                        : "border border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    {t("dashboard.settings.bookingStatus.open")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenToggle(false)}
                    className={`rounded-full px-5 py-3 text-sm font-semibold transition ${
                      !formState.isOpen
                        ? "bg-amber-500 text-white"
                        : "border border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    {t("dashboard.settings.bookingStatus.closed")}
                  </button>
                </div>

                <div className="mt-5 space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    {t("dashboard.settings.bookingControls.closedMessage")}
                  </label>
                  <textarea
                    value={formState.closedBookingMessageAr}
                    onChange={handleFieldChange("closedBookingMessageAr")}
                    rows={4}
                    placeholder={t("dashboard.settings.bookingControls.closedMessagePlaceholder")}
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  <p className="text-sm leading-7 text-slate-500">
                    {t("dashboard.settings.bookingControls.closedMessageHint")}
                  </p>
                </div>
              </div>

              <div className="grid gap-5">
                <div className="space-y-2 rounded-[1.5rem] border border-slate-200 bg-white p-5">
                  <label className="block text-sm font-semibold text-slate-800">
                    {t("dashboard.settings.bookingControls.advanceDays")}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={MAX_ADVANCE_DAYS}
                    value={formState.advanceDays}
                    onChange={handleFieldChange("advanceDays")}
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  <p className="text-sm leading-7 text-slate-500">
                    {t("dashboard.settings.bookingControls.advanceDaysHint")}
                  </p>
                </div>

                <div className="space-y-2 rounded-[1.5rem] border border-slate-200 bg-white p-5">
                  <label className="block text-sm font-semibold text-slate-800">
                    {t("dashboard.settings.bookingControls.bufferMinutes")}
                  </label>
                  <select
                    value={formState.bufferMinutes}
                    onChange={handleFieldChange("bufferMinutes")}
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  >
                    {bufferOptions.map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {t("dashboard.settings.bookingControls.bufferOption", { count: minutes })}
                      </option>
                    ))}
                  </select>
                  <p className="text-sm leading-7 text-slate-500">
                    {t("dashboard.settings.bookingControls.bufferMinutesHint")}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-5 rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-950">{t("dashboard.settings.workingHours.title")}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-500">{t("dashboard.settings.workingHours.description")}</p>
            </div>

            <div className="space-y-4">
              {workingHours.map((entry) => (
                <div key={entry.dayOfWeek} className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-base font-semibold text-slate-900">
                        {t(`wizard.days.${dayTranslationKeys[entry.dayOfWeek]}`)}
                      </p>
                      <p className="text-sm text-slate-500">
                        {entry.isOpen ? t("wizard.hours.openDay") : t("wizard.hours.closedDay")}
                      </p>
                    </div>

                    <label className="inline-flex items-center gap-3 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={entry.isOpen}
                        onChange={(event) => handleWorkingHourChange(entry.dayOfWeek, "isOpen", event.target.checked)}
                      />
                      {t("wizard.hours.openToggle")}
                    </label>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-slate-700">{t("wizard.fields.openTime")}</label>
                      <input
                        type="time"
                        value={entry.openTime}
                        disabled={!entry.isOpen}
                        onChange={(event) => handleWorkingHourChange(entry.dayOfWeek, "openTime", event.target.value)}
                        className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-slate-700">{t("wizard.fields.closeTime")}</label>
                      <input
                        type="time"
                        value={entry.closeTime}
                        disabled={!entry.isOpen}
                        onChange={(event) => handleWorkingHourChange(entry.dayOfWeek, "closeTime", event.target.value)}
                        className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {errorMessage ? <p className="rounded-[1.25rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}
          {successMessage ? (
            <p className="rounded-[1.25rem] bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isSaving ? t("dashboard.settings.actions.saving") : t("dashboard.settings.actions.save")}
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
            <p className="text-sm font-medium text-slate-500">{t("dashboard.settings.snapshot.title")}</p>
            <div className="mt-4 space-y-4">
              <div className="rounded-[1.25rem] bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {t("dashboard.settings.snapshot.tier")}
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {loadedBusiness ? t(`dashboard.settings.billing.tiers.${loadedBusiness.tier.toLowerCase()}`) : t("dashboard.settings.notAvailable")}
                </p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {t("dashboard.settings.snapshot.billingDate")}
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {formatBusinessDate(nextBillingDate, i18n.language, t("dashboard.settings.billing.notScheduled"))}
                </p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {t("dashboard.settings.snapshot.whatsappUsage")}
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {usage?.messagesSentThisMonth ?? 0}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatUsageMonth(usage, i18n.language, t("dashboard.settings.notAvailable"))}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-[1.75rem] border border-brand-100 bg-brand-50/80 p-6">
            <h2 className="text-lg font-semibold text-brand-950">{t("dashboard.settings.hint.title")}</h2>
            <p className="mt-3 text-sm leading-7 text-brand-900/85">{t("dashboard.settings.hint.description")}</p>
          </article>

          <article className="rounded-[1.75rem] border border-slate-200 bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
            <h2 className="text-lg font-semibold text-slate-950">{t("dashboard.settings.preview.title")}</h2>
            <div className="mt-4 space-y-3">
              <div className="rounded-[1.25rem] bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.settings.preview.address")}</p>
                <p className="mt-2 text-sm font-semibold leading-7 text-slate-950">
                  {formState.address || t("dashboard.settings.notProvided")}
                </p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.settings.preview.instagram")}</p>
                <p className="mt-2 text-sm font-semibold text-slate-950" dir="ltr">
                  {formState.instagramHandle ? `@${formState.instagramHandle}` : t("dashboard.settings.notProvided")}
                </p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.settings.preview.bookingRules")}</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">
                  {t("dashboard.settings.preview.rulesSummary", {
                    advanceDays: formState.advanceDays,
                    bufferMinutes: formState.bufferMinutes
                  })}
                </p>
              </div>
            </div>
          </article>
        </aside>
      </div>
    </section>
  );
};
