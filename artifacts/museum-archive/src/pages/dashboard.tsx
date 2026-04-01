import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useOrg } from "../contexts/org-context";
import { motion } from "framer-motion";
import {
  Archive,
  Coins,
  ArrowRightLeft,
  ShieldCheck,
  Clock,
  Fingerprint,
  TrendingUp,
  Loader2,
  AlertTriangle,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface DashboardStats {
  artifacts: {
    total: number;
    public: number;
    minted: number;
    onLoan: number;
    unminted: number;
  };
  provenance: { totalEvents: number };
  loans: { total: number; active: number; concluded: number };
  fundraising: { campaigns: number; editionsSold: number; purchases: number };
  classificationBreakdown: Array<{ classification: string; count: number }>;
  recentProvenance: Array<{
    id: number;
    eventType: string;
    description: string;
    createdAt: string;
    artifactId: number;
    artifactTitle: string;
  }>;
}

const EVENT_COLORS: Record<string, string> = {
  ARCHIVED: "text-blue-400 bg-blue-400/10",
  MINTED: "text-green-400 bg-green-400/10",
  TRANSFERRED: "text-purple-400 bg-purple-400/10",
  LOAN_INITIATED: "text-amber-400 bg-amber-400/10",
  LOAN_CONCLUDED: "text-emerald-400 bg-emerald-400/10",
  METADATA_UPDATED: "text-cyan-400 bg-cyan-400/10",
  NOTE: "text-gray-400 bg-gray-400/10",
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
  index,
  href,
}: {
  label: string;
  value: number | string;
  icon: typeof Archive;
  accent: string;
  index: number;
  href?: string;
}) {
  const content = (
    <motion.div
      custom={index}
      initial="hidden"
      animate="visible"
      variants={fadeUp}
      className={`relative overflow-hidden rounded-2xl border border-border/50 bg-white/[0.02] p-6 ${href ? "hover:bg-white/[0.04] hover:border-primary/20 transition-all cursor-pointer" : ""}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-3xl font-bold tracking-tight">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );

  if (href) return <Link href={href}>{content}</Link>;
  return content;
}

function ClassificationBar({ data }: { data: Array<{ classification: string; count: number }> }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const colors = [
    "bg-primary",
    "bg-blue-500",
    "bg-emerald-500",
    "bg-purple-500",
    "bg-rose-500",
    "bg-cyan-500",
  ];

  return (
    <div className="space-y-4">
      <div className="flex rounded-full overflow-hidden h-3 bg-white/5">
        {data.map((d, i) => (
          <div
            key={d.classification}
            className={`${colors[i % colors.length]} transition-all duration-500`}
            style={{ width: `${(d.count / total) * 100}%` }}
            title={`${d.classification}: ${d.count}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {data.map((d, i) => (
          <div key={d.classification} className="flex items-center gap-2 text-sm">
            <div className={`w-3 h-3 rounded-full ${colors[i % colors.length]}`} />
            <span className="text-muted-foreground">{d.classification}</span>
            <span className="font-medium">{d.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function Dashboard() {
  const { orgSlug } = useOrg();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setStats(null);
    fetch(`${BASE}/api/stats/dashboard`, {
      headers: orgSlug ? { "x-org-slug": orgSlug } : {},
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setStats(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orgSlug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-muted-foreground">
        <AlertTriangle className="w-10 h-10 mb-4 text-destructive" />
        <p>Failed to load dashboard data</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">
          Real-time overview of the CryptoArtkive registry.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Artifacts Registered"
          value={stats.artifacts.public}
          icon={Archive}
          accent="bg-primary/10 text-primary"
          index={0}
          href="/collection"
        />
        <StatCard
          label="Tokens Minted"
          value={stats.artifacts.minted}
          icon={Coins}
          accent="bg-green-500/10 text-green-400"
          index={1}
        />
        <StatCard
          label="Active Loans"
          value={stats.loans.active}
          icon={ArrowRightLeft}
          accent="bg-amber-500/10 text-amber-400"
          index={2}
          href="/loans"
        />
        <StatCard
          label="Provenance Events"
          value={stats.provenance.totalEvents}
          icon={Fingerprint}
          accent="bg-blue-500/10 text-blue-400"
          index={3}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Awaiting Mint"
          value={stats.artifacts.unminted}
          icon={Clock}
          accent="bg-orange-500/10 text-orange-400"
          index={4}
        />
        <StatCard
          label="On Loan"
          value={stats.artifacts.onLoan}
          icon={ArrowRightLeft}
          accent="bg-purple-500/10 text-purple-400"
          index={5}
        />
        <StatCard
          label="Fundraiser Campaigns"
          value={stats.fundraising.campaigns}
          icon={TrendingUp}
          accent="bg-cyan-500/10 text-cyan-400"
          index={6}
          href="/fundraising"
        />
        <StatCard
          label="Editions Sold"
          value={stats.fundraising.editionsSold}
          icon={ShieldCheck}
          accent="bg-emerald-500/10 text-emerald-400"
          index={7}
          href="/store"
        />
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="lg:col-span-2 rounded-2xl border border-border/50 bg-white/[0.02] p-6"
        >
          <h2 className="text-lg font-semibold mb-5">Collection Breakdown</h2>
          {stats.classificationBreakdown.length > 0 ? (
            <ClassificationBar data={stats.classificationBreakdown} />
          ) : (
            <p className="text-sm text-muted-foreground">No classification data yet.</p>
          )}

          <div className="mt-6 pt-6 border-t border-border/50 grid grid-cols-2 gap-4">
            <div>
              <p className="text-2xl font-bold">{stats.loans.total}</p>
              <p className="text-xs text-muted-foreground">Total Loans</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.loans.concluded}</p>
              <p className="text-xs text-muted-foreground">Concluded</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="lg:col-span-3 rounded-2xl border border-border/50 bg-white/[0.02] p-6"
        >
          <h2 className="text-lg font-semibold mb-5">Recent Provenance Activity</h2>
          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-2">
            {stats.recentProvenance.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No provenance events recorded yet.</p>
            )}
            {stats.recentProvenance.map((event) => {
              const colorClass = EVENT_COLORS[event.eventType] ?? EVENT_COLORS.NOTE;
              return (
                <Link
                  key={event.id}
                  href={`/artifact/${event.artifactId}`}
                  className="block"
                >
                  <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-white/[0.03] transition-colors cursor-pointer group">
                    <span
                      className={`shrink-0 mt-0.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${colorClass}`}
                    >
                      {event.eventType.replace(/_/g, " ")}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">
                        <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                          {event.artifactTitle}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {event.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground mt-1">
                      {formatDate(event.createdAt)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
