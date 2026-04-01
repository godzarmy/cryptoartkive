import { createContext, useContext, useEffect, useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { setOrgSlugGetter } from "@workspace/api-client-react";

export interface OrgInfo {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
}

interface OrgContextValue {
  orgSlug: string;
  org: OrgInfo | null;
  isLoading: boolean;
  error: string | null;
}

const OrgContext = createContext<OrgContextValue>({
  orgSlug: "",
  org: null,
  isLoading: true,
  error: null,
});

// Module-level counter so each OrgProvider instance gets a unique token.
// The active getter is only cleared on unmount if our token is still current.
let _activeToken = 0;

export function OrgProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [org, setOrg] = useState<OrgInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const slugRef = useRef(slug);
  // Each instance owns a unique token; cleanup only fires if we're still active.
  const tokenRef = useRef(0);

  // ── Synchronous getter registration ────────────────────────────────────────
  // Runs during render so every child API call (including initial React Query
  // fetches) already has the correct X-Org-Slug header.  We use a ref so the
  // getter always reads the latest slug without needing to re-register.
  slugRef.current = slug;
  if (!tokenRef.current) {
    // First render of this instance: claim a new token and register getter.
    tokenRef.current = ++_activeToken;
  }
  setOrgSlugGetter(() => slugRef.current);

  // ── Cleanup: only clear the getter if we are still the active provider ─────
  useEffect(() => {
    const myToken = tokenRef.current;
    return () => {
      if (_activeToken === myToken) {
        setOrgSlugGetter(null);
        _activeToken = 0;
      }
    };
  }, []);

  // ── Clear React Query cache when the org changes ───────────────────────────
  // Prevents org A's cached data from appearing momentarily under org B.
  // Must live in an effect — calling queryClient.clear() during render
  // triggers observer notifications and can produce React warnings.
  const prevSlugRef = useRef<string | null>(null);
  const prevSlug = prevSlugRef.current;
  prevSlugRef.current = slug;
  useEffect(() => {
    if (prevSlug !== null && prevSlug !== slug) {
      queryClient.clear();
    }
  // Run only when slug actually changes; prevSlug captured from render closure
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // ── Fetch org metadata ─────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fetch(`/api/orgs/${slug}`)
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "Unknown error");
          throw new Error(text || `HTTP ${res.status}`);
        }
        return res.json() as Promise<OrgInfo>;
      })
      .then((data) => {
        if (!cancelled) {
          setOrg(data);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load organisation");
          setIsLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [slug]);

  return (
    <OrgContext.Provider value={{ orgSlug: slug, org, isLoading, error }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  return useContext(OrgContext);
}
