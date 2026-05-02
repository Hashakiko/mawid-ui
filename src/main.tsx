import { StrictMode, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import "@/index.css";
import "@/lib/i18n";
import { App } from "@/App";
import { useLanguage } from "@/hooks/useLanguage";

const Root = (): JSX.Element => {
  useLanguage();
  return <App />;
};

if (import.meta.env.DEV && typeof window !== "undefined" && "serviceWorker" in navigator) {
  void navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      void registration.unregister();
    });
  });
}

if (import.meta.env.PROD) {
  registerSW({
    immediate: true
  });
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Suspense fallback={<div className="p-6 text-sm font-medium text-slate-600">Loading...</div>}>
      <BrowserRouter>
        <Root />
      </BrowserRouter>
    </Suspense>
  </StrictMode>
);
