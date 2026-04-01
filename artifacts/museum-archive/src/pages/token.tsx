import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Coins, Wallet, CreditCard, CheckCircle2, AlertCircle,
  Loader2, ExternalLink, ArrowRight, Info
} from "lucide-react";
import {
  useAccount, useDisconnect,
  useWriteContract, useWaitForTransactionReceipt, useReadContract
} from "wagmi";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { parseEther, formatUnits } from "viem";
import { useToast } from "@/hooks/use-toast";

const TOKEN_SALE_ABI = [
  {
    name: "buyWithMatic",
    type: "function",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
  {
    name: "ratePerMatic",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "treasuryBalance",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const MUSEUM_TOKEN_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

type Tab = "crypto" | "card";

function useSearchParam(param: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(param);
}

function CryptoPurchase() {
  const { address, isConnected } = useAccount();
  const { connectWallet, noProvider } = useWalletConnect();
  const { disconnect } = useDisconnect();
  const { toast } = useToast();

  const tokenSaleAddress = import.meta.env["VITE_TOKEN_SALE_ADDRESS"] as string | undefined;
  const museumTokenAddress = import.meta.env["VITE_MUSEUM_TOKEN_ADDRESS"] as string | undefined;
  const defaultRate = parseFloat(import.meta.env["VITE_MUSE_RATE_PER_MATIC"] ?? "100");

  const [maticAmount, setMaticAmount] = useState("1");

  const { data: rawRate } = useReadContract({
    address: tokenSaleAddress as `0x${string}` | undefined,
    abi: TOKEN_SALE_ABI,
    functionName: "ratePerMatic",
    query: { enabled: !!tokenSaleAddress },
  });

  const { data: rawBalance, refetch: refetchBalance } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address && !!museumTokenAddress },
  });

  const rate = rawRate ? parseFloat(formatUnits(rawRate as bigint, 18)) : defaultRate;
  const museEstimate = parseFloat(maticAmount || "0") * rate;

  const { data: txHash, isPending, writeContract, error: writeError, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => {
    if (isSuccess) {
      refetchBalance();
      toast({ title: "MUSE purchased!", description: `${museEstimate.toLocaleString()} MUSE delivered to your wallet.` });
    }
  }, [isSuccess, museEstimate, refetchBalance, toast]);

  const museBalance = rawBalance
    ? parseFloat(formatUnits(rawBalance as bigint, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 })
    : "0";

  if (!tokenSaleAddress) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/20 border border-border rounded-lg px-4 py-3">
        <AlertCircle className="w-4 h-4 shrink-0" />
        Token Sale contract not configured. Contact the museum administrator.
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-green-400 bg-green-400/10 border border-green-400/20 rounded-lg px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="text-sm font-medium">
            Purchase complete! {museEstimate.toLocaleString()} MUSE delivered to your wallet.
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
          onClick={() => { reset(); setMaticAmount("1"); }}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Buy more MUSE
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isConnected ? (
        <>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-mono">
              {address?.slice(0, 6)}…{address?.slice(-4)}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-amber-400 font-medium">{museBalance} MUSE</span>
              <button onClick={() => disconnect()} className="text-muted-foreground hover:text-foreground transition-colors">
                Disconnect
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">MATIC amount to spend</label>
            <input
              type="number"
              value={maticAmount}
              onChange={e => setMaticAmount(e.target.value)}
              min="0.01"
              step="0.1"
              className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono"
              placeholder="1.0"
            />
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Exchange rate</span>
              <span className="font-mono">1 MATIC = {rate.toLocaleString()} MUSE</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-muted-foreground">You receive</span>
              <span className="font-semibold text-amber-400">{museEstimate.toLocaleString()} MUSE</span>
            </div>
          </div>

          {writeError && (
            <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {writeError.message.slice(0, 200)}
            </div>
          )}

          <button
            onClick={() => {
              if (!maticAmount || parseFloat(maticAmount) <= 0) return;
              writeContract({
                address: tokenSaleAddress as `0x${string}`,
                abi: TOKEN_SALE_ABI,
                functionName: "buyWithMatic",
                value: parseEther(maticAmount),
              });
            }}
            disabled={isPending || isConfirming || !maticAmount || parseFloat(maticAmount) <= 0}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {isPending || isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isPending ? "Confirm in wallet…" : "Processing on-chain…"}
              </>
            ) : (
              <>
                <Wallet className="w-4 h-4" />
                Buy {museEstimate.toLocaleString()} MUSE for {maticAmount} MATIC
              </>
            )}
          </button>
        </>
      ) : noProvider ? (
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
      )}
    </div>
  );
}

