import type { ReactElement } from "react";
import { Navigate } from "react-router-dom";
import { isBusinessSetupComplete } from "@/lib/business";
import { useAuthStore } from "@/store/auth";

interface RequireSetupIncompleteProps {
  children: ReactElement;
}

export const RequireSetupIncomplete = ({ children }: RequireSetupIncompleteProps): JSX.Element => {
  const business = useAuthStore((state) => state.business);

  if (isBusinessSetupComplete(business)) {
    return <Navigate to="/dashboard/home" replace />;
  }

  return children;
};
