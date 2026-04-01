import { createContext, useContext, useEffect, useState, useRef } from "react";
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

export function OrgProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [org, setOrg] = useState<OrgInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const slugRef = useRef(slug);

  // Set the getter synchronously during render so all child API calls include the header
  slugRef.current = slug;
  if (!slugRef.current) {
    setOrgSlugGetter(null);
  } else {
    setOrgSlugGetter(() => slugRef.current);
  }

  useEffect(() => {
    return () => { setOrgSlugGetter(null); };
  }, []);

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
