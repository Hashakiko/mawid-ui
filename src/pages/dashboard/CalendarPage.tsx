import type {
  ApiResponse,
  BlockedSlotResponse,
  BookingStatusUpdateResult,
  DeleteBlockedSlotResult,
  OwnerCalendarBlockedSlot,
  OwnerCalendarBooking,
  OwnerCalendarDay,
  OwnerCalendarResponse,
  RescheduleBookingResult,
  ServiceListItem,
  ServicesResponse,
  StaffListItem,
  StaffListResponse,
  WalkInBookingResult
} from "@mawid/shared";
import axios from "axios";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { formatLbpFromUsd, formatUsd } from "@/lib/format";
import { useAuthStore } from "@/store/auth";

type CalendarView = "day" | "week";

interface WalkInFormState {
  clientNameAr: string;
  clientPhone: string;
  serviceId: string;
  staffId: string;
  date: string;
  time: string;
  notes: string;
}

interface BlockFormState {
  staffId: string;
  date: string;
  startTime: string;
  endTime: string;
  note: string;
}

interface RescheduleFormState {
  date: string;
  time: string;
}

const dayKeys = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const slotMinutes = 15;
const dayHourHeight = 84;
const weekHourHeight = 70;
const dayMinutes = 24 * 60;
const slotCount = dayMinutes / slotMinutes;
const palette = [
  { solid: "#0f766e", soft: "rgba(15,118,110,0.16)", border: "#0f766e" },
  { solid: "#ea580c", soft: "rgba(234,88,12,0.16)", border: "#ea580c" },
  { solid: "#2563eb", soft: "rgba(37,99,235,0.16)", border: "#2563eb" },
  { solid: "#be185d", soft: "rgba(190,24,93,0.16)", border: "#be185d" },
  { solid: "#7c3aed", soft: "rgba(124,58,237,0.16)", border: "#7c3aed" },
  { solid: "#65a30d", soft: "rgba(101,163,13,0.16)", border: "#65a30d" }
] as const;

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
    return error.response.data.error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

