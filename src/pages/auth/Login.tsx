import type { ApiResponse, AuthEmailSendResult, AuthVerifyResult } from "@mawid/shared";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent, KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { getDashboardEntryPath } from "@/lib/business";
import { useAuthStore } from "@/store/auth";

const RESEND_SECONDS = 60;
const OTP_LENGTH = 6;

type LoginStep = "email" | "otp";

const isValidEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const Login = (): JSX.Element => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [step, setStep] = useState<LoginStep>("email");
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(Array.from({ length: OTP_LENGTH }, () => ""));
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);
  const [isSubmittingOtp, setIsSubmittingOtp] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mockCode, setMockCode] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const normalizedEmail = email.trim().toLowerCase();

  useEffect(() => {
    if (step !== "otp" || countdown <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((current) => current - 1);
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [countdown, step]);

  useEffect(() => {
    if (step === "otp") {
      inputRefs.current[0]?.focus();
    }
  }, [step]);

  const handleApiError = (error: unknown, fallback: string): void => {
    if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
      if (!error.response) {
        setErrorMessage(t("auth.errors.apiUnavailable"));
        return;
      }

      const responseMessage = error.response.data && "error" in error.response.data ? error.response.data.error.message : null;
      setErrorMessage(responseMessage ?? fallback);
      return;
    }

    setErrorMessage(fallback);
  };

  const submitEmail = async (): Promise<void> => {
    if (!isValidEmail(normalizedEmail)) {
      setErrorMessage(t("auth.errors.invalidEmail"));
      return;
    }

    setErrorMessage(null);
    setIsSubmittingEmail(true);

    try {
      const response = await api.post<ApiResponse<AuthEmailSendResult>>("/auth/email/send", {
        email: normalizedEmail
      });
      setMockCode(response.data.success ? response.data.data.code ?? null : null);
      setStep("otp");
      setCountdown(RESEND_SECONDS);
      setOtpDigits(Array.from({ length: OTP_LENGTH }, () => ""));
    } catch (error: unknown) {
      handleApiError(error, t("auth.errors.sendFailed"));
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  const submitOtp = async (code: string): Promise<void> => {
    if (code.length !== OTP_LENGTH) {
      return;
    }

    setErrorMessage(null);
    setIsSubmittingOtp(true);

    try {
      const response = await api.post<ApiResponse<AuthVerifyResult>>("/auth/email/verify", {
        email: normalizedEmail,
        code
      });

      if (!response.data.success) {
        setErrorMessage(response.data.error.message);
        return;
      }

      setAuth(response.data.data.token, response.data.data.business);
      navigate(getDashboardEntryPath(response.data.data.business), { replace: true });
    } catch (error: unknown) {
      handleApiError(error, t("auth.errors.verifyFailed"));
    } finally {
      setIsSubmittingOtp(false);
    }
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await submitEmail();
  };

  const handleOtpChange = (index: number, value: string): void => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const nextDigits = [...otpDigits];
    nextDigits[index] = digit;
    setOtpDigits(nextDigits);

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    if (nextDigits.every((currentDigit) => currentDigit.length === 1)) {
      void submitOtp(nextDigits.join(""));
    }
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLInputElement>): void => {
    event.preventDefault();
    const pastedDigits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH).split("");

    if (pastedDigits.length === 0) {
      return;
    }

    const nextDigits = Array.from({ length: OTP_LENGTH }, (_, index) => pastedDigits[index] ?? "");
    setOtpDigits(nextDigits);

    if (pastedDigits.length === OTP_LENGTH) {
      void submitOtp(pastedDigits.join(""));
      return;
    }

    inputRefs.current[Math.min(pastedDigits.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleResend = async (): Promise<void> => {
    if (countdown > 0 || isSubmittingEmail) {
      return;
    }

    await submitEmail();
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-6 py-16">
      <section className="grid w-full overflow-hidden rounded-[2rem] border border-white/70 bg-white/90 shadow-[0_40px_90px_rgba(15,118,110,0.16)] backdrop-blur lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="bg-[linear-gradient(160deg,#0f766e_0%,#115e59_40%,#042f2e_100%)] p-8 text-white md:p-10">
          <p className="text-sm font-medium tracking-[0.12em] text-teal-100">{t("auth.sideEyebrow")}</p>
          <h1 className="mt-6 text-4xl font-semibold leading-tight">{t("auth.loginTitle")}</h1>
          <p className="mt-4 max-w-md text-base leading-8 text-teal-50">{t("auth.loginSubtitle")}</p>

          <div className="mt-10 rounded-[1.5rem] border border-white/15 bg-white/10 p-5">
            <p className="text-sm leading-7 text-teal-50">{t(step === "email" ? "auth.emailHelp" : "auth.otpHelp")}</p>
            <p className="mt-4 text-xs text-teal-100">{t("auth.supportText")}</p>
          </div>
        </aside>

        <div className="p-8 md:p-10">
          <div className="mx-auto max-w-md">
            <div className="mb-8 flex items-center gap-3">
              <div className={`h-2 flex-1 rounded-full ${step === "email" ? "bg-brand-700" : "bg-brand-200"}`} />
              <div className={`h-2 flex-1 rounded-full ${step === "otp" ? "bg-brand-700" : "bg-brand-200"}`} />
            </div>

            {step === "email" ? (
              <form className="space-y-6" onSubmit={handleEmailSubmit}>
                <div className="space-y-3">
                  <label htmlFor="email" className="block text-lg font-semibold text-slate-900">
                    {t("auth.enterEmail")}
                  </label>
                  <input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t("auth.emailPlaceholder")}
                    dir="ltr"
                    className="w-full rounded-[1.25rem] border border-slate-300 bg-slate-50 px-4 py-4 text-left text-lg text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  <p className="text-sm leading-7 text-slate-500">{t("auth.emailHint")}</p>
                </div>

                {errorMessage ? <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}

                <button
                  type="submit"
                  disabled={isSubmittingEmail}
                  className="inline-flex w-full items-center justify-center rounded-full bg-brand-700 px-6 py-3 text-base font-semibold text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {isSubmittingEmail ? t("auth.sendingCode") : t("auth.continue")}
                </button>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-slate-900">{t("auth.enterOtp")}</h2>
                  <p className="text-sm leading-7 text-slate-500">{t("auth.codeSentTo", { email: normalizedEmail })}</p>
                  {mockCode ? (
                    <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                      {t("auth.mockCodeLabel", { code: mockCode })}
                    </p>
                  ) : null}
                </div>

                <div className="flex justify-between gap-2" dir="ltr">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={`otp-${index}`}
                      ref={(element) => {
                        inputRefs.current[index] = element;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(event) => handleOtpChange(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKeyDown(index, event)}
                      onPaste={handleOtpPaste}
                      className="h-14 w-12 rounded-[1rem] border border-slate-300 bg-slate-50 text-center text-2xl font-semibold text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 md:h-16 md:w-14"
                    />
                  ))}
                </div>

                {isSubmittingOtp ? <p className="text-sm text-slate-500">{t("auth.verifyingCode")}</p> : null}
                {errorMessage ? <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p> : null}

                <div className="flex items-center justify-between gap-4 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("email");
                      setErrorMessage(null);
                      setMockCode(null);
                    }}
                    className="font-medium text-slate-600 transition hover:text-slate-900"
                  >
                    {t("auth.changeEmail")}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void handleResend();
                    }}
                    disabled={countdown > 0 || isSubmittingEmail}
                    className="font-semibold text-brand-700 transition hover:text-brand-900 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    {countdown > 0 ? t("auth.resendIn", { seconds: countdown }) : t("auth.resendCode")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};
