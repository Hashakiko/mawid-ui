import type {
  ApiResponse,
  ServiceListItem,
  ServicesResponse,
  StaffListItem,
  StaffListResponse,
  StaffWorkingHours,
  WorkingHours,
  WorkingHoursResponse
} from "@mawid/shared";
import { DEFAULT_WORKING_HOURS } from "@mawid/shared";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

interface StaffFormState {
  nameAr: string;
  nameEn: string;
  phone: string;
  photoUrl: string;
  isActive: boolean;
  useBusinessHours: boolean;
  serviceIds: string[];
  workingHours: WorkingHours[];
}

const dayKeys = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

const createDefaultWorkingHours = (): WorkingHours[] =>
  DEFAULT_WORKING_HOURS.map((entry) => ({
    id: `default-${entry.dayOfWeek}`,
    businessId: "",
    dayOfWeek: entry.dayOfWeek,
    isOpen: entry.isOpen,
    openTime: entry.openTime,
    closeTime: entry.closeTime
  }));

const normalizeWorkingHours = (workingHours: Array<WorkingHours | StaffWorkingHours>): WorkingHours[] => {
  const byDay = new Map(workingHours.map((entry) => [entry.dayOfWeek, entry]));

  return DEFAULT_WORKING_HOURS.map((entry) => {
    const existing = byDay.get(entry.dayOfWeek);

    return {
      id: existing?.id ?? `day-${entry.dayOfWeek}`,
      businessId: existing && "businessId" in existing ? existing.businessId : "",
      dayOfWeek: entry.dayOfWeek,
      isOpen: existing?.isOpen ?? entry.isOpen,
      openTime: existing?.openTime ?? entry.openTime,
      closeTime: existing?.closeTime ?? entry.closeTime
    };
  });
};

const buildFormState = (staff: StaffListItem | null): StaffFormState => ({
  nameAr: staff?.nameAr ?? "",
  nameEn: staff?.nameEn ?? "",
  phone: staff?.phone ?? "",
  photoUrl: staff?.photoUrl ?? "",
  isActive: staff?.isActive ?? true,
  useBusinessHours: staff?.useBusinessHours ?? true,
  serviceIds: staff?.serviceIds ?? [],
  workingHours: normalizeWorkingHours(staff?.workingHours ?? [])
});

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
    return error.response.data.error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

