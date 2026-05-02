import { lazy } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { RequireSetupComplete } from "@/components/layout/RequireSetupComplete";
import { RequireSetupIncomplete } from "@/components/layout/RequireSetupIncomplete";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { getDashboardEntryPath } from "@/lib/business";
import { useAuthStore } from "@/store/auth";

const LandingPage = lazy(() => import("@/pages/landing").then((module) => ({ default: module.LandingPage })));
const Login = lazy(() => import("@/pages/auth/Login").then((module) => ({ default: module.Login })));
const BusinessSetupWizard = lazy(() =>
  import("@/pages/dashboard/BusinessSetupWizard").then((module) => ({ default: module.BusinessSetupWizard }))
);
const DashboardHome = lazy(() =>
  import("@/pages/dashboard/DashboardHome").then((module) => ({ default: module.DashboardHome }))
);
const CalendarPage = lazy(() =>
  import("@/pages/dashboard/CalendarPage").then((module) => ({ default: module.CalendarPage }))
);
const ServicesPage = lazy(() =>
  import("@/pages/dashboard/ServicesPage").then((module) => ({ default: module.ServicesPage }))
);
const StaffPage = lazy(() => import("@/pages/dashboard/StaffPage").then((module) => ({ default: module.StaffPage })));
const ClientsPage = lazy(() =>
  import("@/pages/dashboard/ClientsPage").then((module) => ({ default: module.ClientsPage }))
);
const ClientProfilePage = lazy(() =>
  import("@/pages/dashboard/ClientProfilePage").then((module) => ({ default: module.ClientProfilePage }))
);
const SettingsPage = lazy(() =>
  import("@/pages/dashboard/SettingsPage").then((module) => ({ default: module.SettingsPage }))
);
const BookingPage = lazy(() => import("@/pages/booking/BookingPage").then((module) => ({ default: module.BookingPage })));

export const App = (): JSX.Element => {
  const location = useLocation();
  const business = useAuthStore((state) => state.business);
  const isLoginRoute = location.pathname === "/login";

  return (
    <div className="min-h-screen">
      <OfflineBanner />
      {isLoginRoute ? <LanguageToggle /> : null}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/:slug" element={<BookingPage />} />
        <Route
          path="/dashboard/setup"
          element={
            <ProtectedRoute>
              <RequireSetupIncomplete>
                <BusinessSetupWizard />
              </RequireSetupIncomplete>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <RequireSetupComplete>
                <DashboardShell />
              </RequireSetupComplete>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard/home" replace />} />
          <Route path="home" element={<DashboardHome />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="staff" element={<StaffPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="clients/:clientId" element={<ClientProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to={business ? getDashboardEntryPath(business) : "/"} replace />} />
      </Routes>
    </div>
  );
};
