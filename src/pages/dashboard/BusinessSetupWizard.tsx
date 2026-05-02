import type {
  ApiResponse,
  AuthenticatedBusiness,
  Business,
  UpdateBusinessInput,
  UpdateWorkingHoursInput,
  UploadBusinessLogoResult,
  WorkingHours
} from "@mawid/shared";
import { BUSINESS_TYPES, DEFAULT_WORKING_HOURS, LEBANON_GOVERNORATES } from "@mawid/shared";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { mapBusinessToAuthenticatedBusiness } from "@/lib/business";
import { useAuthStore } from "@/store/auth";

type WizardStep = 1 | 2 | 3 | 4;

interface WizardState {
  phone: string;
  landline: string;
  nameAr: string;
  nameEn: string;
  type: Business["type"];
  governorate: string;
  instagramHandle: string;
  facebookName: string;
  tiktokPage: string;
  googleMapsUrl: string;
  address: string;
  logoUrl: string | null;
}

const wizardSteps: WizardStep[] = [1, 2, 3, 4];

const dayTranslationKeys = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday"
] as const;

const businessTypeLabelKey: Record<Business["type"], string> = {
  SALON: "salon",
  BARBERSHOP: "barbershop",
  CLINIC: "clinic",
  DENTAL: "dental",
  PHYSIOTHERAPY: "physiotherapy",
  NUTRITION_CLINIC: "nutritionClinic",
  TATTOO_STUDIO: "tattooStudio",
  TUTORING_CENTER: "tutoringCenter",
  NAIL_STUDIO: "nailStudio",
  SPA: "spa",
  OTHER: "other"
};

const governorateLabelKeys: Record<(typeof LEBANON_GOVERNORATES)[number], string> = {
  BEIRUT: "beirut",
  MOUNT_LEBANON: "mountLebanon",
  NORTH: "north",
  AKKAR: "akkar",
  BEKAA: "bekaa",
  BAALBEK_HERMEL: "baalbekHermel",
  SOUTH: "south",
  NABATIEH: "nabatieh"
};

const createInitialState = (business: AuthenticatedBusiness | null): WizardState => ({
  phone: business?.phone ?? "",
  landline: business?.landline ?? "",
  nameAr: business?.nameAr ?? "",
  nameEn: business?.nameEn ?? "",
  type: business?.type ?? "SALON",
  governorate: business?.governorate ?? "BEIRUT",
  instagramHandle: business?.instagramHandle ?? "",
  facebookName: business?.facebookName ?? "",
  tiktokPage: business?.tiktokPage ?? "",
  googleMapsUrl: business?.googleMapsUrl ?? "",
  address: business?.address ?? "",
  logoUrl: business?.logoUrl ?? null
});

const normalizeWorkingHours = (workingHours: WorkingHours[]): WorkingHours[] => {
  const byDay = new Map(workingHours.map((entry) => [entry.dayOfWeek, entry]));

  return DEFAULT_WORKING_HOURS.map((entry) => {
    const existing = byDay.get(entry.dayOfWeek);

    return {
      id: existing?.id ?? `day-${entry.dayOfWeek}`,
      businessId: existing?.businessId ?? "",
      dayOfWeek: entry.dayOfWeek,
      isOpen: existing?.isOpen ?? entry.isOpen,
      openTime: existing?.openTime ?? entry.openTime,
      closeTime: existing?.closeTime ?? entry.closeTime
    };
  });
};

