import { useState, useEffect } from "react";
import { Loader2, Wallet, AlertCircle, CheckCircle2, ExternalLink, Minus, Plus } from "lucide-react";
import {
  useAccount,
  useDisconnect,
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { formatUnits, parseUnits } from "viem";
import { useToast } from "@/hooks/use-toast";
import type { FundraiserCampaign } from "@workspace/api-client-react";

const MUSEUM_TOKEN_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

const FUNDRAISER_ABI = [
  {
    name: "mintWithToken",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "campaignId", type: "uint256" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

interface TokenPurchaseProps {
  campaign: FundraiserCampaign;
}

export function TokenPurchase({ campaign }: TokenPurchaseProps) {
  const { address, isConnected } = useAccount();
  const { connectWallet, noProvider } = useWalletConnect();
  const { disconnect } = useDisconnect();
  const { toast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [approveStatus, setApproveStatus] = useState<"idle" | "pending" | "done" | "error">("idle");
  const [mintStatus, setMintStatus] = useState<"idle" | "pending" | "done" | "error">("idle");
  const [recorded, setRecorded] = useState(false);
  const [recording, setRecording] = useState(false);

  const museumTokenAddress = import.meta.env["VITE_MUSEUM_TOKEN_ADDRESS"] as string | undefined;
  const fundraiserAddress = import.meta.env["VITE_FUNDRAISER_CONTRACT_ADDRESS"] as string | undefined;

  // Use bigint-safe arithmetic throughout to avoid float precision issues.
  // parseUnits converts the decimal string to 18-decimal integer without floating point.
  // The total cost for the approve + mint calls uses bigint multiplication only.
  const priceWeiPerEdition = campaign.priceToken
    ? parseUnits(campaign.priceToken, 18)
    : BigInt(0);
  const totalTokenCostWei = priceWeiPerEdition * BigInt(quantity);
  // Display-only string (formatUnits is exact for display; only the wei value is used on-chain)
  const totalTokenCostDisplay = formatUnits(totalTokenCostWei, 18);

  // Read actual on-chain MUSE balance for the connected wallet
  const { data: rawBalance, isLoading: balanceLoading } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address && !!museumTokenAddress },
  });

  // Read actual on-chain allowance: how much the fundraiser contract is already approved to spend
  const { data: rawAllowance, refetch: refetchAllowance } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "allowance",
    args: address && fundraiserAddress ? [address, fundraiserAddress as `0x${string}`] : undefined,
    query: { enabled: isConnected && !!address && !!museumTokenAddress && !!fundraiserAddress },
  });

  const tokenBalance = rawBalance !== undefined
    ? parseFloat(formatUnits(rawBalance as bigint, 18)).toFixed(2)
    : balanceLoading
      ? "…"
      : "0.00";

  // Allowance is sufficient if it already covers the total cost
  const currentAllowance = (rawAllowance as bigint | undefined) ?? BigInt(0);
  const allowanceSufficient = currentAllowance >= totalTokenCostWei;

  const { data: approveTxHash, isPending: isApprovePending, writeContract: writeApprove } = useWriteContract();
  const { isSuccess: approveSuccess } = useWaitForTransactionReceipt({ hash: approveTxHash });

  const { data: mintTxHash, isPending: isMintPending, writeContract: writeMint, error: mintError, reset } = useWriteContract();
  const { isSuccess: mintSuccess } = useWaitForTransactionReceipt({ hash: mintTxHash });

  // Handle approve confirmation — refetch allowance and mark done
  useEffect(() => {
    if (approveSuccess && approveStatus === "pending") {
      refetchAllowance();
      setApproveStatus("done");
      toast({ title: "Approval confirmed", description: "You can now purchase with MUSE tokens." });
    }
  }, [approveSuccess, approveStatus, refetchAllowance, toast]);

  // Handle mint confirmation and recording
  useEffect(() => {
    if (mintSuccess && mintTxHash && !recorded) {
      setRecorded(true);
      setRecording(true);
      setMintStatus("done");

      fetch(`/api/fundraisers/${campaign.id}/record-token-purchase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerWallet: address,
          txHash: mintTxHash,
          quantity,
        }),
      })
        .then(async (res) => {
          if (res.ok) {
            toast({
              title: "Purchase confirmed!",
              description: `${quantity} edition${quantity > 1 ? "s" : ""} minted to your wallet.`,
            });
          } else {
            toast({
              title: "Warning",
              description: "Transaction confirmed but failed to record. Your NFT was minted.",
              variant: "destructive",
            });
          }
        })
        .catch(() => {
          toast({
            title: "Recording failed",
            description: "Your NFT was minted but the purchase wasn't recorded.",
            variant: "destructive",
          });
        })
        .finally(() => setRecording(false));
    }
  }, [mintSuccess, mintTxHash, recorded, quantity, campaign.id, address, toast]);

  if (!isConnected) {
    if (noProvider) {
      return (
        <div className="flex items-start gap-2 text-amber-400 text-xs bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>No wallet detected. Install <a href="https://metamask.io" target="_blank" rel="noreferrer" className="underline hover:text-amber-300">MetaMask</a> or open in your wallet's browser.</span>
        </div>
      );
    }
    return (
      <button
        onClick={connectWallet}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600/20 border border-amber-600/30 text-amber-400 font-semibold hover:bg-amber-600/30 transition-all text-sm"
      >
        <Wallet className="w-4 h-4" />
        Connect Wallet
      </button>
    );
  }

  if (mintStatus === "done") {
    return (
      <div className="space-y-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle2 className="w-4 h-4" />
          <span className="text-sm font-medium">
            {recording ? "Recording purchase…" : "Purchase complete! NFT minted to your wallet."}
          </span>
        </div>
        {mintTxHash && (
          <a
            href={`https://amoy.polygonscan.com/tx/${mintTxHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            View on Polygonscan
          </a>
        )}
        <button
          onClick={() => {
            reset();
            setRecorded(false);
            setMintStatus("idle");
            setApproveStatus("idle");
          }}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Buy more editions
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-mono">
            {address?.slice(0, 6)}…{address?.slice(-4)}
          </span>
          <button
            onClick={() => disconnect()}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Disconnect
          </button>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2 text-xs">
          <div className="text-amber-400 font-semibold">MUSE Balance</div>
          <div className="text-amber-300 mt-1">{tokenBalance} MUSE</div>
          <div className="text-amber-300/60 text-xs mt-1">
            Need {totalTokenCostDisplay} MUSE for this purchase
          </div>
        </div>

        {/* Quantity selector */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Quantity:</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-8 text-center font-semibold">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => Math.min(campaign.remainingCount, q + 1))}
              className="w-7 h-7 rounded-lg border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <span className="text-xs text-muted-foreground ml-auto">Total: {totalTokenCostDisplay} MUSE</span>
        </div>

        {mintError && (
          <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {mintError.message.slice(0, 150)}
          </div>
        )}

        {/* Step 1: Approve — only shown when allowance is insufficient and approve not yet done */}
        {!allowanceSufficient && approveStatus !== "done" ? (
          <button
            onClick={() => {
              if (!museumTokenAddress || !fundraiserAddress) {
                toast({
                  title: "Configuration error",
                  description: "Token contract addresses not configured.",
                  variant: "destructive",
                });
                return;
              }
              setApproveStatus("pending");
              writeApprove({
                address: museumTokenAddress as `0x${string}`,
                abi: MUSEUM_TOKEN_ABI,
                functionName: "approve",
                args: [
                  fundraiserAddress as `0x${string}`,
                  totalTokenCostWei,
                ],
              });
            }}
            disabled={isApprovePending}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {isApprovePending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Approving…
              </>
            ) : (
              <>
                <Wallet className="w-4 h-4" />
                Approve {totalTokenCostDisplay} MUSE
              </>
            )}
          </button>
        ) : (
          /* Step 2: Mint — shown when allowance is sufficient or approve is done */
          <button
            onClick={() => {
              if (!fundraiserAddress) return;
              setMintStatus("pending");
              writeMint({
                address: fundraiserAddress as `0x${string}`,
                abi: FUNDRAISER_ABI,
                functionName: "mintWithToken",
                args: [BigInt(campaign.contractCampaignId!), BigInt(quantity)],
              });
            }}
            disabled={isMintPending}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {isMintPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Confirm in wallet…
              </>
            ) : (
              <>
                <Wallet className="w-4 h-4" />
                Buy with MUSE — {totalTokenCostDisplay} MUSE
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
