import { useState } from "react";
import { motion } from "framer-motion";
import {
  Send, AlertCircle, CheckCircle2, Loader2, ExternalLink, Info, ArrowLeft
} from "lucide-react";
import {
  useAccount, useDisconnect,
  useWriteContract, useWaitForTransactionReceipt
} from "wagmi";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { parseUnits } from "viem";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "../contexts/auth-context";

const TOKEN_SALE_ABI = [
  {
    name: "airdrop",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipients", type: "address[]" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

interface AirdropResult {
  address: string;
  status: "success" | "error";
  message?: string;
}

function parseAddresses(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map(a => a.trim())
    .filter(Boolean);
}

function isValidAddress(addr: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(addr);
}

export default function TokenAirdrop() {
  const [, setLocation] = useLocation();
  const { isCurator } = useAuth();
  const { address, isConnected } = useAccount();
  const { connectWallet, noProvider } = useWalletConnect();
  const { disconnect } = useDisconnect();
  const { toast } = useToast();

  const [recipientsRaw, setRecipientsRaw] = useState("");
  const [amountPerAddress, setAmountPerAddress] = useState("10");
  const [results, setResults] = useState<AirdropResult[]>([]);
  const [validationError, setValidationError] = useState("");

  const tokenSaleAddress = import.meta.env["VITE_TOKEN_SALE_ADDRESS"] as string | undefined;

  const { data: txHash, isPending, writeContract, error: writeError, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  if (!isCurator) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto" />
        <h2 className="text-xl font-semibold">Curator Access Required</h2>
        <p className="text-muted-foreground text-sm">
          The airdrop panel is only available to curators.
          Switch to Curator mode using the role selector in the sidebar.
        </p>
      </div>
    );
  }

  if (!tokenSaleAddress) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto" />
        <h2 className="text-xl font-semibold">Contract Not Configured</h2>
        <p className="text-muted-foreground text-sm">
          Set VITE_TOKEN_SALE_ADDRESS in your .env to enable airdrops.
        </p>
      </div>
    );
  }

  const addresses = parseAddresses(recipientsRaw);
  const invalidAddresses = addresses.filter(a => !isValidAddress(a));

  const handleAirdrop = () => {
    if (addresses.length === 0) {
      setValidationError("Please enter at least one wallet address.");
      return;
    }
    if (invalidAddresses.length > 0) {
      setValidationError(`Invalid addresses: ${invalidAddresses.join(", ")}`);
      return;
    }
    if (!amountPerAddress || parseFloat(amountPerAddress) <= 0) {
      setValidationError("Amount per address must be greater than 0.");
      return;
    }
    setValidationError("");

    writeContract({
      address: tokenSaleAddress as `0x${string}`,
      abi: TOKEN_SALE_ABI,
      functionName: "airdrop",
      args: [addresses as `0x${string}`[], parseUnits(amountPerAddress, 18)],
    });
  };

  if (isSuccess && txHash) {
    const successResults: AirdropResult[] = addresses.map(a => ({
      address: a,
      status: "success",
    }));

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          onClick={() => { reset(); setResults([]); setRecipientsRaw(""); }}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          New airdrop
        </button>

        <div className="flex items-center gap-2 text-green-400 bg-green-400/10 border border-green-400/20 rounded-xl px-4 py-4">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <div>
            <div className="font-semibold">Airdrop confirmed!</div>
            <div className="text-sm opacity-80">
              {amountPerAddress} MUSE sent to {addresses.length} address{addresses.length !== 1 ? "es" : ""}.
            </div>
          </div>
        </div>

        <a
          href={`https://amoy.polygonscan.com/tx/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs text-primary hover:underline"
        >
          <ExternalLink className="w-3 h-3" />
          View transaction on Polygonscan
        </a>

        <div className="border border-border rounded-xl overflow-hidden">
          <div className="bg-muted/20 px-4 py-2 text-xs text-muted-foreground font-medium">
            Delivery Receipt
          </div>
          <div className="divide-y divide-border">
            {successResults.map((r) => (
              <div key={r.address} className="flex items-center justify-between px-4 py-3">
                <span className="font-mono text-xs text-muted-foreground">{r.address}</span>
                <div className="flex items-center gap-1.5 text-green-400 text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {amountPerAddress} MUSE
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <button
        onClick={() => setLocation("/token")}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Get MUSE
      </button>

      <div>
        <div className="flex items-center gap-3 mb-3">
          <Send className="w-6 h-6 text-amber-400" />
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Curator Tool</span>
        </div>
        <h1 className="font-display text-3xl font-semibold">Airdrop MUSE</h1>
        <p className="text-muted-foreground mt-2 leading-relaxed">
          Distribute MUSE tokens to multiple wallet addresses as rewards or membership grants.
          Requires a connected wallet with curator access to the TokenSale contract.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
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
              Connect Wallet (Owner/Curator)
            </button>
          )
        ) : (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-mono">{address?.slice(0, 6)}…{address?.slice(-4)}</span>
              <button onClick={() => disconnect()} className="hover:text-foreground transition-colors">Disconnect</button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Wallet Addresses</label>
              <textarea
                value={recipientsRaw}
                onChange={e => setRecipientsRaw(e.target.value)}
                rows={6}
                placeholder={"0xABC...\n0xDEF...\n\nOr separate with commas."}
                className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono resize-y"
              />
              {addresses.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  {addresses.length} address{addresses.length !== 1 ? "es" : ""} detected
                  {invalidAddresses.length > 0 && (
                    <span className="text-red-400 ml-2">({invalidAddresses.length} invalid)</span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Amount per Address (MUSE)</label>
              <input
                type="number"
                value={amountPerAddress}
                onChange={e => setAmountPerAddress(e.target.value)}
                min="0.000001"
                step="1"
                className="w-full px-3 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono"
              />
            </div>

            {addresses.length > 0 && parseFloat(amountPerAddress) > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Recipients</span>
                  <span className="font-semibold">{addresses.length}</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Per address</span>
                  <span className="font-semibold text-amber-400">{amountPerAddress} MUSE</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Total MUSE</span>
                  <span className="font-semibold text-amber-400">
                    {(addresses.length * parseFloat(amountPerAddress)).toLocaleString()} MUSE
                  </span>
                </div>
              </div>
            )}

            {(validationError || writeError) && (
              <div className="flex items-start gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{validationError || writeError?.message?.slice(0, 250)}</span>
              </div>
            )}

            <button
              onClick={handleAirdrop}
              disabled={isPending || isConfirming || addresses.length === 0}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {isPending || isConfirming ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isPending ? "Confirm in wallet…" : "Processing on-chain…"}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Airdrop {amountPerAddress} MUSE to {addresses.length || "…"} address{addresses.length !== 1 ? "es" : ""}
                </>
              )}
            </button>
          </>
        )}
      </div>

      <div className="bg-muted/20 border border-border rounded-xl p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="text-sm font-medium">Requirements</span>
        </div>
        <ul className="space-y-1 text-sm text-muted-foreground pl-6 list-disc">
          <li>Connected wallet must be the owner of the TokenSale contract</li>
          <li>TokenSale must hold enough MUSE in its treasury</li>
          <li>MATIC is needed in the connected wallet for gas</li>
        </ul>
      </div>
    </div>
  );
}
