import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const getInitialOfflineState = (): boolean =>
  typeof window !== "undefined" && typeof navigator !== "undefined" ? !navigator.onLine : false;

export const OfflineBanner = (): JSX.Element | null => {
  const { t } = useTranslation();
  const [isOffline, setIsOffline] = useState<boolean>(getInitialOfflineState);

  useEffect(() => {
    const handleOnline = (): void => setIsOffline(false);
    const handleOffline = (): void => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!isOffline) {
    return null;
  }

  return (
    <div className="sticky top-3 z-[60] mx-auto w-full max-w-[1440px] px-4 lg:px-6">
      <div className="rounded-[1.25rem] border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 shadow-[0_12px_30px_rgba(245,158,11,0.16)]">
        {t("common.offline")}
      </div>
    </div>
  );
};
