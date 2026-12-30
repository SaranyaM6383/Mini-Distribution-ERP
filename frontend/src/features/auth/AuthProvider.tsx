import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  api,
  clearCsrfToken,
  initializeCsrfToken,
} from "../../services/api";
import { AuthContext } from "./AuthContext";
import type { AdminSession, AuthContextValue } from "./AuthContext";

const UNAUTHORIZED_EVENT = "minierp:unauthorized";

function parseAdminSession(value: unknown): AdminSession {
  if (typeof value !== "object" || value === null)
    throw new Error("The server returned an invalid session.");

  const session = value as Record<string, unknown>;
  if (
    typeof session.email !== "string" ||
    session.role !== "Admin" ||
    typeof session.expiresAtUtc !== "string" ||
    !Number.isFinite(Date.parse(session.expiresAtUtc))
  ) {
    throw new Error("The server returned an invalid session.");
  }

  return {
    email: session.email,
    role: "Admin",
    expiresAtUtc: session.expiresAtUtc,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] =
    useState<AuthContextValue["status"]>("checking");
  const [user, setUser] = useState<AdminSession | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const expiresIn = Date.parse(user.expiresAtUtc) - Date.now();
    const timer = window.setTimeout(() => {
      clearCsrfToken();
      setUser(null);
      setStatus("unauthenticated");
    }, Math.max(0, expiresIn));

    return () => window.clearTimeout(timer);
  }, [user]);

  useEffect(() => {
    let active = true;
    const handleUnauthorized = () => {
      clearCsrfToken();
      setUser(null);
      setStatus("unauthenticated");
      setNotice("Your administrator session expired. Sign in again.");
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);

    void (async () => {
      try {
        await initializeCsrfToken();
        const currentUser = parseAdminSession(
          await api<unknown>("Auth/me")
        );
        if (active) {
          setUser(currentUser);
          setStatus("authenticated");
          setNotice(null);
        }
      } catch (error) {
        if (active) {
          setUser(null);
          setStatus("unauthenticated");
          const expectedUnauthorized =
            error instanceof Error &&
            /^Request failed \(401\)/.test(error.message);
          setNotice(
            expectedUnauthorized
              ? null
              : "Unable to reach the API. Check that the backend is running."
          );
        }
      }
    })();

    return () => {
      active = false;
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const currentUser = parseAdminSession(
      await api<unknown>("Auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      })
    );
    clearCsrfToken();
    setUser(currentUser);
    setStatus("authenticated");
    setNotice(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api<void>("Auth/logout", { method: "POST" });
    } finally {
      clearCsrfToken();
      setUser(null);
      setStatus("unauthenticated");
      setNotice(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ status, user, notice, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
