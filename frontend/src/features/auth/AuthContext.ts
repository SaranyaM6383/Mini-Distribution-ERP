import { createContext, useContext } from "react";

export type AdminSession = {
  email: string;
  role: "Admin";
  expiresAtUtc: string;
};

export type AuthContextValue = {
  status: "checking" | "authenticated" | "unauthenticated";
  user: AdminSession | null;
  notice: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuth must be used within AuthProvider.");

  return context;
}
