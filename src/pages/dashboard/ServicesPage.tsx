import type { ApiResponse, ServiceListItem, ServicesResponse, StaffListItem, StaffListResponse } from "@mawid/shared";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import type { DragEvent, FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { formatLbpFromUsd, formatUsd } from "@/lib/format";
import { useAuthStore } from "@/store/auth";

interface ServiceFormState {
  nameAr: string;
  nameEn: string;
  durationMins: string;
  priceUsd: string;
  depositUsd: string;
  isActive: boolean;
  staffIds: string[];
}

const initialFormState: ServiceFormState = {
  nameAr: "",
  nameEn: "",
  durationMins: "60",
  priceUsd: "",
  depositUsd: "",
  isActive: true,
  staffIds: []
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

const buildFormState = (service: ServiceListItem | null): ServiceFormState =>
  service
    ? {
        nameAr: service.nameAr,
        nameEn: service.nameEn ?? "",
        durationMins: String(service.durationMins),
        priceUsd: service.priceUsd,
        depositUsd: service.depositUsd ?? "",
        isActive: service.isActive,
        staffIds: service.assignedStaffIds
      }
    : initialFormState;

export const ServicesPage = (): JSX.Element => {
  const { t, i18n } = useTranslation();
  const business = useAuthStore((state) => state.business);
  const lbpRate = business?.lbpRate ?? 89500;
  const [services, setServices] = useState<ServiceListItem[]>([]);
  const [staff, setStaff] = useState<StaffListItem[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [viewedServiceId, setViewedServiceId] = useState<string | null>(null);
  const [formState, setFormState] = useState<ServiceFormState>(initialFormState);
  const [draggedServiceId, setDraggedServiceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedService = useMemo(
    () => services.find((service) => service.id === selectedServiceId) ?? null,
    [selectedServiceId, services]
  );
  const viewedService = useMemo(
    () => services.find((service) => service.id === viewedServiceId) ?? null,
    [services, viewedServiceId]
  );

  const activeServicesCount = useMemo(() => services.filter((service) => service.isActive).length, [services]);

  useEffect(() => {
    let isCancelled = false;

    const loadPageData = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [servicesResponse, staffResponse] = await Promise.all([
          api.get<ApiResponse<ServicesResponse>>("/services"),
          api.get<ApiResponse<StaffListResponse>>("/staff")
        ]);

        if (isCancelled || !servicesResponse.data.success || !staffResponse.data.success) {
          return;
        }

        setServices(servicesResponse.data.data.services);
        setStaff(staffResponse.data.data.staff);
      } catch (error: unknown) {
        if (!isCancelled) {
          setErrorMessage(extractApiError(error, t("dashboard.services.errors.loadFailed")));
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
    setFormState(buildFormState(selectedService));
  }, [selectedService]);

  const resetComposer = (): void => {
    setSelectedServiceId(null);
    setFormState(initialFormState);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const openEditor = (serviceId: string): void => {
    setViewedServiceId(null);
    setSelectedServiceId(serviceId);
  };

  const persistOrder = async (nextServices: ServiceListItem[]): Promise<void> => {
    const previousServices = services;
    setServices(nextServices);
    setSuccessMessage(null);

    try {
      const response = await api.put<ApiResponse<ServicesResponse>>("/services/reorder", {
        orderedIds: nextServices.map((service) => service.id)
      });

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      setServices(response.data.data.services);
      setSuccessMessage(t("dashboard.services.feedback.orderSaved"));
    } catch (error: unknown) {
      setServices(previousServices);
      setErrorMessage(extractApiError(error, t("dashboard.services.errors.reorderFailed")));
    }
  };

  const moveService = (serviceId: string, direction: -1 | 1): void => {
    const currentIndex = services.findIndex((service) => service.id === serviceId);
    const nextIndex = currentIndex + direction;

    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= services.length) {
      return;
    }

    const nextServices = [...services];
    const [moved] = nextServices.splice(currentIndex, 1);
    if (!moved) {
      return;
    }
    nextServices.splice(nextIndex, 0, moved);
    void persistOrder(nextServices);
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
        durationMins: Number(formState.durationMins),
        priceUsd: formState.priceUsd.trim(),
        depositUsd: formState.depositUsd.trim() || undefined,
        isActive: formState.isActive,
        staffIds: formState.staffIds
      };

      const response = selectedServiceId
        ? await api.patch<ApiResponse<{ service: ServiceListItem }>>(`/services/${selectedServiceId}`, payload)
        : await api.post<ApiResponse<{ service: ServiceListItem }>>("/services", payload);

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      const savedService = response.data.data.service;

      setServices((current) => {
        if (selectedServiceId) {
          return current.map((service) => (service.id === savedService.id ? savedService : service));
        }

        return [...current, savedService].sort((left, right) => left.sortOrder - right.sortOrder);
      });

      if (selectedServiceId) {
        setSelectedServiceId(savedService.id);
        setSuccessMessage(t("dashboard.services.feedback.updated"));
      } else {
        setSelectedServiceId(null);
        setFormState(initialFormState);
        setSuccessMessage(t("dashboard.services.feedback.created"));
      }
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.services.errors.saveFailed")));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (service: ServiceListItem): Promise<void> => {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await api.patch<ApiResponse<{ service: ServiceListItem }>>(`/services/${service.id}`, {
        isActive: !service.isActive
      });

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      const updatedService = response.data.data.service;
      setServices((current) => current.map((item) => (item.id === updatedService.id ? updatedService : item)));
      if (viewedServiceId === updatedService.id) {
        setViewedServiceId(updatedService.id);
      }
      setSuccessMessage(
        updatedService.isActive ? t("dashboard.services.feedback.activated") : t("dashboard.services.feedback.deactivated")
      );
    } catch (error: unknown) {
      setErrorMessage(extractApiError(error, t("dashboard.services.errors.saveFailed")));
    }
  };

  const handleArchive = async (serviceId: string): Promise<void> => {
    if (deletingServiceId) {
      return;
    }

    const serviceToArchive = services.find((service) => service.id === serviceId);
    if (!serviceToArchive) {
      return;
    }

    const previousServices = services;
    const previousSelectedServiceId = selectedServiceId;
    const previousViewedServiceId = viewedServiceId;

    setErrorMessage(null);
    setSuccessMessage(null);
    setDeletingServiceId(serviceId);
    setServices((current) => current.filter((service) => service.id !== serviceId));

    if (selectedServiceId === serviceId) {
      resetComposer();
    }

    if (viewedServiceId === serviceId) {
      setViewedServiceId(null);
    }

    try {
      const response = await api.delete<ApiResponse<{ service: ServiceListItem }>>(`/services/${serviceId}`);

      if (!response.data.success) {
        throw new Error(response.data.error.message);
      }

      setSuccessMessage(t("dashboard.services.feedback.deleted"));
    } catch (error: unknown) {
      setServices(previousServices);
      setSelectedServiceId(previousSelectedServiceId);
      setViewedServiceId(previousViewedServiceId);
      setErrorMessage(extractApiError(error, t("dashboard.services.errors.archiveFailed")));
    } finally {
      setDeletingServiceId(null);
    }
  };

  if (isLoading) {
    return (
      <section className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-medium text-brand-700">{t("dashboard.services.loading")}</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[2rem] border border-white/80 bg-white/90 p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium text-brand-700">{t("dashboard.services.eyebrow")}</p>
              <h1 className="mt-3 text-3xl font-semibold text-slate-950">{t("dashboard.services.title")}</h1>
              <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600">{t("dashboard.services.description")}</p>
            </div>

            <button
              type="button"
              onClick={resetComposer}
              className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900"
            >
              {t("dashboard.services.actions.new")}
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.services.stats.total")}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{services.length}</p>
            </article>
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.services.stats.active")}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{activeServicesCount}</p>
            </article>
            <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.services.stats.staff")}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{staff.filter((member) => member.isActive).length}</p>
            </article>
          </div>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-brand-700">
                {selectedService ? t("dashboard.services.form.editing") : t("dashboard.services.form.create")}
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                {selectedService ? selectedService.nameAr : t("dashboard.services.form.newTitle")}
              </h2>
            </div>

            {selectedService ? (
              <button
                type="button"
                onClick={resetComposer}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("dashboard.services.actions.clear")}
              </button>
            ) : null}
          </div>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">{t("dashboard.services.form.nameAr")}</label>
              <input
                value={formState.nameAr}
                onChange={(event) => setFormState((current) => ({ ...current, nameAr: event.target.value }))}
                className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">{t("dashboard.services.form.nameEn")}</label>
              <input
                dir="ltr"
                value={formState.nameEn}
                onChange={(event) => setFormState((current) => ({ ...current, nameEn: event.target.value }))}
                className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800">{t("dashboard.services.form.duration")}</label>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={formState.durationMins}
                  onChange={(event) => setFormState((current) => ({ ...current, durationMins: event.target.value }))}
                  className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>
              <div className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{t("dashboard.services.form.active")}</p>
                  <p className="text-xs text-slate-500">{t("dashboard.services.form.activeHint")}</p>
                </div>
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(event) => setFormState((current) => ({ ...current, isActive: event.target.checked }))}
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800">{t("dashboard.services.form.priceUsd")}</label>
                <input
                  dir="ltr"
                  inputMode="decimal"
                  value={formState.priceUsd}
                  onChange={(event) => setFormState((current) => ({ ...current, priceUsd: event.target.value }))}
                  className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
                {formState.priceUsd ? (
                  <p className="text-xs text-slate-500">{formatLbpFromUsd(formState.priceUsd, lbpRate, i18n.language)}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-800">{t("dashboard.services.form.depositUsd")}</label>
                <input
                  dir="ltr"
                  inputMode="decimal"
                  value={formState.depositUsd}
                  onChange={(event) => setFormState((current) => ({ ...current, depositUsd: event.target.value }))}
                  className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
                {formState.depositUsd ? (
                  <p className="text-xs text-slate-500">{formatLbpFromUsd(formState.depositUsd, lbpRate, i18n.language)}</p>
                ) : (
                  <p className="text-xs text-slate-500">{t("dashboard.services.form.depositOptional")}</p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{t("dashboard.services.form.staffAssignments")}</p>
                  <p className="text-xs text-slate-500">{t("dashboard.services.form.staffAssignmentsHint")}</p>
                </div>
              </div>

              <div className="grid gap-3">
                {staff.map((member) => (
                  <label
                    key={member.id}
                    className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{member.nameAr}</p>
                      <p className="text-xs text-slate-500">{member.nameEn ?? t("dashboard.services.form.noEnglishName")}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={formState.staffIds.includes(member.id)}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          staffIds: event.target.checked
                            ? [...current.staffIds, member.id]
                            : current.staffIds.filter((staffId) => staffId !== member.id)
                        }))
                      }
                    />
                  </label>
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
              {isSaving ? t("dashboard.services.actions.saving") : t("dashboard.services.actions.save")}
            </button>

            {selectedService ? (
              <button
                type="button"
                onClick={() => {
                  void handleArchive(selectedService.id);
                }}
                className="inline-flex items-center justify-center rounded-full border border-rose-200 px-6 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                {t("dashboard.services.actions.archive")}
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">{t("dashboard.services.listTitle")}</h2>
            <p className="text-sm leading-7 text-slate-600">{t("dashboard.services.listDescription")}</p>
          </div>
          <p className="text-xs font-medium text-slate-500">{t("dashboard.services.dragHint")}</p>
        </div>

        <div className="mt-6 grid gap-4">
          {services.map((service, index) => (
            <article
              key={service.id}
              draggable
              onDragStart={() => setDraggedServiceId(service.id)}
              onDragOver={(event: DragEvent<HTMLElement>) => {
                event.preventDefault();
              }}
              onDrop={() => {
                if (!draggedServiceId || draggedServiceId === service.id) {
                  return;
                }

                const reorderedServices = [...services];
                const draggedIndex = reorderedServices.findIndex((item) => item.id === draggedServiceId);
                const dropIndex = reorderedServices.findIndex((item) => item.id === service.id);

                if (draggedIndex < 0 || dropIndex < 0) {
                  return;
                }

                const [movedService] = reorderedServices.splice(draggedIndex, 1);
                if (!movedService) {
                  return;
                }
                reorderedServices.splice(dropIndex, 0, movedService);
                void persistOrder(reorderedServices);
                setDraggedServiceId(null);
              }}
              onDragEnd={() => setDraggedServiceId(null)}
              className={`rounded-[1.5rem] border p-5 transition ${
                selectedServiceId === service.id ? "border-brand-400 bg-brand-50/70" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <button type="button" onClick={() => setSelectedServiceId(service.id)} className="min-w-0 text-right">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-slate-950">{service.nameAr}</p>
                      <p className="truncate text-sm text-slate-500">{service.nameEn ?? t("dashboard.services.form.noEnglishName")}</p>
                    </div>
                  </div>
                </button>

                <div className="grid gap-4 md:grid-cols-3 lg:min-w-[520px]">
                  <div className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                    <p className="text-xs font-medium text-slate-500">{t("dashboard.services.cards.duration")}</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">
                      {t("dashboard.services.cards.durationValue", { count: service.durationMins })}
                    </p>
                  </div>
                  <div className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                    <p className="text-xs font-medium text-slate-500">{t("dashboard.services.cards.price")}</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{formatUsd(service.priceUsd, i18n.language)}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatLbpFromUsd(service.priceUsd, lbpRate, i18n.language)}</p>
                  </div>
                  <div className="rounded-[1.25rem] border border-white/70 bg-white px-4 py-3">
                    <p className="text-xs font-medium text-slate-500">{t("dashboard.services.cards.staff")}</p>
                    <p className="mt-2 text-base font-semibold text-slate-950">{service.assignedStaffIds.length}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {service.isActive ? t("dashboard.services.status.active") : t("dashboard.services.status.inactive")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setViewedServiceId(service.id);
                    }}
                    className="rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
                  >
                    {t("dashboard.services.actions.view")}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveService(service.id, -1)}
                    className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
                  >
                    {t("dashboard.services.actions.moveUp")}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveService(service.id, 1)}
                    className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
                  >
                    {t("dashboard.services.actions.moveDown")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleToggleActive(service);
                    }}
                    className={[
                      "rounded-full px-4 py-2 text-sm font-semibold transition",
                      service.isActive
                        ? "bg-amber-500 text-white hover:bg-amber-600"
                        : "border border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                    ].join(" ")}
                  >
                    {service.isActive ? t("dashboard.services.actions.deactivate") : t("dashboard.services.actions.activate")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleArchive(service.id);
                    }}
                    disabled={deletingServiceId !== null}
                    className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-rose-300"
                  >
                    {t("dashboard.services.actions.delete")}
                  </button>
                </div>
              </div>
            </article>
          ))}

          {services.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
              <p className="text-base font-semibold text-slate-900">{t("dashboard.services.emptyTitle")}</p>
              <p className="mt-2 text-sm leading-7 text-slate-500">{t("dashboard.services.emptyDescription")}</p>
            </div>
          ) : null}
        </div>
      </div>

      {viewedService ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-white/80 bg-white p-8 shadow-[0_30px_90px_rgba(15,23,42,0.25)]">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm font-medium text-brand-700">{t("dashboard.services.view.eyebrow")}</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">{viewedService.nameAr}</h2>
                <p className="mt-2 text-base text-slate-500" dir="ltr">
                  {viewedService.nameEn ?? t("dashboard.services.form.noEnglishName")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewedServiceId(null)}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("dashboard.services.actions.close")}
              </button>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.nameAr")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{viewedService.nameAr}</p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.nameEn")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950" dir="ltr">
                  {viewedService.nameEn ?? t("dashboard.services.form.noEnglishName")}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.duration")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {t("dashboard.services.cards.durationValue", { count: viewedService.durationMins })}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.bookingVisibility")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {viewedService.isActive ? t("dashboard.services.view.visible") : t("dashboard.services.view.hidden")}
                </p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.priceUsd")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{formatUsd(viewedService.priceUsd, i18n.language)}</p>
              </article>
              <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.depositUsd")}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {viewedService.depositUsd ? formatUsd(viewedService.depositUsd, i18n.language) : t("dashboard.services.view.noDeposit")}
                </p>
              </article>
            </div>

            <div className="mt-6 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm font-medium text-slate-500">{t("dashboard.services.view.staffAssignments")}</p>
              <div className="mt-4 grid gap-3">
                {staff.filter((member) => viewedService.assignedStaffIds.includes(member.id)).length > 0 ? (
                  staff
                    .filter((member) => viewedService.assignedStaffIds.includes(member.id))
                    .map((member) => (
                      <div key={member.id} className="rounded-[1.25rem] border border-white bg-white px-4 py-3">
                        <p className="text-sm font-semibold text-slate-950">{member.nameAr}</p>
                        <p className="text-xs text-slate-500">{member.nameEn ?? t("dashboard.services.form.noEnglishName")}</p>
                      </div>
                    ))
                ) : (
                  <p className="text-sm text-slate-500">{t("dashboard.services.view.noStaffAssigned")}</p>
                )}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 md:flex-row md:justify-end">
              <button
                type="button"
                onClick={() => openEditor(viewedService.id)}
                className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900"
              >
                {t("dashboard.services.actions.edit")}
              </button>
              <button
                type="button"
                onClick={() => setViewedServiceId(null)}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("dashboard.services.actions.close")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};
