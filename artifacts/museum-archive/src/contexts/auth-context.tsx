import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

// Module-level counter so each AuthProvider instance can detect whether it
// is still the "current" provider before clearing the shared getter on unmount.
let _activeAuthToken = 0;

function storageKeys(orgSlug?: string) {
  const suffix = orgSlug ? `_${orgSlug}` : "";
  return {
    role: `curator_role${suffix}`,
    token: `curator_key${suffix}`,
  };
}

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

async function verifyCuratorKey(key: string, orgSlug?: string): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, ...(orgSlug ? { orgSlug } : {}) }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { valid?: boolean };
    return data.valid === true;
  } catch {
    return false;
  }
}

export function AuthProvider({
  children,
  orgSlug,
}: {
  children: React.ReactNode;
  orgSlug?: string;
}) {
  const { role: STORAGE_KEY, token: TOKEN_KEY } = storageKeys(orgSlug);
  const [isCurator, setIsCurator] = useState(false);
  const tokenRef = useRef<string | null>(null);
  const instanceAuthToken = useRef(++_activeAuthToken);
  const [curatorToken, setCuratorToken] = useState<string | null>(null);

  useEffect(() => {
    const myToken = instanceAuthToken.current;
    const storedRole = localStorage.getItem(STORAGE_KEY);
    const storedKey = localStorage.getItem(TOKEN_KEY);
    if (storedRole === "curator" && storedKey) {
      verifyCuratorKey(storedKey, orgSlug).then((valid) => {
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
    }
    // On unmount: only clear the shared getter if we are still the active provider.
    return () => {
      if (_activeAuthToken === myToken) {
        tokenRef.current = null;
        setAuthTokenGetter(null);
        _activeAuthToken = 0;
      }
    };
    // orgSlug is stable for the lifetime of this provider instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setRole = useCallback(async (role: "curator" | "public") => {
    if (role === "curator") {
      const storedKey = localStorage.getItem(TOKEN_KEY);
      if (storedKey) {
        const valid = await verifyCuratorKey(storedKey, orgSlug);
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
      const valid = await verifyCuratorKey(key, orgSlug);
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [STORAGE_KEY, TOKEN_KEY]);

  return (
    <AuthContext.Provider value={{ isCurator, curatorToken, setRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