const pad = (value: number): string => String(value).padStart(2, "0");
const formatDateKey = (value: Date): string => `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;

const parseDateKey = (value: string): Date => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, 0, 0, 0, 0);
};

const addDays = (value: Date, amount: number): Date => {
  const next = new Date(value.getTime());
  next.setDate(next.getDate() + amount);
  return next;
};

const startOfWeekSunday = (value: Date): Date => addDays(value, -value.getDay());

const roundToQuarterHour = (value: Date): Date => {
  const next = new Date(value.getTime());
  next.setSeconds(0, 0);
  const remainder = next.getMinutes() % slotMinutes;
  if (remainder > 0) {
    next.setMinutes(next.getMinutes() + (slotMinutes - remainder));
  }
  return next;
};

const combineDateAndTime = (date: string, time: string): string => new Date(`${date}T${time}:00`).toISOString();

const getMinutesFromIso = (value: string): number => {
  const date = new Date(value);
  return date.getHours() * 60 + date.getMinutes();
};

const getDurationMinutes = (startsAt: string, endsAt: string): number =>
  Math.max(15, (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000);

const hashString = (value: string): number => {
  let hash = 0;
  for (const character of value) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash;
};

const getColor = (staffId: string) => palette[hashString(staffId) % palette.length] ?? palette[0];

const formatVisibleDate = (value: Date, language: string): string =>
  new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(value);

const formatVisibleTime = (value: string, language: string): string =>
  new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(new Date(value));

const formatHourLabel = (hour: number, language: string): string => {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return new Intl.DateTimeFormat(language === "ar" ? "ar-SA" : "en-US", {
    hour: "numeric",
    hour12: true
  }).format(date);
};

const buildWalkInForm = (dateKey: string): WalkInFormState => {
  const slot = roundToQuarterHour(new Date(`${dateKey}T09:00:00`));
  return {
    clientNameAr: "",
    clientPhone: "",
    serviceId: "",
    staffId: "",
    date: dateKey,
    time: `${pad(slot.getHours())}:${pad(slot.getMinutes())}`,
    notes: ""
  };
};

const buildBlockForm = (date: Date): BlockFormState => {
  const start = roundToQuarterHour(date);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return {
    staffId: "all",
    date: formatDateKey(start),
    startTime: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
    endTime: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
    note: ""
  };
};

const buildRescheduleForm = (booking: OwnerCalendarBooking | null): RescheduleFormState => {
  const base = booking ? new Date(booking.startsAt) : new Date();
  return {
    date: formatDateKey(base),
    time: `${pad(base.getHours())}:${pad(base.getMinutes())}`
  };
};

export const CalendarPage = (): JSX.Element => {
  const { t, i18n } = useTranslation();
  const business = useAuthStore((state) => state.business);
  const longPressRef = useRef<number | null>(null);
  const [view, setView] = useState<CalendarView>("day");
  const [focusDate, setFocusDate] = useState<string>(formatDateKey(new Date()));
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [days, setDays] = useState<OwnerCalendarDay[]>([]);
  const [staff, setStaff] = useState<StaffListItem[]>([]);
  const [services, setServices] = useState<ServiceListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<OwnerCalendarBooking | null>(null);
  const [selectedBlockedSlot, setSelectedBlockedSlot] = useState<OwnerCalendarBlockedSlot | null>(null);
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [isBlockOpen, setIsBlockOpen] = useState(false);
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [draggedBookingId, setDraggedBookingId] = useState<string | null>(null);
  const [walkInForm, setWalkInForm] = useState<WalkInFormState>(() => buildWalkInForm(formatDateKey(new Date())));
  const [blockForm, setBlockForm] = useState<BlockFormState>(() => buildBlockForm(new Date()));
  const [rescheduleForm, setRescheduleForm] = useState<RescheduleFormState>(() => buildRescheduleForm(null));

  const businessLbpRate = business?.lbpRate ?? 89500;
  const activeStaff = useMemo(() => staff.filter((member) => member.isActive), [staff]);
  const eligibleStaff = useMemo(
    () => (walkInForm.serviceId ? activeStaff.filter((member) => member.serviceIds.includes(walkInForm.serviceId)) : activeStaff),
    [activeStaff, walkInForm.serviceId]
  );
  const range = useMemo(() => {
    const base = parseDateKey(focusDate);
    const from = view === "day" ? base : startOfWeekSunday(base);
    const to = view === "day" ? base : addDays(from, 6);
    return { from, to, fromKey: formatDateKey(from), toKey: formatDateKey(to) };
  }, [focusDate, view]);
  const visibleBookings = useMemo(() => days.flatMap((day) => day.bookings), [days]);
  const visibleBlockedSlots = useMemo(() => days.flatMap((day) => day.blockedSlots), [days]);
  const selectedDay = useMemo(() => days.find((day) => day.date === focusDate) ?? null, [days, focusDate]);

  const loadCalendar = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams({ from: range.fromKey, to: range.toKey });
      if (staffFilter !== "all") {
        query.set("staffId", staffFilter);
      }

      const [calendarResponse, staffResponse, servicesResponse] = await Promise.all([
        api.get<ApiResponse<OwnerCalendarResponse>>(`/bookings/calendar?${query.toString()}`),
        api.get<ApiResponse<StaffListResponse>>("/staff"),
        api.get<ApiResponse<ServicesResponse>>("/services")
      ]);

      if (calendarResponse.data.success) {
        setDays(calendarResponse.data.data.days);
      }
      if (staffResponse.data.success) {
        setStaff(staffResponse.data.data.staff);
      }
      if (servicesResponse.data.success) {
        setServices(servicesResponse.data.data.services);
      }
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.calendar.errors.loadFailed")));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCalendar();
  }, [range.fromKey, range.toKey, staffFilter]);

  useEffect(() => {
    if (!walkInForm.serviceId) {
      return;
    }
    if (eligibleStaff.some((member) => member.id === walkInForm.staffId)) {
      return;
    }
    setWalkInForm((current) => ({ ...current, staffId: eligibleStaff[0]?.id ?? "" }));
  }, [eligibleStaff, walkInForm.serviceId, walkInForm.staffId]);

  useEffect(() => {
    setRescheduleForm(buildRescheduleForm(selectedBooking));
  }, [selectedBooking?.id]);

  const clearLongPress = (): void => {
    if (longPressRef.current !== null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
  };

  const openBlockForm = (date: Date): void => {
    setSelectedBooking(null);
    setSelectedBlockedSlot(null);
    setBlockForm(buildBlockForm(date));
    setIsBlockOpen(true);
  };

  const startLongPress = (date: Date): void => {
    clearLongPress();
    longPressRef.current = window.setTimeout(() => {
      openBlockForm(date);
      longPressRef.current = null;
    }, 450);
  };

  const runMutation = async (task: () => Promise<void>): Promise<void> => {
    setIsMutating(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await task();
      await loadCalendar();
    } finally {
      setIsMutating(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, status: "COMPLETED" | "NO_SHOW" | "CANCELLED"): Promise<void> => {
    await runMutation(async () => {
      const response = await api.patch<ApiResponse<BookingStatusUpdateResult>>(`/bookings/${bookingId}/status`, { status });
      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }
      setSelectedBooking(response.data.data.booking);
      setSuccessMessage(t(`dashboard.calendar.feedback.status.${status.toLowerCase()}`));
    }).catch((error: unknown) => {
      setErrorMessage(extractApiError(error, t("dashboard.calendar.errors.statusFailed")));
    });
  };

  const rescheduleBooking = async (bookingId: string, startsAt: string): Promise<void> => {
    await runMutation(async () => {
      const response = await api.patch<ApiResponse<RescheduleBookingResult>>(`/bookings/${bookingId}/reschedule`, { startsAt });
      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }
      setSelectedBooking(response.data.data.booking);
      setIsRescheduleOpen(false);
      setSuccessMessage(
        response.data.data.notificationSent
          ? t("dashboard.calendar.feedback.rescheduled")
          : t("dashboard.calendar.feedback.rescheduledWithoutWhatsapp")
      );
    }).catch((error: unknown) => {
      setErrorMessage(extractApiError(error, t("dashboard.calendar.errors.rescheduleFailed")));
    });
  };

  const submitWalkIn = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await runMutation(async () => {
      const response = await api.post<ApiResponse<WalkInBookingResult>>("/bookings/walk-ins", {
        clientNameAr: walkInForm.clientNameAr.trim(),
        clientPhone: walkInForm.clientPhone.trim(),
        serviceId: walkInForm.serviceId,
        staffId: walkInForm.staffId,
        startsAt: combineDateAndTime(walkInForm.date, walkInForm.time),
        notes: walkInForm.notes.trim() || undefined
      });
      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }
      setSelectedBooking(response.data.data.booking);
      setIsWalkInOpen(false);
      setFocusDate(formatDateKey(new Date(response.data.data.booking.startsAt)));
      setSuccessMessage(
        response.data.data.confirmationSent
          ? t("dashboard.calendar.feedback.walkInCreated")
          : t("dashboard.calendar.feedback.walkInCreatedWithoutWhatsapp")
      );
    }).catch((error: unknown) => {
      setErrorMessage(extractApiError(error, t("dashboard.calendar.errors.walkInFailed")));
    });
  };

  const submitBlock = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await runMutation(async () => {
      const response = await api.post<ApiResponse<BlockedSlotResponse>>("/blocked-slots", {
        staffId: blockForm.staffId === "all" ? null : blockForm.staffId,
        startsAt: combineDateAndTime(blockForm.date, blockForm.startTime),
        endsAt: combineDateAndTime(blockForm.date, blockForm.endTime),
        note: blockForm.note.trim() || undefined
      });
      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }
      setSelectedBlockedSlot(response.data.data.blockedSlot);
      setIsBlockOpen(false);
      setSuccessMessage(t("dashboard.calendar.feedback.blockCreated"));
    }).catch((error: unknown) => {
      setErrorMessage(extractApiError(error, t("dashboard.calendar.errors.blockFailed")));
    });
  };

  const deleteBlockedSlot = async (blockedSlotId: string): Promise<void> => {
    await runMutation(async () => {
      const response = await api.delete<ApiResponse<DeleteBlockedSlotResult>>(`/blocked-slots/${blockedSlotId}`);
      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }
      setSelectedBlockedSlot(null);
      setSuccessMessage(t("dashboard.calendar.feedback.blockDeleted"));
    }).catch((error: unknown) => {
      setErrorMessage(extractApiError(error, t("dashboard.calendar.errors.blockDeleteFailed")));
    });
  };

  const moveRange = (direction: -1 | 1): void => {
    const base = parseDateKey(focusDate);
    setFocusDate(formatDateKey(addDays(base, view === "day" ? direction : direction * 7)));
  };

  const renderEventBlock = (booking: OwnerCalendarBooking, hourHeight: number): JSX.Element => {
    const color = getColor(booking.staffId);
    const top = (getMinutesFromIso(booking.startsAt) / 60) * hourHeight;
    const height = Math.max(44, (getDurationMinutes(booking.startsAt, booking.endsAt) / 60) * hourHeight);
    return (
      <button
        key={booking.id}
        type="button"
        draggable={view === "week" && booking.status === "CONFIRMED"}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", booking.id);
          setDraggedBookingId(booking.id);
        }}
        onDragEnd={() => setDraggedBookingId(null)}
        onClick={() => {
          setSelectedBooking(booking);
          setSelectedBlockedSlot(null);
        }}
        className="absolute left-2 right-2 rounded-[1rem] border px-3 py-2 text-right shadow-[0_16px_35px_rgba(15,23,42,0.08)]"
        style={{ top, height, backgroundColor: color.soft, borderColor: color.border, opacity: booking.status === "CONFIRMED" ? 1 : 0.74 }}
      >
        <p className="truncate text-sm font-semibold text-slate-900">{booking.client.nameAr}</p>
        <p className="mt-1 truncate text-xs text-slate-700">{booking.service.nameAr}</p>
        <p className="mt-1 truncate text-[11px] text-slate-600">{formatVisibleTime(booking.startsAt, i18n.language)}</p>
      </button>
    );
  };

  const renderBlockedSlot = (blockedSlot: OwnerCalendarBlockedSlot, hourHeight: number): JSX.Element => {
    const top = (getMinutesFromIso(blockedSlot.startsAt) / 60) * hourHeight;
    const height = Math.max(26, (getDurationMinutes(blockedSlot.startsAt, blockedSlot.endsAt) / 60) * hourHeight);
    return (
      <button
        key={blockedSlot.id}
        type="button"
        onClick={() => {
          setSelectedBlockedSlot(blockedSlot);
          setSelectedBooking(null);
        }}
        className="absolute left-2 right-2 rounded-[1rem] border border-dashed border-slate-400 bg-slate-200/70 px-3 py-2 text-right"
        style={{ top, height }}
      >
        <p className="truncate text-xs font-semibold text-slate-800">{blockedSlot.note ?? t("dashboard.calendar.labels.blockedTime")}</p>
      </button>
    );
  };

  const closePanels = (): void => {
    setSelectedBooking(null);
    setSelectedBlockedSlot(null);
    setIsWalkInOpen(false);
    setIsBlockOpen(false);
    setIsRescheduleOpen(false);
  };

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm font-medium text-brand-700">{t("dashboard.calendar.eyebrow")}</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">{t("dashboard.calendar.title")}</h1>
            <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">{t("dashboard.calendar.description")}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setWalkInForm(buildWalkInForm(focusDate));
              setIsWalkInOpen(true);
            }}
            className="inline-flex items-center justify-center rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {t("dashboard.calendar.actions.walkIn")}
          </button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">{t("dashboard.calendar.stats.bookings")}</p>
            <p className="mt-3 text-3xl font-semibold text-slate-950">{visibleBookings.length}</p>
          </article>
          <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">{t("dashboard.calendar.stats.confirmed")}</p>
            <p className="mt-3 text-3xl font-semibold text-slate-950">
              {visibleBookings.filter((booking) => booking.status === "CONFIRMED").length}
            </p>
          </article>
          <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">{t("dashboard.calendar.stats.blocks")}</p>
            <p className="mt-3 text-3xl font-semibold text-slate-950">{visibleBlockedSlots.length}</p>
          </article>
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => moveRange(-1)} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              {t("dashboard.calendar.actions.previous")}
            </button>
            <div className="rounded-full bg-slate-950 px-5 py-2 text-sm font-semibold text-white">
              {view === "day"
                ? formatVisibleDate(parseDateKey(focusDate), i18n.language)
                : `${formatVisibleDate(range.from, i18n.language)} - ${formatVisibleDate(range.to, i18n.language)}`}
            </div>
            <button type="button" onClick={() => moveRange(1)} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              {t("dashboard.calendar.actions.next")}
            </button>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="inline-flex rounded-full border border-slate-300 bg-slate-50 p-1">
              {(["day", "week"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setView(item)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${view === item ? "bg-white text-slate-950" : "text-slate-500"}`}
                >
                  {t(`dashboard.calendar.views.${item}`)}
                </button>
              ))}
            </div>

            <select
              value={staffFilter}
              onChange={(event) => setStaffFilter(event.target.value)}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 outline-none"
            >
              <option value="all">{t("dashboard.calendar.filters.allStaff")}</option>
              {activeStaff.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.nameAr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {activeStaff.map((member) => {
            const color = getColor(member.id);
            return (
              <div key={member.id} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color.solid }} />
                <span className="text-sm font-medium text-slate-700">{member.nameAr}</span>
              </div>
            );
          })}
        </div>

        {errorMessage ? <p className="mt-5 rounded-[1.25rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}
        {successMessage ? <p className="mt-5 rounded-[1.25rem] bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p> : null}

        <div className="mt-6 overflow-hidden rounded-[1.5rem] border border-slate-200">
          {isLoading ? (
            <div className="bg-slate-50 px-6 py-10">
              <p className="text-sm font-medium text-brand-700">{t("dashboard.calendar.loading")}</p>
            </div>
          ) : view === "day" ? (
            <div className="grid grid-cols-[72px_minmax(0,1fr)] bg-white">
              <div className="relative border-e border-slate-200 bg-slate-50" style={{ height: dayHourHeight * 24 }}>
                {hours.map((hour) => (
                  <div key={hour} className="absolute inset-x-0 border-t border-slate-200 px-3 text-xs font-medium text-slate-500" style={{ top: hour * dayHourHeight }}>
                    <span className="-translate-y-1/2 rounded-full bg-slate-50 px-2 py-1">{formatHourLabel(hour, i18n.language)}</span>
                  </div>
                ))}
              </div>

              <div className="relative bg-white" style={{ height: dayHourHeight * 24 }}>
                {Array.from({ length: slotCount }, (_, slotIndex) => {
                  const slotDate = parseDateKey(focusDate);
                  slotDate.setHours(0, slotIndex * slotMinutes, 0, 0);
                  return (
                    <button
                      key={slotIndex}
                      type="button"
                      onContextMenu={(event) => {
                        event.preventDefault();
                        openBlockForm(slotDate);
                      }}
                      onPointerDown={() => startLongPress(slotDate)}
                      onPointerUp={clearLongPress}
                      onPointerLeave={clearLongPress}
                      onPointerCancel={clearLongPress}
                      className="absolute inset-x-0 border-t border-slate-100 hover:bg-brand-50/20"
                      style={{ top: slotIndex * (dayHourHeight / 4), height: dayHourHeight / 4 }}
                    />
                  );
                })}
                {selectedDay?.blockedSlots.map((blockedSlot) => renderBlockedSlot(blockedSlot, dayHourHeight))}
                {selectedDay?.bookings.map((booking) => renderEventBlock(booking, dayHourHeight))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white">
              <div className="grid min-w-[980px] grid-cols-[72px_repeat(7,minmax(150px,1fr))]">
                <div className="border-e border-slate-200 bg-slate-50" />
                {days.map((day) => (
                  <div key={day.date} className="border-b border-e border-slate-200 bg-slate-50 px-3 py-4 text-center">
                    <p className="text-sm font-semibold text-slate-900">{t(`wizard.days.${dayKeys[parseDateKey(day.date).getDay()]}`)}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatVisibleDate(parseDateKey(day.date), i18n.language)}</p>
                  </div>
                ))}

                <div className="relative border-e border-slate-200 bg-slate-50" style={{ height: weekHourHeight * 24 }}>
                  {hours.map((hour) => (
                    <div key={hour} className="absolute inset-x-0 border-t border-slate-200 px-3 text-xs font-medium text-slate-500" style={{ top: hour * weekHourHeight }}>
                      <span className="-translate-y-1/2 rounded-full bg-slate-50 px-2 py-1">{formatHourLabel(hour, i18n.language)}</span>
                    </div>
                  ))}
                </div>

                {days.map((day) => (
                  <div key={day.date} className="relative border-e border-slate-200 bg-white" style={{ height: weekHourHeight * 24 }}>
                    {Array.from({ length: slotCount }, (_, slotIndex) => {
                      const slotDate = parseDateKey(day.date);
                      slotDate.setHours(0, slotIndex * slotMinutes, 0, 0);
                      return (
                        <button
                          key={`${day.date}-${slotIndex}`}
                          type="button"
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => {
                            event.preventDefault();
                            const bookingId = event.dataTransfer.getData("text/plain") || draggedBookingId;
                            if (!bookingId) {
                              return;
                            }
                            void rescheduleBooking(bookingId, slotDate.toISOString());
                            setDraggedBookingId(null);
                          }}
                          onContextMenu={(event) => {
                            event.preventDefault();
                            openBlockForm(slotDate);
                          }}
                          onPointerDown={() => startLongPress(slotDate)}
                          onPointerUp={clearLongPress}
                          onPointerLeave={clearLongPress}
                          onPointerCancel={clearLongPress}
                          className="absolute inset-x-0 border-t border-slate-100 hover:bg-brand-50/20"
                          style={{ top: slotIndex * (weekHourHeight / 4), height: weekHourHeight / 4 }}
                        />
                      );
                    })}
                    {day.blockedSlots.map((blockedSlot) => renderBlockedSlot(blockedSlot, weekHourHeight))}
                    {day.bookings.map((booking) => renderEventBlock(booking, weekHourHeight))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="mt-4 text-xs font-medium text-slate-500">{t("dashboard.calendar.longPressHint")}</p>
      </div>

      <button
        type="button"
        onClick={() => {
          setWalkInForm(buildWalkInForm(focusDate));
          setIsWalkInOpen(true);
        }}
        className="fixed bottom-6 z-40 inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand-700 text-3xl font-semibold text-white shadow-[0_18px_35px_rgba(13,148,136,0.35)] ltr:right-6 rtl:left-6"
        aria-label={t("dashboard.calendar.actions.walkIn")}
      >
        +
      </button>

      {(selectedBooking || selectedBlockedSlot || isWalkInOpen || isBlockOpen) ? (
        <div className="fixed inset-0 z-50 bg-slate-950/35" onClick={closePanels} />
      ) : null}
      {selectedBooking ? (
        <div className="fixed bottom-0 z-50 w-full rounded-t-[2rem] bg-white px-5 py-6 shadow-[0_-20px_60px_rgba(15,23,42,0.14)] md:bottom-6 md:max-w-xl md:rounded-[2rem] md:ltr:right-6 md:rtl:left-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">{t("dashboard.calendar.sheet.bookingEyebrow")}</p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-950">{selectedBooking.client.nameAr}</h3>
              <p className="mt-2 text-sm text-slate-600">{selectedBooking.service.nameAr}</p>
            </div>
            <button type="button" onClick={() => setSelectedBooking(null)} className="rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">
              {t("dashboard.calendar.actions.close")}
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium text-slate-500">{t("dashboard.calendar.sheet.time")}</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{formatVisibleDate(new Date(selectedBooking.startsAt), i18n.language)} · {formatVisibleTime(selectedBooking.startsAt, i18n.language)}</p>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium text-slate-500">{t("dashboard.calendar.sheet.staff")}</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{selectedBooking.staff.nameAr}</p>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium text-slate-500">{t("dashboard.calendar.sheet.phone")}</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{selectedBooking.client.phone}</p>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium text-slate-500">{t("dashboard.calendar.sheet.price")}</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{formatUsd(selectedBooking.service.priceUsd, i18n.language)}</p>
              <p className="mt-1 text-xs text-slate-500">{formatLbpFromUsd(selectedBooking.service.priceUsd, businessLbpRate, i18n.language)}</p>
            </div>
          </div>

          {selectedBooking.status === "CONFIRMED" ? (
            <>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" disabled={isMutating} onClick={() => { void updateBookingStatus(selectedBooking.id, "COMPLETED"); }} className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400">
                  {t("dashboard.calendar.actions.complete")}
                </button>
                <button type="button" disabled={isMutating} onClick={() => { void updateBookingStatus(selectedBooking.id, "NO_SHOW"); }} className="rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400">
                  {t("dashboard.calendar.actions.noShow")}
                </button>
                <button type="button" disabled={isMutating} onClick={() => { void updateBookingStatus(selectedBooking.id, "CANCELLED"); }} className="rounded-full bg-rose-600 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400">
                  {t("dashboard.calendar.actions.cancelBooking")}
                </button>
                <button type="button" onClick={() => setIsRescheduleOpen((current) => !current)} className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700">
                  {t("dashboard.calendar.actions.reschedule")}
                </button>
              </div>

              {isRescheduleOpen ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void rescheduleBooking(selectedBooking.id, combineDateAndTime(rescheduleForm.date, rescheduleForm.time));
                  }}
                  className="mt-5 grid gap-4 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 md:grid-cols-2"
                >
                  <input type="date" value={rescheduleForm.date} onChange={(event) => setRescheduleForm((current) => ({ ...current, date: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-white px-4 py-3 outline-none" />
                  <input type="time" step={900} value={rescheduleForm.time} onChange={(event) => setRescheduleForm((current) => ({ ...current, time: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-white px-4 py-3 outline-none" />
                  <button type="submit" disabled={isMutating} className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400 md:col-span-2">
                    {t("dashboard.calendar.actions.saveReschedule")}
                  </button>
                </form>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      {selectedBlockedSlot ? (
        <div className="fixed bottom-0 z-50 w-full rounded-t-[2rem] bg-white px-5 py-6 shadow-[0_-20px_60px_rgba(15,23,42,0.14)] md:bottom-6 md:max-w-lg md:rounded-[2rem] md:ltr:right-6 md:rtl:left-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">{t("dashboard.calendar.sheet.blockEyebrow")}</p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-950">{selectedBlockedSlot.note ?? t("dashboard.calendar.labels.blockedTime")}</h3>
            </div>
            <button type="button" onClick={() => setSelectedBlockedSlot(null)} className="rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">
              {t("dashboard.calendar.actions.close")}
            </button>
          </div>
          <p className="mt-5 text-sm text-slate-700">{formatVisibleDate(new Date(selectedBlockedSlot.startsAt), i18n.language)} · {formatVisibleTime(selectedBlockedSlot.startsAt, i18n.language)}</p>
          <button type="button" disabled={isMutating} onClick={() => { void deleteBlockedSlot(selectedBlockedSlot.id); }} className="mt-5 w-full rounded-full bg-rose-600 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400">
            {t("dashboard.calendar.actions.deleteBlock")}
          </button>
        </div>
      ) : null}

      {isWalkInOpen ? (
        <div className="fixed bottom-0 z-50 w-full rounded-t-[2rem] bg-white px-5 py-6 shadow-[0_-20px_60px_rgba(15,23,42,0.14)] md:bottom-6 md:max-w-2xl md:rounded-[2rem] md:ltr:right-6 md:rtl:left-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">{t("dashboard.calendar.form.walkInEyebrow")}</p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-950">{t("dashboard.calendar.form.walkInTitle")}</h3>
            </div>
            <button type="button" onClick={() => setIsWalkInOpen(false)} className="rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">
              {t("dashboard.calendar.actions.close")}
            </button>
          </div>
          <form onSubmit={(event) => void submitWalkIn(event)} className="mt-5 grid gap-4 md:grid-cols-2">
            <input value={walkInForm.clientNameAr} onChange={(event) => setWalkInForm((current) => ({ ...current, clientNameAr: event.target.value }))} placeholder={t("dashboard.calendar.form.clientName")} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <input dir="ltr" value={walkInForm.clientPhone} onChange={(event) => setWalkInForm((current) => ({ ...current, clientPhone: event.target.value }))} placeholder={t("dashboard.calendar.form.clientPhone")} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <select value={walkInForm.serviceId} onChange={(event) => setWalkInForm((current) => ({ ...current, serviceId: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none">
              <option value="">{t("dashboard.calendar.form.selectService")}</option>
              {services.filter((service) => service.isActive).map((service) => (
                <option key={service.id} value={service.id}>{service.nameAr}</option>
              ))}
            </select>
            <select value={walkInForm.staffId} onChange={(event) => setWalkInForm((current) => ({ ...current, staffId: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none">
              <option value="">{t("dashboard.calendar.form.selectStaff")}</option>
              {eligibleStaff.map((member) => (
                <option key={member.id} value={member.id}>{member.nameAr}</option>
              ))}
            </select>
            <input type="date" value={walkInForm.date} onChange={(event) => setWalkInForm((current) => ({ ...current, date: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <input type="time" step={900} value={walkInForm.time} onChange={(event) => setWalkInForm((current) => ({ ...current, time: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <textarea rows={3} value={walkInForm.notes} onChange={(event) => setWalkInForm((current) => ({ ...current, notes: event.target.value }))} placeholder={t("dashboard.calendar.form.notes")} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none md:col-span-2" />
            <button type="submit" disabled={isMutating} className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400 md:col-span-2">
              {t("dashboard.calendar.actions.saveWalkIn")}
            </button>
          </form>
        </div>
      ) : null}

      {isBlockOpen ? (
        <div className="fixed bottom-0 z-50 w-full rounded-t-[2rem] bg-white px-5 py-6 shadow-[0_-20px_60px_rgba(15,23,42,0.14)] md:bottom-6 md:max-w-2xl md:rounded-[2rem] md:ltr:right-6 md:rtl:left-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">{t("dashboard.calendar.form.blockEyebrow")}</p>
              <h3 className="mt-2 text-2xl font-semibold text-slate-950">{t("dashboard.calendar.form.blockTitle")}</h3>
            </div>
            <button type="button" onClick={() => setIsBlockOpen(false)} className="rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">
              {t("dashboard.calendar.actions.close")}
            </button>
          </div>
          <form onSubmit={(event) => void submitBlock(event)} className="mt-5 grid gap-4 md:grid-cols-2">
            <select value={blockForm.staffId} onChange={(event) => setBlockForm((current) => ({ ...current, staffId: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none">
              <option value="all">{t("dashboard.calendar.labels.allStaff")}</option>
              {activeStaff.map((member) => (
                <option key={member.id} value={member.id}>{member.nameAr}</option>
              ))}
            </select>
            <input type="date" value={blockForm.date} onChange={(event) => setBlockForm((current) => ({ ...current, date: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <input type="time" step={900} value={blockForm.startTime} onChange={(event) => setBlockForm((current) => ({ ...current, startTime: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <input type="time" step={900} value={blockForm.endTime} onChange={(event) => setBlockForm((current) => ({ ...current, endTime: event.target.value }))} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none" />
            <textarea rows={3} value={blockForm.note} onChange={(event) => setBlockForm((current) => ({ ...current, note: event.target.value }))} placeholder={t("dashboard.calendar.form.note")} className="rounded-[1rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none md:col-span-2" />
            <button type="submit" disabled={isMutating} className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:bg-slate-400 md:col-span-2">
              {t("dashboard.calendar.actions.saveBlock")}
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
};
