import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const STORAGE_KEY = "curator_token";

interface AuthContextValue {
  isCurator: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  isCurator: false,
  login: async () => ({ success: false }),
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isCurator, setIsCurator] = useState(false);

  const applyToken = useCallback((token: string) => {
    setAuthTokenGetter(() => token);
    setIsCurator(true);
  }, []);

  const clearToken = useCallback(() => {
    setAuthTokenGetter(null);
    setIsCurator(false);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: stored }),
    })
      .then((r) => r.json())
      .then((data: { valid: boolean }) => {
        if (data.valid) {
          applyToken(stored);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY);
      });
  }, [applyToken]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) return { success: false, error: "Server error. Please try again." };
        const data = (await res.json()) as { success: boolean; token?: string; error?: string };
        if (data.success && data.token) {
          localStorage.setItem(STORAGE_KEY, data.token);
          applyToken(data.token);
          return { success: true };
        }
        return { success: false, error: data.error ?? "Invalid email or password." };
      } catch {
        return { success: false, error: "Network error. Please try again." };
      }
    },
    [applyToken],
  );

  const logout = useCallback(() => {
    clearToken();
  }, [clearToken]);

  return (
    <AuthContext.Provider value={{ isCurator, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