function CardPurchase() {
  const { toast } = useToast();
  const [museAmount, setMuseAmount] = useState(100);
  const [buyerWallet, setBuyerWallet] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const usdPerMuse = parseFloat(import.meta.env["VITE_MUSE_USD_PRICE"] ?? "0.05");
  const totalUsd = (museAmount * usdPerMuse).toFixed(2);

  const handleCheckout = async () => {
    if (!buyerWallet.trim()) {
      setError("Please enter your wallet address to receive MUSE.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/muse/stripe-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          museAmount,
          buyerWallet: buyerWallet.trim(),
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
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">MUSE amount to purchase</label>
        <input
          type="number"
          value={museAmount}
          onChange={e => setMuseAmount(Math.max(1, parseInt(e.target.value) || 1))}
          min="1"
          className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono"
        />
      </div>

      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Price per MUSE</span>
          <span className="font-mono">${usdPerMuse} USD</span>
        </div>
        <div className="flex justify-between text-sm mt-1">
          <span className="text-muted-foreground">Total</span>
          <span className="font-semibold text-amber-400">${totalUsd} USD</span>
        </div>
      </div>

      <input
        type="text"
        value={buyerWallet}
        onChange={e => setBuyerWallet(e.target.value)}
        placeholder="Your wallet address (required for delivery)"
        className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono"
      />

      <input
        type="email"
        value={buyerEmail}
        onChange={e => setBuyerEmail(e.target.value)}
        placeholder="Email (optional, for receipt)"
        className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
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
            Buy {museAmount} MUSE for ${totalUsd}
          </>
        )}
      </button>
      <p className="text-xs text-muted-foreground text-center">
        Powered by Stripe. MUSE is delivered to your wallet after payment.
      </p>
    </div>
  );
}

export default function TokenPage() {
  const [tab, setTab] = useState<Tab>("crypto");
  const paymentStatus = useSearchParam("payment");
  const amountParam = useSearchParam("amount");
  const { toast } = useToast();

  useEffect(() => {
    if (paymentStatus === "success" && amountParam) {
      toast({
        title: "Payment successful!",
        description: `${parseInt(amountParam).toLocaleString()} MUSE will be delivered to your wallet shortly.`,
      });
    } else if (paymentStatus === "cancelled") {
      toast({ title: "Payment cancelled", description: "Your purchase was not completed.", variant: "destructive" });
    }
  }, [paymentStatus, amountParam]);

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-3 mb-3">
          <Coins className="w-6 h-6 text-amber-400" />
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Museum Token</span>
        </div>
        <h1 className="font-display text-3xl font-semibold">Get MUSE</h1>
        <p className="text-muted-foreground mt-2 leading-relaxed">
          MUSE is the utility token of the CryptoArchive platform. Use it to purchase NFT editions,
          pay service fees, and participate in the museum ecosystem.
        </p>
      </div>

      <AnimatePresence>
        {paymentStatus === "success" && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 text-green-400 bg-green-400/10 border border-green-400/20 rounded-lg px-4 py-3"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="text-sm font-medium">
              Payment successful! Your MUSE tokens will be delivered to your wallet shortly.
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="flex border-b border-border">
          <button
            onClick={() => setTab("crypto")}
            className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-medium transition-colors ${
              tab === "crypto"
                ? "bg-primary/10 text-primary border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Wallet className="w-4 h-4" />
            Buy with Crypto
          </button>
          <button
            onClick={() => setTab("card")}
            className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-medium transition-colors ${
              tab === "card"
                ? "bg-primary/10 text-primary border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Buy with Card
          </button>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: tab === "crypto" ? -12 : 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: tab === "crypto" ? 12 : -12 }}
              transition={{ duration: 0.15 }}
            >
              {tab === "crypto" ? <CryptoPurchase /> : <CardPurchase />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-sm font-semibold text-amber-400">About MUSE</span>
        </div>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            Purchase limited edition NFTs from museum fundraising campaigns
          </li>
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            Pay curator service fees for on-chain artifact minting and campaign registration
          </li>
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            Receive MUSE as rewards or membership grants via curator airdrops
          </li>
          <li className="flex items-start gap-2">
            <ArrowRight className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            Trade on Polygon Amoy testnet — tradeable on open markets via Uniswap V2 / QuickSwap
          </li>
        </ul>
      </div>
    </div>
  );
}
