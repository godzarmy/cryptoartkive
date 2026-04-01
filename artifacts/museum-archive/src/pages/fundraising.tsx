import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useState } from "react";
import { PlusCircle, Layers, TrendingUp, CheckCircle2, Link as LinkIcon, Loader2, XCircle, Lock } from "lucide-react";
import { useListFundraisers } from "@workspace/api-client-react";
import type { FundraiserCampaign } from "@workspace/api-client-react";
import { useAuth } from "../contexts/auth-context";
import { useOrg } from "../contexts/org-context";
import { ServiceFeeApproval } from "@/components/ServiceFeeApproval";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    active: { label: "Active", cls: "bg-green-500/10 text-green-400 border-green-500/20" },
    paused: { label: "Paused", cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" },
    sold_out: { label: "Sold Out", cls: "bg-primary/10 text-primary border-primary/20" },
    cancelled: { label: "Cancelled", cls: "bg-red-500/10 text-red-400 border-red-500/20" },
  };
  const cfg = map[status] ?? { label: status, cls: "bg-muted text-muted-foreground border-border" };
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function CampaignCard({ campaign, curatorToken, onRefresh }: {
  campaign: FundraiserCampaign;
  curatorToken: string | null;
  onRefresh: () => void;
}) {
  const { orgSlug } = useOrg();
  const [registerState, setRegisterState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [showFeeApproval, setShowFeeApproval] = useState(false);

  const pct = campaign.editionSize > 0
    ? Math.round((campaign.soldCount / campaign.editionSize) * 100)
    : 0;

  const imageUrl = campaign.imageCid
    ? `https://gateway.pinata.cloud/ipfs/${campaign.imageCid}`
    : campaign.imageUrl;

  const isOnchain = campaign.contractCampaignId != null;

  async function handleRegisterOnchain() {
    setRegisterState("loading");
    setRegisterError(null);
    try {
      const res = await fetch(`/api/fundraisers/${campaign.id}/register-onchain`, {
        method: "POST",
        headers: {
          ...(curatorToken ? { Authorization: `Bearer ${curatorToken}` } : {}),
          ...(orgSlug ? { "x-org-slug": orgSlug } : {}),
        },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to register on-chain");
      }
      setRegisterState("done");
      onRefresh();
    } catch (err) {
      setRegisterError(err instanceof Error ? err.message : "Unknown error");
      setRegisterState("error");
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-background/40 border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-all"
    >
      {imageUrl ? (
        <div className="h-40 overflow-hidden">
          <img src={imageUrl} alt={campaign.title} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="h-40 bg-primary/5 flex items-center justify-center">
          <Layers className="w-10 h-10 text-primary/30" />
        </div>
      )}

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm leading-tight line-clamp-2">{campaign.title}</h3>
          <StatusBadge status={campaign.status} />
        </div>

        {campaign.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{campaign.description}</p>
        )}

        {/* On-chain status */}
        {isOnchain ? (
          <div className="flex items-center gap-1.5 text-xs text-green-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>On-chain (campaign #{campaign.contractCampaignId})</span>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-yellow-500">
              <LinkIcon className="w-3.5 h-3.5" />
              <span>Not yet registered on-chain</span>
            </div>

            {!showFeeApproval ? (
              <button
                onClick={() => setShowFeeApproval(true)}
                disabled={registerState === "loading" || registerState === "done"}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-medium hover:bg-primary/20 transition-all disabled:opacity-50"
              >
                {registerState === "loading" ? (
                  <><Loader2 className="w-3 h-3 animate-spin" /> Registering...</>
                ) : registerState === "done" ? (
                  <><CheckCircle2 className="w-3 h-3" /> Registered!</>
                ) : (
                  <><LinkIcon className="w-3 h-3" /> Register on-chain</>
                )}
              </button>
            ) : (
              <ServiceFeeApproval
                actionLabel="Register Campaign On-Chain"
                onApproved={() => {
                  setShowFeeApproval(false);
                  handleRegisterOnchain();
                }}
                onError={(msg) => setRegisterError(msg)}
                parentBusy={registerState === "loading"}
              />
            )}

            {registerState === "error" && registerError && (
              <p className="text-xs text-red-400 flex items-center gap-1">
                <XCircle className="w-3 h-3" /> {registerError}
              </p>
            )}
          </div>
        )}

        {/* Progress bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{campaign.soldCount} sold</span>
            <span>{campaign.remainingCount} remaining</span>
          </div>
          <div className="h-1.5 bg-border rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="text-xs text-muted-foreground text-right">{pct}% of {campaign.editionSize} editions</div>
        </div>

        {/* Prices */}
        <div className="flex gap-4 text-xs">
          {campaign.priceUsd && (
            <div>
              <span className="text-muted-foreground">USD </span>
              <span className="font-semibold text-foreground">${campaign.priceUsd}</span>
            </div>
          )}
          {campaign.priceMatic && (
            <div>
              <span className="text-muted-foreground">MATIC </span>
              <span className="font-semibold text-foreground">{campaign.priceMatic}</span>
            </div>
          )}
        </div>

        {/* Proceeds estimate */}
        {campaign.priceUsd && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TrendingUp className="w-3.5 h-3.5 text-primary" />
            <span>
              ~${(parseFloat(campaign.priceUsd) * campaign.soldCount).toFixed(2)} raised
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function Fundraising() {
  const { isCurator, curatorToken } = useAuth();
  const [, setLocation] = useLocation();
  const { data, isLoading, refetch } = useListFundraisers({ status: "all" });

  if (!isCurator) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-display font-semibold mb-2">Fundraising</h1>
          <p className="text-muted-foreground text-lg">Manage edition campaigns for your institution.</p>
        </div>
        <div className="glass-panel rounded-2xl p-12 flex flex-col items-center gap-5 text-center">
          <div className="w-14 h-14 rounded-full bg-white/5 border border-border flex items-center justify-center">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-medium mb-1">Curator Access Required</h2>
            <p className="text-sm text-muted-foreground">Log in as a curator using the sidebar to manage fundraising campaigns.</p>
          </div>
        </div>
      </div>
    );
  }

  const campaigns = data?.campaigns ?? [];

  const activeCount = campaigns.filter(c => c.status === "active").length;
  const totalSold = campaigns.reduce((sum, c) => sum + c.soldCount, 0);
  const totalEditions = campaigns.reduce((sum, c) => sum + c.editionSize, 0);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Fundraising Campaigns</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage your NFT edition fundraising campaigns.
          </p>
        </div>
        <button
          onClick={() => setLocation("/fundraising/new")}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-all text-sm"
        >
          <PlusCircle className="w-4 h-4" />
          New Fundraiser
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Active Campaigns", value: activeCount, icon: CheckCircle2, color: "text-green-400" },
          { label: "Editions Sold", value: totalSold, icon: TrendingUp, color: "text-primary" },
          { label: "Total Editions", value: totalEditions, icon: Layers, color: "text-muted-foreground" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-background/40 border border-border rounded-xl p-4 flex items-center gap-3">
            <Icon className={`w-8 h-8 ${color}`} />
            <div>
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs text-muted-foreground">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Campaign grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <Layers className="w-12 h-12 text-muted-foreground mx-auto" />
          <div>
            <p className="font-medium">No campaigns yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create your first fundraising campaign to get started.</p>
          </div>
          <button
            onClick={() => setLocation("/fundraising/new")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-all text-sm"
          >
            <PlusCircle className="w-4 h-4" />
            New Fundraiser
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {campaigns.map(campaign => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              curatorToken={curatorToken}
              onRefresh={() => refetch()}
            />
          ))}
        </div>
      )}
    </div>
  );
}
