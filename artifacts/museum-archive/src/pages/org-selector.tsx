import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Building2, ArrowRight, Plus, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import logoImage from "@assets/Crypto_ARTKIVELOGO3_1774808059158.png";

interface OrgItem {
  id: number;
  slug: string;
  name: string;
  logoUrl: string | null;
}

export default function OrgSelector() {
  const [orgs, setOrgs] = useState<OrgItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/orgs")
      .then((r) => r.json() as Promise<{ orgs: OrgItem[] }>)
      .then((data) => { setOrgs(data.orgs); setLoading(false); })
      .catch(() => { setError("Failed to load organisations"); setLoading(false); });
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
      <div className="absolute top-6 left-6">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </Link>
      </div>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-6 w-full max-w-lg"
      >
        <img
          src={logoImage}
          alt="CryptoArtkive"
          className="w-48 h-auto object-contain"
          style={{ filter: "drop-shadow(0 0 18px rgba(212,175,55,0.5))" }}
        />

        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Select Your Institution
          </h1>
          <p className="mt-2 text-muted-foreground text-sm">
            Choose an organisation to enter its archive
          </p>
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-muted-foreground text-sm animate-pulse">
            <span>Loading organisations…</span>
          </div>
        )}

        {error && (
          <p className="text-destructive text-sm text-center">{error}</p>
        )}

        {!loading && !error && orgs.length === 0 && (
          <p className="text-muted-foreground text-sm text-center">
            No organisations found. Create one to get started.
          </p>
        )}

        {!loading && !error && orgs.length > 0 && (
          <div className="w-full flex flex-col gap-3">
            {orgs.map((org, i) => (
              <motion.div
                key={org.id}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07 }}
              >
                <Link
                  href={`/${org.slug}/dashboard`}
                  className="flex items-center justify-between w-full px-5 py-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 group"
                >
                  <div className="flex items-center gap-4">
                    {org.logoUrl ? (
                      <img
                        src={org.logoUrl}
                        alt={org.name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-primary" />
                      </div>
                    )}
                    <div className="text-left">
                      <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {org.name}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">{org.slug}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-4 border-t border-border/40 pt-4 w-full flex justify-center">
          <Link
            href="/admin"
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add new organisation
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
