import type { AuthenticatedBusiness } from "@mawid/shared";
import { create } from "zustand";

interface AuthState {
  token: string | null;
  business: AuthenticatedBusiness | null;
  isAuthenticated: boolean;
  setAuth: (token: string, business: AuthenticatedBusiness) => void;
  setBusiness: (business: AuthenticatedBusiness) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  business: null,
  isAuthenticated: false,
  setAuth: (token: string, business: AuthenticatedBusiness): void => {
    set({
      token,
      business,
      isAuthenticated: true
    });
  },
  setBusiness: (business: AuthenticatedBusiness): void => {
    set((state) => ({
      ...state,
      business
    }));
  },
  clearAuth: (): void => {
    set({
      token: null,
      business: null,
      isAuthenticated: false
    });
  }
}));
