import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layers, Loader2, Wallet, CreditCard, ArrowLeft, CheckCircle2,
  AlertCircle, ExternalLink, ShoppingBag, Minus, Plus, Coins
} from "lucide-react";
import {
  useDisconnect, useAccount, useWriteContract,
  useWaitForTransactionReceipt
} from "wagmi";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { parseEther } from "viem";
import { useGetFundraiser } from "@workspace/api-client-react";
import type { FundraiserCampaign } from "@workspace/api-client-react";
import { useToast as useCustomToast } from "../contexts/toast-context";
import { TokenPurchase } from "@/components/TokenPurchase";

const FUNDRAISER_ABI = [
  {
    name: "mint",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "campaignId", type: "uint256" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

function useSearchParam(param: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(param);
}

function PriceDisplay({ campaign }: { campaign: FundraiserCampaign }) {
  return (
    <div className="flex gap-6">
      {campaign.priceUsd && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl px-5 py-3 text-center">
          <div className="text-2xl font-bold">${campaign.priceUsd}</div>
          <div className="text-xs text-muted-foreground mt-0.5">USD / edition</div>
        </div>
      )}
      {campaign.priceMatic && (
        <div className="bg-background border border-border rounded-xl px-5 py-3 text-center">
          <div className="text-2xl font-bold">{campaign.priceMatic}</div>
          <div className="text-xs text-muted-foreground mt-0.5">MATIC / edition</div>
        </div>
      )}
    </div>
  );
}

function WalletPurchase({ campaign }: { campaign: FundraiserCampaign }) {
  const { address, isConnected } = useAccount();
  const { connectWallet, noProvider } = useWalletConnect();
  const { disconnect } = useDisconnect();
  const { showToast } = useCustomToast();
  const [quantity, setQuantity] = useState(1);
  const [buyerWallet, setBuyerWallet] = useState("");
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [txPhase, setTxPhase] = useState<"idle" | "pending" | "confirming" | "recorded" | "failed">("idle");

  const contractAddress = import.meta.env["VITE_FUNDRAISER_CONTRACT_ADDRESS"] as string | undefined;

  // Use BigInt arithmetic to avoid floating-point rounding
  // parseEther gives exact wei for the unit price; multiply by quantity as BigInt
  const priceWei = campaign.priceMatic
    ? parseEther(campaign.priceMatic) * BigInt(quantity)
    : 0n;

  const { data: txHash, isPending, writeContract, error: writeError, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => {
    if (address) setBuyerWallet(address);
  }, [address]);

  useEffect(() => {
    if (writeError) {
      setTxPhase("failed");
      const msg = writeError.message?.split("\n")[0] ?? "Transaction failed";
      showToast(`Purchase failed: ${msg}`, "error");
    }
  }, [writeError, showToast]);

  useEffect(() => {
    if (isPending) {
      setTxPhase("pending");
      showToast("Waiting for transaction confirmation…", "info");
    }
  }, [isPending, showToast]);

  useEffect(() => {
    if (isConfirming && txHash && txPhase !== "confirming") {
      setTxPhase("confirming");
      showToast(`Transaction confirmed! ${txHash.slice(0, 10)}…`, "info");
    }
  }, [isConfirming, txHash, txPhase, showToast]);

  useEffect(() => {
    if (isSuccess && txHash && !recorded) {
      setRecorded(true);
      setRecording(true);
      setTxPhase("recorded");
      showToast("NFT minted on-chain! Recording purchase…", "info");
      
      fetch(`/api/fundraisers/${campaign.id}/record-crypto-purchase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerWallet: address ?? buyerWallet,
          txHash,
          quantity,
          amountMatic: campaign.priceMatic
            ? String(parseFloat(campaign.priceMatic) * quantity)
            : undefined,
        }),
      })
        .then(async (res) => {
          if (res.ok) {
            showToast(
              `Successfully purchased ${quantity} edition${quantity > 1 ? "s" : ""}! NFT sent to your wallet.`,
              "success"
            );
          } else {
            const body = await res.json().catch(() => ({}));
            showToast(
              `NFT minted but records failed: ${body?.error ?? "Unknown error"}. The NFT is in your wallet.`,
              "error",
              0
            );
          }
        })
        .catch((err) => {
          showToast(
            `NFT minted on-chain but records sync failed. Transaction: ${txHash.slice(0, 10)}…`,
            "error",
            0
          );
        })
        .finally(() => setRecording(false));
    }
  }, [isSuccess, txHash, recorded, address, buyerWallet, quantity, campaign, showToast]);

  if (!campaign.priceMatic) {
    return (
      <div className="text-sm text-muted-foreground italic">
        This campaign is not available for crypto purchase.
      </div>
    );
  }

  if (!contractAddress) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/20 border border-border rounded-lg px-4 py-3">
        <AlertCircle className="w-4 h-4 shrink-0" />
        Contract not configured. Contact the curator.
      </div>
    );
  }

  if (campaign.contractCampaignId === null || campaign.contractCampaignId === undefined) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/20 border border-border rounded-lg px-4 py-3">
        <AlertCircle className="w-4 h-4 shrink-0" />
        This campaign has not been registered on-chain yet. Crypto purchases are unavailable.
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-green-400 bg-green-400/10 border border-green-400/20 rounded-lg px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="text-sm font-medium">
            {recording ? "Recording purchase…" : "Purchase complete! NFT minted to your wallet."}
          </span>
        </div>
        {txHash && (
          <a
            href={`https://amoy.polygonscan.com/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            View on Polygonscan
          </a>
        )}
        <button
          onClick={() => { reset(); setRecorded(false); }}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Buy more editions
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!isConnected ? (
        noProvider ? (
          <div className="flex items-start gap-2 text-amber-400 text-xs bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>No wallet detected. Install <a href="https://metamask.io" target="_blank" rel="noreferrer" className="underline hover:text-amber-300">MetaMask</a> or open in your wallet's browser.</span>
          </div>
        ) : (
          <button
            onClick={connectWallet}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all text-sm"
          >
            <Wallet className="w-4 h-4" />
            Connect MetaMask
          </button>
        )
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-mono">
              {address?.slice(0, 6)}…{address?.slice(-4)}
            </span>
            <button onClick={() => disconnect()} className="text-muted-foreground hover:text-foreground transition-colors">
              Disconnect
            </button>
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Quantity:</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-8 text-center font-semibold">{quantity}</span>
              <button
                onClick={() => setQuantity(q => Math.min(campaign.remainingCount, q + 1))}
                className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <span className="text-xs text-muted-foreground ml-auto">
              Total: {parseFloat(campaign.priceMatic) * quantity} MATIC
            </span>
          </div>

          {writeError && (
            <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {writeError.message.slice(0, 150)}
            </div>
          )}

          <button
            onClick={() =>
              writeContract({
                address: contractAddress as `0x${string}`,
                abi: FUNDRAISER_ABI,
                functionName: "mint",
                args: [BigInt(campaign.contractCampaignId!), BigInt(quantity)],
                value: priceWei,
              })
            }
            disabled={isPending || isConfirming}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {isPending || isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isPending ? "Confirm in wallet…" : "Confirming on-chain…"}
              </>
            ) : (
              <>
                <Wallet className="w-4 h-4" />
                Buy with Wallet — {parseFloat(campaign.priceMatic) * quantity} MATIC
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function CardPurchase({ campaign }: { campaign: FundraiserCampaign }) {
  const { toast } = useCustomToast();
  const [quantity, setQuantity] = useState(1);
  const [buyerWallet, setBuyerWallet] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!campaign.priceUsd) {
    return (
      <div className="text-sm text-muted-foreground italic">
        This campaign is not available for credit card purchase.
      </div>
    );
  }

  const handleCheckout = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/fundraisers/${campaign.id}/stripe-checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity,
          buyerWallet: buyerWallet.trim() || null,
          buyerEmail: buyerEmail.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Checkout failed");
      }

      const { url } = await res.json();
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      toast({ title: "Checkout failed", description: error, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Quantity */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">Quantity:</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setQuantity(q => Math.max(1, q - 1))}
            className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="w-8 text-center font-semibold">{quantity}</span>
          <button
            onClick={() => setQuantity(q => Math.min(campaign.remainingCount, q + 1))}
            className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
        <span className="text-xs text-muted-foreground ml-auto">
          Total: ${(parseFloat(campaign.priceUsd) * quantity).toFixed(2)}
        </span>
      </div>

      <input
        type="email"
        value={buyerEmail}
        onChange={e => setBuyerEmail(e.target.value)}
        placeholder="Email (optional, for receipt)"
        className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
      />

      <input
        type="text"
        value={buyerWallet}
        onChange={e => setBuyerWallet(e.target.value)}
        placeholder="Wallet address for NFT delivery (optional)"
        className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono"
      />

      {error && (
        <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </div>
      )}

      <button
        onClick={handleCheckout}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-foreground text-background font-semibold hover:bg-foreground/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Redirecting to Stripe…
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4" />
            Buy with Card — ${(parseFloat(campaign.priceUsd) * quantity).toFixed(2)}
          </>
        )}
      </button>
      <p className="text-xs text-muted-foreground text-center">
        Powered by Stripe. Your payment is secure and encrypted.
      </p>
    </div>
  );
}

export default function StoreDetail() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/store/:id");
  const id = parseInt(params?.id ?? "", 10);
  const { data: campaign, isLoading, isError } = useGetFundraiser(id || 0, {
    query: { enabled: !!id, queryKey: ["fundraiser", id] },
  });

  const paymentStatus = useSearchParam("payment");
  const { toast } = useCustomToast();

  useEffect(() => {
    if (paymentStatus === "success") {
      toast({
        title: "Payment successful!",
        description: "Your NFT will be minted and delivered shortly.",
      });
    } else if (paymentStatus === "cancelled") {
      toast({
        title: "Payment cancelled",
        description: "Your purchase was not completed.",
        variant: "destructive",
      });
    }
  }, [paymentStatus]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !campaign) {
    return (
      <div className="text-center py-20 space-y-3">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto" />
        <p className="font-medium">Campaign not found</p>
        <button onClick={() => setLocation("/store")} className="text-sm text-primary hover:underline">
          Browse all campaigns
        </button>
      </div>
    );
  }

  const pct = campaign.editionSize > 0
    ? Math.round((campaign.soldCount / campaign.editionSize) * 100)
    : 0;

  const imageUrl = campaign.imageCid
    ? `https://gateway.pinata.cloud/ipfs/${campaign.imageCid}`
    : campaign.imageUrl;

  const isSoldOut = campaign.remainingCount === 0 || campaign.status === "sold_out";

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <button
        onClick={() => setLocation("/store")}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Store
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image */}
        <div>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={campaign.title}
              className="w-full rounded-2xl object-cover max-h-[500px]"
            />
          ) : (
            <div className="w-full aspect-square rounded-2xl bg-primary/5 border border-border flex items-center justify-center">
              <Layers className="w-20 h-20 text-primary/20" />
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <ShoppingBag className="w-5 h-5 text-primary" />
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Limited Edition NFT</span>
            </div>
            <h1 className="font-display text-2xl font-semibold leading-tight">{campaign.title}</h1>
            {campaign.description && (
              <p className="text-muted-foreground text-sm mt-3 leading-relaxed">{campaign.description}</p>
            )}
          </div>

          {/* Editions progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Editions remaining</span>
              <span className="font-semibold">{campaign.remainingCount} / {campaign.editionSize}</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
            </div>
            <div className="text-xs text-muted-foreground">{pct}% sold</div>
          </div>

          <PriceDisplay campaign={campaign} />

          {isSoldOut ? (
            <div className="py-6 text-center border border-border rounded-xl">
              <p className="font-semibold">Sold Out</p>
              <p className="text-sm text-muted-foreground mt-1">All editions of this campaign have been sold.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Payment success banner */}
              <AnimatePresence>
                {paymentStatus === "success" && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center gap-2 text-green-400 bg-green-400/10 border border-green-400/20 rounded-lg px-4 py-3"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium">Payment successful! Your NFT will be delivered shortly.</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Buy with Wallet */}
              {campaign.priceMatic && (
                <div className="border border-border rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold">Buy with Crypto Wallet</h3>
                  </div>
                  <WalletPurchase campaign={campaign} />
                </div>
              )}

              {/* Buy with Card */}
              {campaign.priceUsd && (
                <div className="border border-border rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold">Buy with Credit Card</h3>
                  </div>
                  <CardPurchase campaign={campaign} />
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
