import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const STORAGE_KEY = "curator_key";

interface AuthContextValue {
  isCurator: boolean;
  login: (key: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  isCurator: false,
  login: async () => ({ success: false }),
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isCurator, setIsCurator] = useState(false);

  const applyKey = useCallback((key: string) => {
    setAuthTokenGetter(() => key);
    setIsCurator(true);
  }, []);

  const clearKey = useCallback(() => {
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
          applyKey(stored);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY);
      });
  }, [applyKey]);

  const login = useCallback(
    async (key: string): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key }),
        });
        if (!res.ok) return { success: false, error: "Server error. Please try again." };
        const data = (await res.json()) as { valid: boolean };
        if (data.valid) {
          localStorage.setItem(STORAGE_KEY, key);
          applyKey(key);
          return { success: true };
        }
        return { success: false, error: "Incorrect key. Please try again." };
      } catch {
        return { success: false, error: "Network error. Please try again." };
      }
    },
    [applyKey],
  );

  const logout = useCallback(() => {
    clearKey();
  }, [clearKey]);

  return (
    <AuthContext.Provider value={{ isCurator, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
