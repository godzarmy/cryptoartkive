import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const STORAGE_KEY = "curator_role";

interface AuthContextValue {
  isCurator: boolean;
  setRole: (role: "curator" | "public") => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  isCurator: false,
  setRole: async () => {},
});

async function fetchCuratorToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/curator-token", { method: "POST" });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: string };
    return data.token ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isCurator, setIsCurator] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== "curator") return;
    fetchCuratorToken().then((token) => {
      if (token) {
        setAuthTokenGetter(() => token);
        setIsCurator(true);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    });
  }, []);

  const setRole = useCallback(async (role: "curator" | "public") => {
    if (role === "curator") {
      const token = await fetchCuratorToken();
      if (token) {
        setAuthTokenGetter(() => token);
        setIsCurator(true);
        localStorage.setItem(STORAGE_KEY, "curator");
      }
    } else {
      setAuthTokenGetter(null);
      setIsCurator(false);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ isCurator, setRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