export const StaffPage = (): JSX.Element => {
  const { t } = useTranslation();
  const business = useAuthStore((state) => state.business);
  const [staff, setStaff] = useState<StaffListItem[]>([]);
  const [services, setServices] = useState<ServiceListItem[]>([]);
  const [businessWorkingHours, setBusinessWorkingHours] = useState<WorkingHours[]>(createDefaultWorkingHours);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [viewedStaffId, setViewedStaffId] = useState<string | null>(null);
  const [formState, setFormState] = useState<StaffFormState>(buildFormState(null));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedStaff = useMemo(() => staff.find((entry) => entry.id === selectedStaffId) ?? null, [selectedStaffId, staff]);
  const viewedStaff = useMemo(() => staff.find((entry) => entry.id === viewedStaffId) ?? null, [staff, viewedStaffId]);
  const activeStaffCount = useMemo(() => staff.filter((entry) => entry.isActive).length, [staff]);
  const customScheduleCount = useMemo(() => staff.filter((entry) => !entry.useBusinessHours).length, [staff]);

  useEffect(() => {
    let isCancelled = false;

    const loadPageData = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [staffResponse, servicesResponse, businessWorkingHoursResponse] = await Promise.all([
          api.get<ApiResponse<StaffListResponse>>("/staff"),
          api.get<ApiResponse<ServicesResponse>>("/services"),
          api.get<ApiResponse<WorkingHoursResponse>>("/business/working-hours")
        ]);

        if (
          isCancelled ||
          !staffResponse.data.success ||
          !servicesResponse.data.success ||
          !businessWorkingHoursResponse.data.success
        ) {
          return;
        }

        setStaff(staffResponse.data.data.staff);
        setServices(servicesResponse.data.data.services);
        setBusinessWorkingHours(normalizeWorkingHours(businessWorkingHoursResponse.data.data.workingHours));
      } catch (error: unknown) {
        if (!isCancelled) {
          setErrorMessage(extractApiError(error, t("dashboard.staff.errors.loadFailed")));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadPageData();

    return () => {
      isCancelled = true;
    };
  }, [t]);

  useEffect(() => {
    setFormState(buildFormState(selectedStaff));
  }, [selectedStaff]);

  const resetComposer = (): void => {
    setSelectedStaffId(null);
    setFormState(buildFormState(null));
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const openEditor = (staffId: string): void => {
    setViewedStaffId(null);
    setSelectedStaffId(staffId);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const payload = {
        nameAr: formState.nameAr.trim(),
        nameEn: formState.nameEn.trim(),
        phone: formState.phone.trim(),
        photoUrl: formState.photoUrl.trim(),
        isActive: formState.isActive,
        useBusinessHours: formState.useBusinessHours,
        serviceIds: formState.serviceIds,
        ...(formState.useBusinessHours
          ? {}
          : {
              workingHours: formState.workingHours.map((entry) => ({
                dayOfWeek: entry.dayOfWeek,
                isOpen: entry.isOpen,
                openTime: entry.openTime,
                closeTime: entry.closeTime
              }))
            })
      };

      const response = selectedStaffId
        ? await api.patch<ApiResponse<{ staff: StaffListItem }>>(`/staff/${selectedStaffId}`, payload)
        : await api.post<ApiResponse<{ staff: StaffListItem }>>("/staff", payload);

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      const savedStaff = response.data.data.staff;
      setStaff((current) => {
        if (selectedStaffId) {
          return current.map((entry) => (entry.id === savedStaff.id ? savedStaff : entry));
        }

        return [...current, savedStaff];
      });

      if (selectedStaffId) {
        setSelectedStaffId(savedStaff.id);
        setSuccessMessage(t("dashboard.staff.feedback.updated"));
      } else {
        setSelectedStaffId(null);
        setFormState(buildFormState(null));
        setSuccessMessage(t("dashboard.staff.feedback.created"));
      }
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.staff.errors.saveFailed")));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (member: StaffListItem): Promise<void> => {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await api.patch<ApiResponse<{ staff: StaffListItem }>>(`/staff/${member.id}`, {
        isActive: !member.isActive
      });

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      const updatedStaff = response.data.data.staff;
      setStaff((current) => current.map((entry) => (entry.id === updatedStaff.id ? updatedStaff : entry)));
      if (viewedStaffId === updatedStaff.id) {
        setViewedStaffId(updatedStaff.id);
      }
      setSuccessMessage(updatedStaff.isActive ? t("dashboard.staff.feedback.activated") : t("dashboard.staff.feedback.deactivated"));
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.staff.errors.saveFailed")));
    }
  };

  const handleArchive = async (staffId: string): Promise<void> => {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await api.delete<ApiResponse<{ staff: StaffListItem }>>(`/staff/${staffId}`);

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      setStaff((current) => current.filter((entry) => entry.id !== staffId));

      if (selectedStaffId === staffId) {
        resetComposer();
      }

      if (viewedStaffId === staffId) {
        setViewedStaffId(null);
      }

      setSuccessMessage(t("dashboard.staff.feedback.deleted"));
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.staff.errors.archiveFailed")));
    }
  };

  if (isLoading) {
    return (
      <section className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-medium text-brand-700">{t("dashboard.staff.loading")}</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium text-brand-700">{t("dashboard.staff.eyebrow")}</p>
              <h1 className="mt-3 text-3xl font-semibold text-slate-950">{t("dashboard.staff.title")}</h1>
              <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600">{t("dashboard.staff.description")}</p>
            </div>

            <button
              type="button"
              onClick={resetComposer}
              className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900"
            >
              {t("dashboard.staff.actions.new")}
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.stats.total")}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{staff.length}</p>
            </article>
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.stats.active")}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{activeStaffCount}</p>
            </article>
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.stats.customSchedule")}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{customScheduleCount}</p>
            </article>
          </div>

          <div className="mt-6 rounded-[1.75rem] border border-brand-100 bg-brand-50/70 p-5">
            <p className="text-sm font-medium text-brand-900">{t("dashboard.staff.businessHoursTitle")}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {businessWorkingHours.map((entry) => (
                <div key={entry.dayOfWeek} className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                  <p className="text-sm font-semibold text-slate-900">{t(`wizard.days.${dayKeys[entry.dayOfWeek]}`)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {entry.isOpen
                      ? t("dashboard.staff.hoursSummary", { open: entry.openTime, close: entry.closeTime })
                      : t("dashboard.staff.closed")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">
                {selectedStaff ? t("dashboard.staff.form.editing") : t("dashboard.staff.form.create")}
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                {selectedStaff ? selectedStaff.nameAr : t("dashboard.staff.form.newTitle")}
              </h2>
            </div>

            {selectedStaff ? (
              <button
                type="button"
                onClick={resetComposer}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("dashboard.staff.actions.clear")}
              </button>
            ) : null}
          </div>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">{t("dashboard.staff.form.nameAr")}</label>
              <input
                value={formState.nameAr}
                onChange={(event) => setFormState((current) => ({ ...current, nameAr: event.target.value }))}
                className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">{t("dashboard.staff.form.nameEn")}</label>
              <input
                dir="ltr"
                value={formState.nameEn}
                onChange={(event) => setFormState((current) => ({ ...current, nameEn: event.target.value }))}
                className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800">{t("dashboard.staff.form.phone")}</label>
                <input
                  dir="ltr"
                  value={formState.phone}
                  onChange={(event) => setFormState((current) => ({ ...current, phone: event.target.value }))}
                  className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800">{t("dashboard.staff.form.photoUrl")}</label>
                <input
                  dir="ltr"
                  value={formState.photoUrl}
                  onChange={(event) => setFormState((current) => ({ ...current, photoUrl: event.target.value }))}
                  className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{t("dashboard.staff.form.active")}</p>
                  <p className="text-xs text-slate-500">{t("dashboard.staff.form.activeHint")}</p>
                </div>
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(event) => setFormState((current) => ({ ...current, isActive: event.target.checked }))}
                />
              </label>
              <label className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{t("dashboard.staff.form.useBusinessHours")}</p>
                  <p className="text-xs text-slate-500">{t("dashboard.staff.form.useBusinessHoursHint")}</p>
                </div>
                <input
                  type="checkbox"
                  checked={formState.useBusinessHours}
                  onChange={(event) =>
                    setFormState((current) => ({
                      ...current,
                      useBusinessHours: event.target.checked,
                      workingHours: event.target.checked ? businessWorkingHours : current.workingHours
                    }))
                  }
                />
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">{t("dashboard.staff.form.serviceAssignments")}</p>
                <p className="text-xs text-slate-500">{t("dashboard.staff.form.serviceAssignmentsHint")}</p>
              </div>
              <div className="grid gap-3">
                {services.map((service) => (
                  <label
                    key={service.id}
                    className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{service.nameAr}</p>
                      <p className="text-xs text-slate-500">{service.nameEn ?? t("dashboard.staff.form.noEnglishName")}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={formState.serviceIds.includes(service.id)}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          serviceIds: event.target.checked
                            ? [...current.serviceIds, service.id]
                            : current.serviceIds.filter((serviceId) => serviceId !== service.id)
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">{t("dashboard.staff.form.scheduleTitle")}</p>
                <p className="text-xs text-slate-500">
                  {formState.useBusinessHours ? t("dashboard.staff.form.scheduleUsesBusinessHours") : t("dashboard.staff.form.scheduleCustom")}
                </p>
              </div>

              <div className="grid gap-3">
                {(formState.useBusinessHours ? businessWorkingHours : formState.workingHours).map((entry) => (
                  <div key={entry.dayOfWeek} className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{t(`wizard.days.${dayKeys[entry.dayOfWeek]}`)}</p>
                        <p className="text-xs text-slate-500">
                          {entry.isOpen ? t("dashboard.staff.hoursSummary", { open: entry.openTime, close: entry.closeTime }) : t("dashboard.staff.closed")}
                        </p>
                      </div>

                      {!formState.useBusinessHours ? (
                        <label className="inline-flex items-center gap-3 text-sm font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={entry.isOpen}
                            onChange={(event) =>
                              setFormState((current) => ({
                                ...current,
                                workingHours: current.workingHours.map((item) =>
                                  item.dayOfWeek === entry.dayOfWeek ? { ...item, isOpen: event.target.checked } : item
                                )
                              }))
                            }
                          />
                          {t("dashboard.staff.form.openDay")}
                        </label>
                      ) : null}
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">{t("wizard.fields.openTime")}</label>
                        <input
                          type="time"
                          value={entry.openTime}
                          disabled={formState.useBusinessHours || !entry.isOpen}
                          onChange={(event) =>
                            setFormState((current) => ({
                              ...current,
                              workingHours: current.workingHours.map((item) =>
                                item.dayOfWeek === entry.dayOfWeek ? { ...item, openTime: event.target.value } : item
                              )
                            }))
                          }
                          className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">{t("wizard.fields.closeTime")}</label>
                        <input
                          type="time"
                          value={entry.closeTime}
                          disabled={formState.useBusinessHours || !entry.isOpen}
                          onChange={(event) =>
                            setFormState((current) => ({
                              ...current,
                              workingHours: current.workingHours.map((item) =>
                                item.dayOfWeek === entry.dayOfWeek ? { ...item, closeTime: event.target.value } : item
                              )
                            }))
                          }
                          className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {errorMessage ? <p className="mt-5 rounded-[1.25rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}
          {successMessage ? <p className="mt-5 rounded-[1.25rem] bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p> : null}

          <div className="mt-6 flex flex-col gap-3 md:flex-row">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isSaving ? t("dashboard.staff.actions.saving") : t("dashboard.staff.actions.save")}
            </button>

            {selectedStaff ? (
              <button
                type="button"
                onClick={() => {
                  void handleArchive(selectedStaff.id);
                }}
                className="inline-flex items-center justify-center rounded-full border border-rose-200 px-6 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                {t("dashboard.staff.actions.archive")}
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
        <div>
          <h2 className="text-2xl font-semibold text-slate-950">{t("dashboard.staff.listTitle")}</h2>
          <p className="text-sm leading-7 text-slate-600">{t("dashboard.staff.listDescription", { name: business?.nameAr ?? t("common.brandArabic") })}</p>
        </div>

        <div className="mt-6 grid gap-4">
          {staff.map((member) => (
            <article
              key={member.id}
              className={`rounded-[1.5rem] border p-5 transition ${
                selectedStaffId === member.id ? "border-brand-400 bg-brand-50/70" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <button type="button" onClick={() => setSelectedStaffId(member.id)} className="text-right">
                  <div className="flex items-center gap-4">
                    {member.photoUrl ? (
                      <img src={member.photoUrl} alt={member.nameAr} className="h-14 w-14 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-lg font-semibold text-white">
                        {member.nameAr.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="text-lg font-semibold text-slate-950">{member.nameAr}</p>
                      <p className="text-sm text-slate-500">{member.nameEn ?? t("dashboard.staff.form.noEnglishName")}</p>
                    </div>
                  </div>
                </button>

                <div className="grid gap-4 md:grid-cols-3 xl:min-w-[540px]">
                  <div className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                    <p className="text-xs font-medium text-slate-500">{t("dashboard.staff.cards.phone")}</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{member.phone ?? t("dashboard.staff.noPhone")}</p>
                  </div>
                  <div className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                    <p className="text-xs font-medium text-slate-500">{t("dashboard.staff.cards.services")}</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{member.serviceIds.length}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {member.useBusinessHours ? t("dashboard.staff.usesBusinessHours") : t("dashboard.staff.customSchedule")}
                    </p>
                  </div>
                  <div className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                    <p className="text-xs font-medium text-slate-500">{t("dashboard.staff.cards.status")}</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">
                      {member.isActive ? t("dashboard.staff.status.active") : t("dashboard.staff.status.inactive")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setViewedStaffId(member.id);
                    }}
                    className="rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
                  >
                    {t("dashboard.staff.actions.view")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleToggleActive(member);
                    }}
                    className={[
                      "rounded-full px-4 py-2 text-sm font-semibold transition",
                      member.isActive
                        ? "bg-amber-500 text-white hover:bg-amber-600"
                        : "border border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                    ].join(" ")}
                  >
                    {member.isActive ? t("dashboard.staff.actions.deactivate") : t("dashboard.staff.actions.activate")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleArchive(member.id);
                    }}
                    className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
                  >
                    {t("dashboard.staff.actions.delete")}
                  </button>
                </div>
              </div>
            </article>
          ))}

          {staff.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
              <p className="text-base font-semibold text-slate-900">{t("dashboard.staff.emptyTitle")}</p>
              <p className="mt-2 text-sm leading-7 text-slate-500">{t("dashboard.staff.emptyDescription")}</p>
            </div>
          ) : null}
        </div>
      </div>

      {viewedStaff ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-white/80 bg-white p-8 shadow-[0_30px_90px_rgba(15,23,42,0.25)]">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm font-medium text-brand-700">{t("dashboard.staff.view.eyebrow")}</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">{viewedStaff.nameAr}</h2>
                <p className="mt-2 text-base text-slate-500" dir="ltr">
                  {viewedStaff.nameEn ?? t("dashboard.staff.form.noEnglishName")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewedStaffId(null)}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("dashboard.staff.actions.close")}
              </button>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.nameAr")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{viewedStaff.nameAr}</p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.nameEn")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950" dir="ltr">
                  {viewedStaff.nameEn ?? t("dashboard.staff.form.noEnglishName")}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.phone")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950" dir="ltr">
                  {viewedStaff.phone ?? t("dashboard.staff.noPhone")}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.bookingVisibility")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {viewedStaff.isActive ? t("dashboard.staff.view.visible") : t("dashboard.staff.view.hidden")}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.scheduleMode")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {viewedStaff.useBusinessHours ? t("dashboard.staff.usesBusinessHours") : t("dashboard.staff.customSchedule")}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.photoUrl")}</p>
                <p className="mt-2 break-all text-sm font-semibold text-slate-950" dir="ltr">
                  {viewedStaff.photoUrl ?? t("dashboard.staff.view.noPhoto")}
                </p>
              </article>
            </div>

            <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.serviceAssignments")}</p>
              <div className="mt-4 grid gap-3">
                {services.filter((service) => viewedStaff.serviceIds.includes(service.id)).length > 0 ? (
                  services
                    .filter((service) => viewedStaff.serviceIds.includes(service.id))
                    .map((service) => (
                      <div key={service.id} className="rounded-[1.25rem] border border-white bg-white px-4 py-3">
                        <p className="text-sm font-semibold text-slate-950">{service.nameAr}</p>
                        <p className="text-xs text-slate-500">{service.nameEn ?? t("dashboard.staff.form.noEnglishName")}</p>
                      </div>
                    ))
                ) : (
                  <p className="text-sm text-slate-500">{t("dashboard.staff.view.noServicesAssigned")}</p>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.staff.view.workingHours")}</p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {normalizeWorkingHours(viewedStaff.workingHours).map((entry) => (
                  <div key={entry.dayOfWeek} className="rounded-[1.25rem] border border-white bg-white px-4 py-3">
                    <p className="text-sm font-semibold text-slate-950">{t(`wizard.days.${dayKeys[entry.dayOfWeek]}`)}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {entry.isOpen
                        ? t("dashboard.staff.hoursSummary", { open: entry.openTime, close: entry.closeTime })
                        : t("dashboard.staff.closed")}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 md:flex-row md:justify-end">
              <button
                type="button"
                onClick={() => openEditor(viewedStaff.id)}
                className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900"
              >
                {t("dashboard.staff.actions.edit")}
              </button>
              <button
                type="button"
                onClick={() => setViewedStaffId(null)}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("dashboard.staff.actions.close")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};