export const BusinessSetupWizard = (): JSX.Element => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const business = useAuthStore((state) => state.business);
  const setBusiness = useAuthStore((state) => state.setBusiness);
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [formState, setFormState] = useState<WizardState>(() => createInitialState(business));
  const [workingHours, setWorkingHours] = useState<WorkingHours[]>(() => normalizeWorkingHours([]));
  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(business?.logoUrl ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadWizardData = async (): Promise<void> => {
      setIsLoading(true);

      try {
        const [businessResponse, workingHoursResponse] = await Promise.all([
          api.get<ApiResponse<{ business: Business }>>("/business"),
          api.get<ApiResponse<{ workingHours: WorkingHours[] }>>("/business/working-hours")
        ]);

        if (isCancelled || !businessResponse.data.success || !workingHoursResponse.data.success) {
          return;
        }

        const nextBusiness = businessResponse.data.data.business;
        const authBusiness: AuthenticatedBusiness = mapBusinessToAuthenticatedBusiness(nextBusiness);

        setBusiness(authBusiness);
        setFormState(createInitialState(authBusiness));
        setWorkingHours(normalizeWorkingHours(workingHoursResponse.data.data.workingHours));
        setLogoPreviewUrl(nextBusiness.logoUrl);
      } catch (error: unknown) {
        if (!isCancelled) {
          setErrorMessage(
            axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data
              ? error.response.data.error.message
              : t("wizard.errors.loadFailed")
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadWizardData();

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

  const reviewItems = useMemo(
    () => [
      {
        label: t("wizard.review.phone"),
        value: formState.phone
      },
      {
        label: t("wizard.review.landline"),
        value: formState.landline || t("wizard.review.notProvided")
      },
      {
        label: t("wizard.review.businessName"),
        value: formState.nameAr
      },
      {
        label: t("wizard.review.businessType"),
        value: t(`wizard.types.${businessTypeLabelKey[formState.type]}`)
      },
      {
        label: t("wizard.review.governorate"),
        value: t(
          `wizard.governorates.${governorateLabelKeys[formState.governorate as keyof typeof governorateLabelKeys] ?? "beirut"}`
        )
      },
      {
        label: t("wizard.review.instagramPageName"),
        value: formState.instagramHandle || t("wizard.review.notProvided")
      },
      {
        label: t("wizard.review.facebookName"),
        value: formState.facebookName || t("wizard.review.notProvided")
      },
      {
        label: t("wizard.review.tiktokPage"),
        value: formState.tiktokPage || t("wizard.review.notProvided")
      },
      {
        label: t("wizard.review.maps"),
        value: formState.googleMapsUrl || t("wizard.review.notProvided")
      },
      {
        label: t("wizard.review.address"),
        value: formState.address || t("wizard.review.notProvided")
      }
    ],
    [formState.address, formState.facebookName, formState.governorate, formState.googleMapsUrl, formState.instagramHandle, formState.landline, formState.nameAr, formState.phone, formState.tiktokPage, formState.type, t]
  );

  const validateCurrentStep = (): boolean => {
    if (currentStep === 1) {
      if (!formState.nameAr.trim()) {
        setErrorMessage(t("wizard.errors.nameRequired"));
        return false;
      }

      if (!formState.governorate) {
        setErrorMessage(t("wizard.errors.governorateRequired"));
        return false;
      }
    }

    if (currentStep === 2) {
      const invalidDay = workingHours.find((entry) => entry.isOpen && entry.openTime >= entry.closeTime);

      if (invalidDay) {
        setErrorMessage(t("wizard.errors.invalidWorkingHours"));
        return false;
      }
    }

    if (currentStep === 3) {
      if (!formState.phone.trim()) {
        setErrorMessage(t("wizard.errors.phoneRequired"));
        return false;
      }
    }

    setErrorMessage(null);
    return true;
  };

  const handleFieldChange =
    (field: keyof WizardState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>): void => {
      setFormState((current) => ({
        ...current,
        [field]: event.target.value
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

  const handleWorkingHourChange = (dayOfWeek: number, field: "isOpen" | "openTime" | "closeTime", value: boolean | string): void => {
    setWorkingHours((current) =>
      current.map((entry) => (entry.dayOfWeek === dayOfWeek ? { ...entry, [field]: value } : entry))
    );
  };

  const goToNextStep = (): void => {
    if (!validateCurrentStep()) {
      return;
    }

    setCurrentStep((current) => (current < 4 ? ((current + 1) as WizardStep) : current));
  };

  const goToPreviousStep = (): void => {
    setErrorMessage(null);
    setCurrentStep((current) => (current > 1 ? ((current - 1) as WizardStep) : current));
  };

  const handleFinish = async (): Promise<void> => {
    setErrorMessage(null);
    setIsSaving(true);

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

      const workingHoursPayload: UpdateWorkingHoursInput = {
        workingHours: workingHours.map((entry) => ({
          dayOfWeek: entry.dayOfWeek,
          isOpen: entry.isOpen,
          openTime: entry.openTime,
          closeTime: entry.closeTime
        }))
      };

      const businessPayload: UpdateBusinessInput = {
        phone: formState.phone.trim(),
        landline: formState.landline.trim(),
        nameAr: formState.nameAr.trim(),
        nameEn: formState.nameEn.trim(),
        type: formState.type,
        governorate: formState.governorate,
        instagramHandle: formState.instagramHandle.trim(),
        facebookName: formState.facebookName.trim(),
        tiktokPage: formState.tiktokPage.trim(),
        googleMapsUrl: formState.googleMapsUrl.trim(),
        address: formState.address.trim(),
        ...(logoUrl ? { logoUrl } : {}),
        completeSetup: true
      };

      const [workingHoursResponse, businessResponse] = await Promise.all([
        api.put<ApiResponse<{ workingHours: WorkingHours[] }>>("/business/working-hours", workingHoursPayload),
        api.patch<ApiResponse<{ business: Business }>>("/business", businessPayload)
      ]);

      if (!businessResponse.data.success || !workingHoursResponse.data.success) {
        throw new Error(t("wizard.errors.saveFailed"));
      }

      const nextBusiness = businessResponse.data.data.business;
      setBusiness(mapBusinessToAuthenticatedBusiness(nextBusiness));

      navigate("/dashboard/home", { replace: true });
    } catch (error: unknown) {
      if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.data && "error" in error.response.data) {
        setErrorMessage(error.response.data.error.message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(t("wizard.errors.saveFailed"));
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="rounded-[1.75rem] border border-white/80 bg-white/90 px-8 py-6 text-center shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <p className="text-sm font-medium text-brand-700">{t("wizard.loading")}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12">
      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 shadow-[0_40px_90px_rgba(15,118,110,0.14)]">
        <div className="grid gap-0 lg:grid-cols-[0.92fr_1.08fr]">
          <aside className="bg-[linear-gradient(160deg,#0f766e_0%,#115e59_48%,#022c22_100%)] p-8 text-white md:p-10">
            <p className="text-sm font-medium tracking-[0.16em] text-teal-100">{t("wizard.eyebrow")}</p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight">{t("wizard.title")}</h1>
            <p className="mt-4 max-w-md text-base leading-8 text-teal-50">{t("wizard.subtitle")}</p>

            <div className="mt-10 space-y-3">
              {wizardSteps.map((step) => (
                <div
                  key={step}
                  className={`rounded-[1.5rem] border px-4 py-4 transition ${
                    currentStep === step ? "border-white/30 bg-white/15" : "border-white/10 bg-white/5"
                  }`}
                >
                  <p className="text-sm font-semibold">{t(`wizard.steps.step${step}Title`)}</p>
                  <p className="mt-1 text-sm leading-7 text-teal-100">{t(`wizard.steps.step${step}Description`)}</p>
                </div>
              ))}
            </div>
          </aside>

          <div className="p-8 md:p-10">
            <div className="mb-8 flex items-center gap-2">
              {wizardSteps.map((step) => (
                <div key={step} className={`h-2 flex-1 rounded-full ${step <= currentStep ? "bg-brand-700" : "bg-brand-100"}`} />
              ))}
            </div>

            {currentStep === 1 ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.logo")}</label>
                  <div className="flex flex-col gap-4 rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-5 md:flex-row md:items-center">
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[1.25rem] bg-brand-100 text-brand-900">
                      {logoPreviewUrl ? (
                        <img
                          src={logoPreviewUrl}
                          alt={formState.nameAr || t("common.brandArabic")}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-semibold">{t("wizard.fields.logoPlaceholder")}</span>
                      )}
                    </div>
                    <div className="space-y-2">
                      <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml" onChange={handleLogoChange} />
                      <p className="text-sm text-slate-500">{t("wizard.fields.logoHint")}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.nameAr")}</label>
                    <input
                      value={formState.nameAr}
                      onChange={handleFieldChange("nameAr")}
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.nameEn")}</label>
                    <input
                      value={formState.nameEn}
                      onChange={handleFieldChange("nameEn")}
                      dir="ltr"
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.type")}</label>
                    <select
                      value={formState.type}
                      onChange={handleFieldChange("type")}
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      {BUSINESS_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {t(`wizard.types.${businessTypeLabelKey[type]}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.governorate")}</label>
                    <select
                      value={formState.governorate}
                      onChange={handleFieldChange("governorate")}
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      {LEBANON_GOVERNORATES.map((governorate) => (
                        <option key={governorate} value={governorate}>
                          {t(`wizard.governorates.${governorateLabelKeys[governorate]}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ) : null}

            {currentStep === 2 ? (
              <div className="space-y-4">
                {workingHours.map((entry) => (
                  <div key={entry.dayOfWeek} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-base font-semibold text-slate-900">{t(`wizard.days.${dayTranslationKeys[entry.dayOfWeek]}`)}</p>
                        <p className="text-sm text-slate-500">{entry.isOpen ? t("wizard.hours.openDay") : t("wizard.hours.closedDay")}</p>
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
                          className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">{t("wizard.fields.closeTime")}</label>
                        <input
                          type="time"
                          value={entry.closeTime}
                          disabled={!entry.isOpen}
                          onChange={(event) => handleWorkingHourChange(entry.dayOfWeek, "closeTime", event.target.value)}
                          className="w-full rounded-[1.25rem] border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {currentStep === 3 ? (
              <div className="space-y-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.phone")}</label>
                    <input
                      type="tel"
                      value={formState.phone}
                      onChange={handleFieldChange("phone")}
                      dir="ltr"
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.landline")}</label>
                    <input
                      type="tel"
                      value={formState.landline}
                      onChange={handleFieldChange("landline")}
                      dir="ltr"
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                    <p className="text-sm text-slate-500">{t("wizard.fields.landlineHint")}</p>
                  </div>
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.instagramPageName")}</label>
                    <div className="flex items-center rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                      <span className="text-sm font-semibold text-slate-500">@</span>
                      <input
                        value={formState.instagramHandle}
                        onChange={handleFieldChange("instagramHandle")}
                        dir="ltr"
                        className="w-full bg-transparent px-3 text-base outline-none"
                      />
                    </div>
                    <p className="text-sm text-slate-500">{t("wizard.fields.socialOptionalHint")}</p>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.facebookName")}</label>
                    <input
                      value={formState.facebookName}
                      onChange={handleFieldChange("facebookName")}
                      dir="ltr"
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                    <p className="text-sm text-slate-500">{t("wizard.fields.socialOptionalHint")}</p>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.tiktokPage")}</label>
                    <input
                      value={formState.tiktokPage}
                      onChange={handleFieldChange("tiktokPage")}
                      dir="ltr"
                      className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                    <p className="text-sm text-slate-500">{t("wizard.fields.socialOptionalHint")}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.googleMapsUrl")}</label>
                  <input
                    value={formState.googleMapsUrl}
                    onChange={handleFieldChange("googleMapsUrl")}
                    dir="ltr"
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">{t("wizard.fields.address")}</label>
                  <textarea
                    value={formState.address}
                    onChange={handleFieldChange("address")}
                    rows={5}
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>
            ) : null}

            {currentStep === 4 ? (
              <div className="space-y-6">
                <div className="rounded-[1.75rem] border border-brand-100 bg-brand-50/70 p-5">
                  <p className="text-sm font-medium text-brand-700">{t("wizard.review.title")}</p>
                  <p className="mt-2 text-base leading-8 text-brand-950">{t("wizard.review.subtitle")}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {reviewItems.map((item) => (
                    <article key={item.label} className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
                      <p className="text-sm font-medium text-slate-500">{item.label}</p>
                      <p className="mt-2 break-words text-base font-semibold text-slate-900">{item.value}</p>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            {errorMessage ? <p className="mt-6 rounded-[1.25rem] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}

            <div className="mt-8 flex flex-col-reverse gap-3 md:flex-row md:items-center md:justify-between">
              <button
                type="button"
                onClick={goToPreviousStep}
                disabled={currentStep === 1 || isSaving}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("wizard.actions.back")}
              </button>

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={goToNextStep}
                  className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900"
                >
                  {t("wizard.actions.next")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void handleFinish();
                  }}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {isSaving ? t("wizard.actions.saving") : t("wizard.actions.finish")}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
