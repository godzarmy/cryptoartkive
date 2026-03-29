import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const STORAGE_KEY = "curator_role";
const TOKEN_KEY = "curator_key";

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

async function verifyCuratorKey(key: string): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { valid?: boolean };
    return data.valid === true;
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isCurator, setIsCurator] = useState(false);
  const tokenRef = useRef<string | null>(null);
  const [curatorToken, setCuratorToken] = useState<string | null>(null);

  useEffect(() => {
    const storedRole = localStorage.getItem(STORAGE_KEY);
    const storedKey = localStorage.getItem(TOKEN_KEY);
    if (storedRole !== "curator" || !storedKey) return;
    verifyCuratorKey(storedKey).then((valid) => {
      if (valid) {
        tokenRef.current = storedKey;
        setCuratorToken(storedKey);
        setAuthTokenGetter(() => tokenRef.current!);
        setIsCurator(true);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(TOKEN_KEY);
      }
    });
  }, []);

  const setRole = useCallback(async (role: "curator" | "public") => {
    if (role === "curator") {
      const storedKey = localStorage.getItem(TOKEN_KEY);
      if (storedKey) {
        const valid = await verifyCuratorKey(storedKey);
        if (valid) {
          tokenRef.current = storedKey;
          setCuratorToken(storedKey);
          setAuthTokenGetter(() => tokenRef.current!);
          setIsCurator(true);
          localStorage.setItem(STORAGE_KEY, "curator");
          return;
        }
      }
      const key = window.prompt("Enter curator API key:");
      if (!key) return;
      const valid = await verifyCuratorKey(key);
      if (valid) {
        tokenRef.current = key;
        setCuratorToken(key);
        setAuthTokenGetter(() => tokenRef.current!);
        setIsCurator(true);
        localStorage.setItem(STORAGE_KEY, "curator");
        localStorage.setItem(TOKEN_KEY, key);
      } else {
        window.alert("Invalid curator key.");
      }
    } else {
      tokenRef.current = null;
      setCuratorToken(null);
      setAuthTokenGetter(null);
      setIsCurator(false);
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TOKEN_KEY);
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
