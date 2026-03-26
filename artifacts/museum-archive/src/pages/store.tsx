import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Layers, ShoppingBag, Loader2, ArrowRight, Wallet, Coins } from "lucide-react";
import { useListFundraisers } from "@workspace/api-client-react";
import type { FundraiserCampaign } from "@workspace/api-client-react";
import { useAccount, useReadContract } from "wagmi";
import { formatUnits } from "viem";

const MUSEUM_TOKEN_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

function MuseBalance() {
  const { address, isConnected } = useAccount();
  const museumTokenAddress = import.meta.env["VITE_MUSEUM_TOKEN_ADDRESS"] as string | undefined;

  const { data: rawBalance } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address && !!museumTokenAddress },
  });

  if (!isConnected || !museumTokenAddress) return null;

  const balance = rawBalance !== undefined
    ? parseFloat(formatUnits(rawBalance as bigint, 18)).toFixed(2)
    : "…";

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400">
      <Coins className="w-3.5 h-3.5" />
      <span className="font-mono font-semibold">{balance} MUSE</span>
    </div>
  );
}

function CampaignCard({ campaign }: { campaign: FundraiserCampaign }) {
  const [, setLocation] = useLocation();
  const pct = campaign.editionSize > 0
    ? Math.round((campaign.soldCount / campaign.editionSize) * 100)
    : 0;

  const imageUrl = campaign.imageCid
    ? `https://gateway.pinata.cloud/ipfs/${campaign.imageCid}`
    : campaign.imageUrl;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="bg-background/40 border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/40 transition-all group"
      onClick={() => setLocation(`/store/${campaign.id}`)}
    >
      {imageUrl ? (
        <div className="h-52 overflow-hidden">
          <img
            src={imageUrl}
            alt={campaign.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      ) : (
        <div className="h-52 bg-primary/5 flex items-center justify-center">
          <Layers className="w-12 h-12 text-primary/30" />
        </div>
      )}

      <div className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors">
            {campaign.title}
          </h3>
          <span className="text-xs shrink-0 text-muted-foreground whitespace-nowrap">
            {campaign.remainingCount}/{campaign.editionSize}
          </span>
        </div>

        {campaign.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{campaign.description}</p>
        )}

        {/* Progress */}
        <div>
          <div className="h-1 bg-border rounded-full overflow-hidden mb-1">
            <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">{campaign.remainingCount} editions left</p>
        </div>

        {/* Price and CTA */}
        <div className="flex items-center justify-between pt-1">
          <div className="space-y-0.5">
            {campaign.priceUsd && (
              <div className="text-lg font-bold">${campaign.priceUsd}</div>
            )}
            {campaign.priceMatic && (
              <div className="text-xs text-muted-foreground">{campaign.priceMatic} MATIC</div>
            )}
            {campaign.priceToken && (
              <div className="text-xs text-amber-400">{campaign.priceToken} MUSE</div>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-sm text-primary font-medium">
            <span>View</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Store() {
  const { data, isLoading } = useListFundraisers({ status: "active" });
  const campaigns = data?.campaigns ?? [];

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-primary" />
        </div>
        <h1 className="font-display text-3xl font-semibold">NFT Store</h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          Purchase limited-edition NFTs to support our institution's collection and preservation mission.
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wallet className="w-4 h-4" />
            <span>Pay with crypto wallet or credit card</span>
          </div>
          <MuseBalance />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-20 space-y-3">
          <Layers className="w-12 h-12 text-muted-foreground mx-auto" />
          <p className="font-medium">No active campaigns right now</p>
          <p className="text-sm text-muted-foreground">Check back soon for new fundraising opportunities.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {campaigns.map(campaign => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}
    </div>
  );
}
