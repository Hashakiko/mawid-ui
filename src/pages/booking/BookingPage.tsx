import type {
  ApiResponse,
  AvailableSlot,
  BookingSummary,
  CreateBookingResult,
  PublicBusinessResponse,
  PublicServicesResponse,
  PublicStaffOption,
  PublicStaffResponse,
  PublicSlotsResponse,
  ServicePublic
} from "@mawid/shared";
import axios from "axios";
import { addDays, format } from "date-fns";
import { arSA, enUS } from "date-fns/locale";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { formatLbpFromUsd, formatUsd } from "@/lib/format";
import { useLanguage } from "@/hooks/useLanguage";

interface BookingFormState {
  clientNameAr: string;
  clientPhone: string;
}

type StaffSelection = "none" | "noPreference" | string;

const INITIAL_FORM: BookingFormState = {
  clientNameAr: "",
  clientPhone: ""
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

const formatBookingDateLabel = (value: Date, language: "ar" | "en"): string =>
  format(value, "EEEE d MMMM", {
    locale: language === "ar" ? arSA : enUS
  });

const formatBookingTimeLabel = (value: string, language: "ar" | "en"): string =>
  format(new Date(value), "hh:mm a", {
    locale: language === "ar" ? arSA : enUS
  });

const formatDateValue = (value: Date): string => format(value, "yyyy-MM-dd");

const buildDateOptions = (advanceDays: number): Date[] =>
  Array.from({ length: advanceDays }, (_, index) => addDays(new Date(), index));

const createCalendarFile = (booking: BookingSummary): string => {
  const formatIcs = (value: string): string => value.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const start = new Date(booking.startsAt).toISOString();
  const end = new Date(booking.endsAt).toISOString();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mawid//Booking//AR",
    "BEGIN:VEVENT",
    `UID:${booking.id}@mawid.app`,
    `DTSTAMP:${formatIcs(new Date().toISOString())}`,
    `DTSTART:${formatIcs(start)}`,
    `DTEND:${formatIcs(end)}`,
    `SUMMARY:${booking.service.nameAr} - ${booking.business.nameAr}`,
    `LOCATION:${booking.business.address ?? booking.business.nameAr}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  return URL.createObjectURL(new Blob([lines], { type: "text/calendar;charset=utf-8" }));
};

export const BookingPage = (): JSX.Element => {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const { isArabic } = useLanguage();
  const [business, setBusiness] = useState<PublicBusinessResponse["business"] | null>(null);
  const [services, setServices] = useState<ServicePublic[]>([]);
  const [staff, setStaff] = useState<PublicStaffOption[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<StaffSelection>("none");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [hasManuallySelectedDate, setHasManuallySelectedDate] = useState(false);
  const [formState, setFormState] = useState<BookingFormState>(INITIAL_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<CreateBookingResult | null>(null);

  const language = isArabic ? "ar" : "en";
  const currentStep = successResult
    ? 5
    : selectedSlot
      ? 4
      : selectedDate && selectedServiceId && selectedStaff !== "none"
        ? 3
        : selectedServiceId && selectedStaff !== "none"
          ? 3
          : selectedServiceId
            ? 2
            : 1;

  const selectedService = useMemo(
    () => services.find((service) => service.id === selectedServiceId) ?? null,
    [selectedServiceId, services]
  );

  const serviceHasExplicitStaffAssignments = useMemo(
    () =>
      selectedServiceId !== null &&
      staff.some((member) => member.services.some((service) => service.id === selectedServiceId)),
    [selectedServiceId, staff]
  );

  const eligibleStaff = useMemo(() => {
    if (!selectedServiceId) {
      return [];
    }

    if (!serviceHasExplicitStaffAssignments) {
      return staff;
    }

    return staff.filter((member) => member.services.some((service) => service.id === selectedServiceId));
  }, [selectedServiceId, serviceHasExplicitStaffAssignments, staff]);

  const selectedStaffRecord = useMemo(
    () => eligibleStaff.find((member) => member.id === selectedStaff) ?? null,
    [eligibleStaff, selectedStaff]
  );

  const dateOptions = useMemo(() => buildDateOptions(Math.min(business?.advanceDays ?? 30, 30)), [business?.advanceDays]);

  const calendarUrl = useMemo(
    () => (successResult ? createCalendarFile(successResult.booking) : null),
    [successResult]
  );

  useEffect(() => {
    return () => {
      if (calendarUrl) {
        URL.revokeObjectURL(calendarUrl);
      }
    };
  }, [calendarUrl]);

  useEffect(() => {
    let isCancelled = false;

    const loadPage = async (): Promise<void> => {
      if (!slug) {
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const businessResponse = await api.get<ApiResponse<PublicBusinessResponse>>(`/public/${slug}`);

        if (isCancelled || !businessResponse.data.success) {
          return;
        }

        const nextBusiness = businessResponse.data.data.business;
        const nextDateOptions = buildDateOptions(Math.min(nextBusiness.advanceDays, 30));

        setBusiness(nextBusiness);
        setSelectedDate(formatDateValue(nextDateOptions[0] ?? new Date()));
        setHasManuallySelectedDate(false);

        if (!nextBusiness.isOpen) {
          setServices([]);
          setStaff([]);
          setSelectedServiceId(null);
          setSelectedStaff("none");
          setSelectedSlot(null);
          setFormState(INITIAL_FORM);
          return;
        }

        const [servicesResponse, staffResponse] = await Promise.all([
          api.get<ApiResponse<PublicServicesResponse>>(`/public/${slug}/services`),
          api.get<ApiResponse<PublicStaffResponse>>(`/public/${slug}/staff`)
        ]);

        if (isCancelled || !servicesResponse.data.success || !staffResponse.data.success) {
          return;
        }

        setServices(servicesResponse.data.data.services);
        setStaff(staffResponse.data.data.staff);
      } catch (error: unknown) {
        if (!isCancelled) {
          setErrorMessage(extractApiError(error, t("publicBooking.errors.loadFailed")));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadPage();

    return () => {
      isCancelled = true;
    };
  }, [slug, t]);

  useEffect(() => {
    if (!selectedServiceId) {
      setSelectedStaff("none");
      setSelectedSlot(null);
      return;
    }

    if (selectedStaff !== "noPreference" && selectedStaff !== "none") {
      const exists = eligibleStaff.some((member) => member.id === selectedStaff);

      if (!exists) {
        setSelectedStaff("none");
      }
    }

    setSelectedSlot(null);
  }, [eligibleStaff, selectedServiceId, selectedStaff]);

  useEffect(() => {
    let isCancelled = false;

    const loadSlots = async (): Promise<void> => {
      if (!slug || !selectedServiceId || !selectedDate || selectedStaff === "none") {
        setSlots([]);
        return;
      }

      setIsLoadingSlots(true);
      setErrorMessage(null);

      try {
        const fetchSlotsForDate = async (date: string): Promise<AvailableSlot[]> => {
          const params =
            selectedStaff === "noPreference"
              ? { serviceId: selectedServiceId, date }
              : { staffId: selectedStaff, serviceId: selectedServiceId, date };
          const response = await api.get<ApiResponse<PublicSlotsResponse>>(`/public/${slug}/slots`, {
            params
          });

          if (!response.data.success) {
            return [];
          }

          return response.data.data.slots;
        };

        const nextSlots = await fetchSlotsForDate(selectedDate);

        if (isCancelled) {
          return;
        }

        if (nextSlots.length > 0 || hasManuallySelectedDate) {
          setSlots(nextSlots);
          return;
        }

        const remainingDates = dateOptions
          .map((date) => formatDateValue(date))
          .filter((dateValue) => dateValue > selectedDate);

        for (const dateValue of remainingDates) {
          const candidateSlots = await fetchSlotsForDate(dateValue);

          if (isCancelled) {
            return;
          }

          if (candidateSlots.length > 0) {
            setSelectedDate(dateValue);
            setSlots(candidateSlots);
            return;
          }
        }

        setSlots(nextSlots);
      } catch (error: unknown) {
        if (!isCancelled) {
          setSlots([]);
          setErrorMessage(extractApiError(error, t("publicBooking.errors.slotsFailed")));
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingSlots(false);
        }
      }
    };

    void loadSlots();

    return () => {
      isCancelled = true;
    };
  }, [dateOptions, hasManuallySelectedDate, selectedDate, selectedServiceId, selectedStaff, slug, t]);

  const handleBookingSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!slug || !selectedService || !selectedSlot) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await api.post<ApiResponse<CreateBookingResult>>(`/public/${slug}/bookings`, {
        clientNameAr: formState.clientNameAr.trim(),
        clientPhone: formState.clientPhone.trim(),
        serviceId: selectedService.id,
        staffId: selectedSlot.staffId,
        startsAt: selectedSlot.startsAt
      });

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      setSuccessResult(response.data.data);
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("publicBooking.errors.submitFailed")));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 py-20">
        <p className="text-sm font-medium text-brand-800">{t("publicBooking.loading")}</p>
      </main>
    );
  }

  if (!business) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 py-20">
        <p className="text-sm font-medium text-rose-700">{errorMessage ?? t("publicBooking.errors.loadFailed")}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(217,119,6,0.16),transparent_28%),radial-gradient(circle_at_top_left,rgba(15,118,110,0.18),transparent_32%),linear-gradient(180deg,#fffaf0_0%,#f8fafc_60%,#ecfeff_100%)] px-4 py-6 md:px-6 md:py-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={() => void i18n.changeLanguage(isArabic ? "en" : "ar")}
            className="rounded-full border border-white/70 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur"
          >
            {isArabic ? t("common.toggleToEnglish") : t("common.toggleToArabic")}
          </button>
        </div>

        <section className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-10 lg:self-start">
            <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.18),transparent_28%),linear-gradient(180deg,#020617_0%,#0f172a_55%,#111827_100%)] p-6 text-white shadow-[0_30px_80px_rgba(15,23,42,0.22)] md:p-8">
              <div className="border-b border-white/10 pb-6 text-center">
                <p className="text-sm font-medium text-amber-300">{t("publicBooking.eyebrow")}</p>
                <h1 className="mt-4 text-4xl font-semibold leading-tight md:text-5xl">{business.nameAr}</h1>
                <p className="mt-4 text-sm leading-8 text-slate-300 md:text-base">{t("publicBooking.hero")}</p>
              </div>

              <div className="mt-6 grid gap-3">
                <div className="rounded-[1.5rem] border border-white/10 bg-white/5 px-5 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <div className="mx-auto flex min-h-[8.5rem] max-w-[16rem] flex-col items-center justify-center text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      {t("publicBooking.info.address")}
                    </p>
                    <p className="mt-4 w-full whitespace-pre-wrap break-words text-base font-semibold leading-7 text-white [overflow-wrap:anywhere]">
                      {business.address ?? t("publicBooking.info.pending")}
                    </p>
                  </div>
                </div>
                <div className="rounded-[1.5rem] border border-white/10 bg-white/5 px-5 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <div className="mx-auto flex min-h-[8.5rem] max-w-[16rem] flex-col items-center justify-center text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      {t("publicBooking.info.whatsapp")}
                    </p>
                    <p className="mt-4 break-all text-lg font-semibold tracking-[0.08em] text-white" dir="ltr">
                      {business.phone ?? t("publicBooking.info.pending")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.5rem] border border-white/10 bg-white/5 px-5 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Google Maps
                  </p>
                  {business.googleMapsUrl ? (
                    <a
                      href={business.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      dir="ltr"
                      className="mt-4 block w-full whitespace-pre-wrap break-words text-center text-sm font-semibold leading-6 text-amber-200 underline decoration-white/20 underline-offset-4 transition hover:text-amber-100 [overflow-wrap:anywhere]"
                    >
                      {business.googleMapsUrl}
                    </a>
                  ) : (
                    <p className="mt-4 text-center text-sm font-semibold text-white/85">
                      {t("publicBooking.info.pending")}
                    </p>
                  )}
                </div>

                <div className="rounded-[1.5rem] border border-white/10 bg-white/5 px-5 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Socials
                  </p>
                  <div className="mt-4 space-y-3 text-center">
                    <p className="text-sm font-semibold text-white/90" dir="ltr">
                      <span className="text-pink-300">Instagram</span>
                      <span>: </span>
                      <span>{business.instagramHandle ? `@${business.instagramHandle}` : "-"}</span>
                    </p>
                    <p className="text-sm font-semibold text-white/90" dir="ltr">
                      <span className="text-sky-300">Facebook</span>
                      <span>: </span>
                      <span>{business.facebookName ? business.facebookName : "-"}</span>
                    </p>
                    <p className="text-sm font-semibold text-white/90" dir="ltr">
                      <span className="text-white">TikTok</span>
                      <span>: </span>
                      <span>{business.tiktokPage ? business.tiktokPage : "-"}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-[1.75rem] border border-amber-300/15 bg-amber-400/10 p-5">
                <p className="text-sm font-semibold text-amber-200">{t("publicBooking.progressTitle")}</p>
                <div className="mt-4 space-y-3">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`flex items-center gap-3 rounded-[1.25rem] px-4 py-3 transition ${
                        currentStep >= step ? "bg-white/12 text-white" : "bg-white/5 text-slate-400"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          currentStep >= step ? "bg-amber-300 text-slate-950" : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {step}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{t(`publicBooking.steps.step${step}`)}</p>
                      </div>
                      <span className="text-xs font-semibold">{step}/4</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <section className="rounded-[2rem] border border-white/80 bg-white/90 p-5 shadow-[0_30px_80px_rgba(148,163,184,0.22)] backdrop-blur md:p-8 xl:p-10">
            {successResult ? (
              <div className="space-y-6">
                <span
                  data-testid="booking-success"
                  className="inline-flex rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700"
                >
                  {t("publicBooking.success.eyebrow")}
                </span>
                <h2 className="text-3xl font-semibold text-slate-950">{t("publicBooking.success.title")}</h2>
                <p className="text-base leading-8 text-slate-600">{t("publicBooking.success.description")}</p>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">{t("publicBooking.summary.service")}</p>
                    <p className="mt-3 text-xl font-semibold text-slate-950">{successResult.booking.service.nameAr}</p>
                  </div>
                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">{t("publicBooking.summary.staff")}</p>
                    <p className="mt-3 text-xl font-semibold text-slate-950">{successResult.booking.staff.nameAr}</p>
                  </div>
                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">{t("publicBooking.summary.date")}</p>
                    <p className="mt-3 text-xl font-semibold text-slate-950">
                      {formatBookingDateLabel(new Date(successResult.booking.startsAt), language)}
                    </p>
                  </div>
                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">{t("publicBooking.summary.time")}</p>
                    <p className="mt-3 text-xl font-semibold text-slate-950">
                      {formatBookingTimeLabel(successResult.booking.startsAt, language)}
                    </p>
                  </div>
                </div>

                {!successResult.confirmationSent ? (
                  <p className="rounded-[1.25rem] bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {t("publicBooking.success.confirmationPending")}
                  </p>
                ) : null}

                {calendarUrl ? (
                  <a
                    href={calendarUrl}
                    download={`mawid-${successResult.booking.id}.ics`}
                    className="inline-flex items-center justify-center rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    {t("publicBooking.success.addToCalendar")}
                  </a>
                ) : null}
              </div>
            ) : !business.isOpen ? (
              <div className="space-y-6">
                <span className="inline-flex rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
                  {t("publicBooking.closed.eyebrow")}
                </span>
                <h2 className="text-3xl font-semibold text-slate-950">{t("publicBooking.closed.title")}</h2>
                <p className="max-w-2xl text-base leading-8 text-slate-600">{t("publicBooking.closed.description")}</p>

                <div className="rounded-[1.75rem] border border-amber-100 bg-amber-50/80 p-6">
                  <p className="text-sm font-medium text-amber-800">{t("publicBooking.closed.messageLabel")}</p>
                  <p className="mt-3 text-lg font-semibold leading-8 text-slate-950">
                    {business.closedBookingMessageAr ?? t("publicBooking.closed.defaultMessage")}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">{t("publicBooking.info.whatsapp")}</p>
                    <p className="mt-3 text-xl font-semibold text-slate-950" dir="ltr">
                      {business.phone ?? t("publicBooking.info.pending")}
                    </p>
                    {business.phone ? (
                      <a
                        href={`https://wa.me/${business.phone}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                      >
                        {t("publicBooking.closed.contactAction")}
                      </a>
                    ) : null}
                  </div>

                  <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm font-medium text-slate-500">{t("publicBooking.info.address")}</p>
                    <p className="mt-3 text-base font-semibold leading-7 text-slate-950">
                      {business.address ?? t("publicBooking.info.pending")}
                    </p>
                    {business.googleMapsUrl ? (
                      <a
                        href={business.googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        dir="ltr"
                        className="mt-4 inline-flex rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
                      >
                        {t("publicBooking.closed.mapsAction")}
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <header>
                  <p className="text-sm font-medium text-brand-700">{t("publicBooking.title")}</p>
                  <h2 className="mt-3 text-3xl font-semibold text-slate-950">{t(`publicBooking.stageTitles.step${currentStep}`)}</h2>
                  <p className="mt-3 max-w-2xl text-base leading-8 text-slate-600">{t(`publicBooking.stageDescriptions.step${currentStep}`)}</p>
                </header>

                <div className="space-y-8">
                  <section className={`${currentStep > 1 ? "opacity-70" : ""}`}>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-xl font-semibold text-slate-950">{t("publicBooking.steps.step1")}</h3>
                      {selectedService ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedServiceId(null);
                            setSelectedStaff("none");
                            setSelectedSlot(null);
                          }}
                          className="text-sm font-semibold text-brand-700"
                        >
                          {t("publicBooking.actions.edit")}
                        </button>
                      ) : null}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {services.map((service) => (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => setSelectedServiceId(service.id)}
                          data-testid={`service-option-${service.id}`}
                          className={`rounded-[1.75rem] border p-5 text-right transition ${
                            selectedServiceId === service.id
                              ? "border-brand-500 bg-brand-50 shadow-[0_20px_40px_rgba(13,148,136,0.14)]"
                              : "border-slate-200 bg-slate-50 hover:border-brand-200 hover:bg-white"
                          }`}
                        >
                          <p className="text-xl font-semibold text-slate-950">{service.nameAr}</p>
                          <p className="mt-2 text-sm leading-7 text-slate-500">{service.nameEn ?? t("publicBooking.labels.noEnglishName")}</p>
                          <div className="mt-5 flex items-end justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-slate-950">{formatUsd(service.priceUsd, i18n.language)}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                {formatLbpFromUsd(service.priceUsd, business.lbpRate, i18n.language)}
                              </p>
                            </div>
                            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                              {t("publicBooking.labels.minutes", { count: service.durationMins })}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className={`${selectedServiceId ? "" : "pointer-events-none opacity-45"}`}>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-xl font-semibold text-slate-950">{t("publicBooking.steps.step2")}</h3>
                      {selectedStaff !== "none" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStaff("none");
                            setSelectedSlot(null);
                          }}
                          className="text-sm font-semibold text-brand-700"
                        >
                          {t("publicBooking.actions.edit")}
                        </button>
                      ) : null}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStaff("noPreference")}
                        data-testid="staff-option-no-preference"
                        className={`rounded-[1.75rem] border p-5 text-right transition ${
                          selectedStaff === "noPreference"
                            ? "border-brand-500 bg-brand-50"
                            : "border-slate-200 bg-slate-50 hover:border-brand-200 hover:bg-white"
                        }`}
                      >
                        <p className="text-xl font-semibold text-slate-950">{t("publicBooking.noPreference.title")}</p>
                        <p className="mt-2 text-sm leading-7 text-slate-500">{t("publicBooking.noPreference.description")}</p>
                      </button>

                      {eligibleStaff.map((member) => (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => setSelectedStaff(member.id)}
                          data-testid={`staff-option-${member.id}`}
                          className={`rounded-[1.75rem] border p-5 text-right transition ${
                            selectedStaff === member.id
                              ? "border-brand-500 bg-brand-50"
                              : "border-slate-200 bg-slate-50 hover:border-brand-200 hover:bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-lg font-semibold text-white">
                              {member.photoUrl ? (
                                <img
                                  src={member.photoUrl}
                                  alt={member.nameAr}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full rounded-full object-cover"
                                />
                              ) : (
                                member.nameAr.slice(0, 1)
                              )}
                            </div>
                            <div>
                              <p className="text-lg font-semibold text-slate-950">{member.nameAr}</p>
                              <p className="text-sm text-slate-500">{member.nameEn ?? t("publicBooking.labels.noEnglishName")}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className={`${selectedStaff !== "none" ? "" : "pointer-events-none opacity-45"}`}>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-xl font-semibold text-slate-950">{t("publicBooking.steps.step3")}</h3>
                      {selectedSlot ? (
                        <button
                          type="button"
                          onClick={() => setSelectedSlot(null)}
                          className="text-sm font-semibold text-brand-700"
                        >
                          {t("publicBooking.actions.edit")}
                        </button>
                      ) : null}
                    </div>

                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {dateOptions.map((date) => {
                        const dateValue = format(date, "yyyy-MM-dd");
                        return (
                          <button
                            key={dateValue}
                              type="button"
                              onClick={() => {
                                setHasManuallySelectedDate(true);
                                setSelectedDate(dateValue);
                                setSelectedSlot(null);
                              }}
                            className={`min-w-[135px] rounded-[1.5rem] border px-4 py-4 text-right transition ${
                              selectedDate === dateValue
                                ? "border-slate-950 bg-slate-950 text-white"
                                : "border-slate-200 bg-slate-50 text-slate-900 hover:border-brand-200 hover:bg-white"
                            }`}
                          >
                            <p className="text-sm font-semibold">{format(date, "d", { locale: language === "ar" ? arSA : enUS })}</p>
                            <p className="mt-1 text-xs">{formatBookingDateLabel(date, language)}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
                      {isLoadingSlots ? <p className="text-sm font-medium text-brand-700">{t("publicBooking.loadingSlots")}</p> : null}
                      {!isLoadingSlots && slots.length === 0 ? (
                        <p className="text-sm leading-7 text-slate-500">{t("publicBooking.emptySlots")}</p>
                      ) : null}

                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {slots.map((slot) => (
                          <button
                            key={`${slot.staffId}-${slot.startsAt}`}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            data-testid={`slot-option-${slot.staffId}-${slot.startsAt.replace(/[:.]/g, "-")}`}
                            className={`rounded-[1.25rem] border px-4 py-4 text-right transition ${
                              selectedSlot?.startsAt === slot.startsAt && selectedSlot?.staffId === slot.staffId
                                ? "border-brand-500 bg-brand-50 text-brand-900"
                                : "border-white bg-white text-slate-900 hover:border-brand-200"
                            }`}
                          >
                            <p className="text-base font-semibold">{formatBookingTimeLabel(slot.startsAt, language)}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {(staff.find((member) => member.id === slot.staffId) ?? selectedStaffRecord)?.nameAr ??
                                t("publicBooking.noPreference.title")}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <section className={`${selectedSlot ? "" : "pointer-events-none opacity-45"}`}>
                    <div className="mb-4">
                      <h3 className="text-xl font-semibold text-slate-950">{t("publicBooking.steps.step4")}</h3>
                    </div>

                    <form onSubmit={(event) => void handleBookingSubmit(event)} className="space-y-4 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
                      <div className="grid gap-4 md:grid-cols-2">
                        <label className="block">
                          <span className="mb-2 block text-sm font-semibold text-slate-800">{t("publicBooking.form.name")}</span>
                          <input
                            value={formState.clientNameAr}
                            onChange={(event) => setFormState((current) => ({ ...current, clientNameAr: event.target.value }))}
                            className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-sm font-semibold text-slate-800">{t("publicBooking.form.phone")}</span>
                          <input
                            dir="ltr"
                            inputMode="tel"
                            value={formState.clientPhone}
                            onChange={(event) => setFormState((current) => ({ ...current, clientPhone: event.target.value }))}
                            className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                          />
                        </label>
                      </div>

                      {selectedService && selectedSlot ? (
                        <div className="grid gap-3 md:grid-cols-3">
                          <div className="rounded-[1.25rem] border border-white bg-white px-4 py-4">
                            <p className="text-xs font-medium text-slate-500">{t("publicBooking.summary.service")}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-950">{selectedService.nameAr}</p>
                          </div>
                          <div className="rounded-[1.25rem] border border-white bg-white px-4 py-4">
                            <p className="text-xs font-medium text-slate-500">{t("publicBooking.summary.staff")}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-950">
                              {(staff.find((member) => member.id === selectedSlot.staffId) ?? selectedStaffRecord)?.nameAr}
                            </p>
                          </div>
                          <div className="rounded-[1.25rem] border border-white bg-white px-4 py-4">
                            <p className="text-xs font-medium text-slate-500">{t("publicBooking.summary.time")}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-950">
                              {formatBookingTimeLabel(selectedSlot.startsAt, language)}
                            </p>
                          </div>
                        </div>
                      ) : null}

                      {errorMessage ? <p className="rounded-[1.25rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center justify-center rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                      >
                        {isSubmitting ? t("publicBooking.actions.submitting") : t("publicBooking.actions.confirm")}
                      </button>
                    </form>
                  </section>
                </div>
              </div>
            )}
          </section>
        </section>
      </div>
    </main>
  );
};
