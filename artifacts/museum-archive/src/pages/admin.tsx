import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { Building2, ArrowLeft, Save, Eye, EyeOff, Users, CheckCircle, XCircle, Clock, RefreshCw, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface PartnerApp {
  id: number;
  orgName: string;
  orgType: string;
  website: string | null;
  contactName: string;
  contactTitle: string | null;
  contactEmail: string;
  contactPhone: string | null;
  description: string;
  collectionSize: string | null;
  status: "pending" | "approved" | "rejected";
  adminNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

const STATUS_STYLES: Record<string, { cls: string; icon: React.ElementType; label: string }> = {
  pending:  { cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",  icon: Clock,        label: "Pending" },
  approved: { cls: "bg-green-500/10 text-green-400 border-green-500/20",    icon: CheckCircle,  label: "Approved" },
  rejected: { cls: "bg-red-500/10 text-red-400 border-red-500/20",          icon: XCircle,      label: "Rejected" },
};

function ApplicationCard({
  app,
  adminKey,
  onRefresh,
}: {
  app: PartnerApp;
  adminKey: string;
  onRefresh: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const statusInfo = STATUS_STYLES[app.status] ?? STATUS_STYLES["pending"]!;
  const StatusIcon = statusInfo.icon;

  const act = async (action: "approve" | "reject") => {
    setActing(true);
    setError(null);
    try {
      const res = await fetch(`/api/partner/applications/${app.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Curator-Key": adminKey },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(d.error ?? `HTTP ${res.status}`);
      }
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="border border-border/50 rounded-xl overflow-hidden bg-white/[0.02]">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-white/[0.03] transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-semibold text-sm truncate">{app.orgName}</span>
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusInfo.cls}`}>
              <StatusIcon className="w-3 h-3" />
              {statusInfo.label}
            </span>
            <span className="text-xs text-muted-foreground capitalize">{app.orgType}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {app.contactName} · {app.contactEmail} · {new Date(app.createdAt).toLocaleDateString()}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4 border-t border-border/30 pt-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                {app.contactTitle && (
                  <div><span className="text-muted-foreground text-xs">Title</span><p className="mt-0.5">{app.contactTitle}</p></div>
                )}
                {app.contactPhone && (
                  <div><span className="text-muted-foreground text-xs">Phone</span><p className="mt-0.5">{app.contactPhone}</p></div>
                )}
                {app.collectionSize && (
                  <div><span className="text-muted-foreground text-xs">Collection Size</span><p className="mt-0.5">{app.collectionSize}</p></div>
                )}
                {app.website && (
                  <div>
                    <span className="text-muted-foreground text-xs">Website</span>
                    <a href={app.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline mt-0.5 text-sm">
                      {app.website} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              <div>
                <span className="text-muted-foreground text-xs">About the Collection</span>
                <p className="mt-1 text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{app.description}</p>
              </div>

              {app.status === "pending" && (
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => act("approve")}
                    disabled={acting}
                    className="flex items-center gap-2 px-5 py-2 rounded-lg bg-green-600 hover:bg-green-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    {acting ? "Processing…" : "Approve & Send Invite"}
                  </button>
                  <button
                    onClick={() => act("reject")}
                    disabled={acting}
                    className="flex items-center gap-2 px-5 py-2 rounded-lg bg-red-900/40 hover:bg-red-900/60 border border-red-800/40 text-red-400 text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </div>
              )}

              {error && (
                <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{error}</p>
              )}

              {app.status !== "pending" && app.reviewedAt && (
                <p className="text-xs text-muted-foreground">
                  {app.status === "approved" ? "Approved" : "Rejected"} on {new Date(app.reviewedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Admin() {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<"org" | "applications">("applications");

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [curatorKey, setCuratorKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [showAdminKey, setShowAdminKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [applications, setApplications] = useState<PartnerApp[] | null>(null);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appsError, setAppsError] = useState<string | null>(null);

  const fetchApplications = useCallback(async (key: string) => {
    if (!key) return;
    setAppsLoading(true);
    setAppsError(null);
    try {
      const res = await fetch("/api/partner/applications", {
        headers: { "X-Curator-Key": key },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { applications: PartnerApp[] };
      setApplications(data.applications);
    } catch (err: unknown) {
      setAppsError(err instanceof Error ? err.message : "Failed to load applications");
    } finally {
      setAppsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "applications" && adminKey.length > 8) {
      fetchApplications(adminKey);
    }
  }, [tab, adminKey, fetchApplications]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/orgs", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Curator-Key": adminKey },
        body: JSON.stringify({
          slug: slug.trim(),
          name: name.trim(),
          logoUrl: logoUrl.trim() || undefined,
          curatorKey: curatorKey.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      setLocation(`/${slug.trim()}/dashboard`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create organisation");
    } finally {
      setLoading(false);
    }
  };

  const pending = applications?.filter((a) => a.status === "pending") ?? [];
  const reviewed = applications?.filter((a) => a.status !== "pending") ?? [];

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-2xl mx-auto"
      >
        <div className="flex items-center gap-3 mb-8">
          <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-2xl font-serif font-semibold">Admin Panel</h1>
        </div>

        <div className="mb-6 border border-border/40 rounded-xl p-4 bg-white/[0.02] space-y-3">
          <label className="text-sm font-medium text-muted-foreground">Admin Key</label>
          <div className="relative">
            <input
              type={showAdminKey ? "text" : "password"}
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Platform admin key"
              className="w-full rounded-lg border border-border bg-black/20 px-4 py-2.5 pr-10 text-sm font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => setShowAdminKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showAdminKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex gap-1 mb-6 border border-border/40 rounded-xl p-1 bg-white/[0.01]">
          {([
            { key: "applications", label: "Partnership Applications", icon: Users },
            { key: "org", label: "Create Organisation", icon: Building2 },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                tab === key ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {key === "applications" && pending.length > 0 && (
                <span className="bg-yellow-500 text-black text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {pending.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {tab === "applications" && (
            <motion.div key="apps" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {!adminKey ? (
                <p className="text-sm text-muted-foreground text-center py-12">Enter your admin key above to view applications.</p>
              ) : appsLoading ? (
                <div className="text-center py-12 text-muted-foreground text-sm">Loading…</div>
              ) : appsError ? (
                <div className="text-center py-12">
                  <p className="text-red-400 text-sm mb-3">{appsError}</p>
                  <button onClick={() => fetchApplications(adminKey)} className="text-xs text-primary hover:underline flex items-center gap-1 mx-auto">
                    <RefreshCw className="w-3 h-3" /> Retry
                  </button>
                </div>
              ) : applications?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-12">No partnership applications yet.</p>
              ) : (
                <div className="space-y-6">
                  {pending.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold tracking-wider uppercase text-yellow-400">
                          Pending Review ({pending.length})
                        </h2>
                        <button onClick={() => fetchApplications(adminKey)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                          <RefreshCw className="w-3 h-3" /> Refresh
                        </button>
                      </div>
                      {pending.map((app) => (
                        <ApplicationCard key={app.id} app={app} adminKey={adminKey} onRefresh={() => fetchApplications(adminKey)} />
                      ))}
                    </div>
                  )}
                  {reviewed.length > 0 && (
                    <div className="space-y-3">
                      <h2 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                        Reviewed ({reviewed.length})
                      </h2>
                      {reviewed.map((app) => (
                        <ApplicationCard key={app.id} app={app} adminKey={adminKey} onRefresh={() => fetchApplications(adminKey)} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {tab === "org" && (
            <motion.div key="create-org" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                    placeholder="e.g. metropolitan-museum"
                    required
                    className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <p className="text-xs text-muted-foreground">Lowercase letters, numbers, hyphens only. Used in URLs.</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Organisation Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. The Metropolitan Museum of Art"
                    required
                    className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Logo URL (optional)</label>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://…"
                    className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">Curator API Key (SHA-256 hash)</label>
                  <div className="relative">
                    <input
                      type={showKey ? "text" : "password"}
                      value={curatorKey}
                      onChange={(e) => setCuratorKey(e.target.value)}
                      placeholder="64-character hex hash"
                      required
                      className="w-full rounded-lg border border-border bg-card px-4 py-2.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive rounded-lg bg-destructive/10 px-4 py-2.5 border border-destructive/20">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center gap-2 w-full rounded-lg bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-all"
                >
                  <Save className="w-4 h-4" />
                  {loading ? "Creating…" : "Create Organisation"}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
