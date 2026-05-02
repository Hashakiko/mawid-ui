import type { ReactElement } from "react";
import { Navigate } from "react-router-dom";
import { getDashboardEntryPath, isBusinessSetupComplete } from "@/lib/business";
import { useAuthStore } from "@/store/auth";

interface RequireSetupCompleteProps {
  children: ReactElement;
}

export const RequireSetupComplete = ({ children }: RequireSetupCompleteProps): JSX.Element => {
  const business = useAuthStore((state) => state.business);

  if (!isBusinessSetupComplete(business)) {
    return <Navigate to={getDashboardEntryPath(business)} replace />;
  }

  return children;
};
