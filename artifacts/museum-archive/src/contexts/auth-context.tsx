import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const STORAGE_KEY = "curator_role";

interface AuthContextValue {
  isCurator: boolean;
  curatorToken: string | null;
  setRole: (role: "curator" | "public") => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  isCurator: false,
  curatorToken: null,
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
  const tokenRef = useRef<string | null>(null);
  const [curatorToken, setCuratorToken] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== "curator") return;
    fetchCuratorToken().then((token) => {
      if (token) {
        tokenRef.current = token;
        setCuratorToken(token);
        setAuthTokenGetter(() => tokenRef.current!);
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
        tokenRef.current = token;
        setCuratorToken(token);
        setAuthTokenGetter(() => tokenRef.current!);
        setIsCurator(true);
        localStorage.setItem(STORAGE_KEY, "curator");
      }
    } else {
      tokenRef.current = null;
      setCuratorToken(null);
      setAuthTokenGetter(null);
      setIsCurator(false);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ isCurator, curatorToken, setRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
