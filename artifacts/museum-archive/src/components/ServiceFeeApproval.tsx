import { useState, useEffect } from "react";
import {
  Coins, Loader2, CheckCircle2, AlertCircle, Wallet
} from "lucide-react";
import {
  useAccount,
  useWriteContract, useWaitForTransactionReceipt, useReadContract
} from "wagmi";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { formatUnits } from "viem";
import { useToast } from "@/hooks/use-toast";

const MUSEUM_TOKEN_ABI = [
  {
    name: "serviceFee",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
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
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

interface ServiceFeeApprovalProps {
  /** Human-readable action label shown in the UI */
  actionLabel: string;
  /** Called when the curator has approved (or fee is 0) and is ready to proceed */
  onApproved: () => void;
  /** Called when approval fails or is cancelled */
  onError?: (msg: string) => void;
  /** Whether the parent is busy (disables the proceed button) */
  parentBusy?: boolean;
}

/**
 * Shows the MUSE service fee for an action and guides the curator through
 * the approve → proceed flow. Calls onApproved() once the allowance is sufficient.
 */
export function ServiceFeeApproval({
  actionLabel,
  onApproved,
  onError,
  parentBusy = false,
}: ServiceFeeApprovalProps) {
  const { address, isConnected } = useAccount();
  const { connectWallet, noProvider } = useWalletConnect();
  const { toast } = useToast();
  const [approving, setApproving] = useState(false);

  const museumTokenAddress = import.meta.env["VITE_MUSEUM_TOKEN_ADDRESS"] as string | undefined;

  // Read the current service fee from the contract
  const { data: rawFee, isLoading: feeLoading } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "serviceFee",
    query: { enabled: !!museumTokenAddress },
  });

  // Read curator's MUSE balance
  const { data: rawBalance } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address && !!museumTokenAddress },
  });

  // Read existing allowance (token contract → token contract for collectServiceFee)
  const { data: rawAllowance, refetch: refetchAllowance } = useReadContract({
    address: museumTokenAddress as `0x${string}` | undefined,
    abi: MUSEUM_TOKEN_ABI,
    functionName: "allowance",
    args: address && museumTokenAddress ? [address, museumTokenAddress as `0x${string}`] : undefined,
    query: { enabled: isConnected && !!address && !!museumTokenAddress },
  });

  const serviceFeeWei = (rawFee as bigint | undefined) ?? BigInt(0);
  const balance = (rawBalance as bigint | undefined) ?? BigInt(0);
  const allowance = (rawAllowance as bigint | undefined) ?? BigInt(0);
  const feeDisplay = formatUnits(serviceFeeWei, 18);
  const balanceDisplay = parseFloat(formatUnits(balance, 18)).toFixed(2);
  const feeEnabled = serviceFeeWei > BigInt(0);
  const allowanceSufficient = allowance >= serviceFeeWei;
  const hasEnoughBalance = balance >= serviceFeeWei;

  const { data: approveTxHash, isPending: isApprovePending, writeContract: writeApprove, error: approveError } = useWriteContract();
  const { isLoading: isApproveConfirming, isSuccess: approveSuccess } = useWaitForTransactionReceipt({ hash: approveTxHash });

  useEffect(() => {
    if (approveSuccess && approving) {
      setApproving(false);
      refetchAllowance();
      toast({ title: "MUSE approved", description: `Service fee approved. You may now proceed.` });
    }
  }, [approveSuccess, approving, refetchAllowance, toast]);

  useEffect(() => {
    if (approveError && approving) {
      setApproving(false);
      const msg = approveError.message.slice(0, 200);
      onError?.(msg);
    }
  }, [approveError, approving, onError]);

  if (!museumTokenAddress) {
    return (
      <button
        onClick={onApproved}
        disabled={parentBusy}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
      >
        {parentBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        {actionLabel}
      </button>
    );
  }

  if (feeLoading) {
    return (
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg px-4 py-3 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        Checking MUSE service fee…
      </div>
    );
  }

  if (!feeEnabled) {
    return (
      <div className="space-y-3">
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-3 text-xs text-green-400 flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          No MUSE service fee for this action.
        </div>
        <button
          onClick={onApproved}
          disabled={parentBusy}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
        >
          {parentBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {actionLabel}
        </button>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="space-y-3">
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3 text-sm">
          <div className="flex items-center gap-2 text-amber-400 font-semibold mb-1">
            <Coins className="w-4 h-4" />
            MUSE Service Fee
          </div>
          <p className="text-muted-foreground text-xs">
            This action requires a service fee of <span className="text-amber-400 font-semibold">{parseFloat(feeDisplay).toLocaleString()} MUSE</span>.
            Connect your wallet to pay the fee.
          </p>
        </div>
        {noProvider ? (
          <div className="flex items-start gap-2 text-amber-400 text-xs bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>No wallet detected. Install <a href="https://metamask.io" target="_blank" rel="noreferrer" className="underline hover:text-amber-300">MetaMask</a> or open in your wallet's browser.</span>
          </div>
        ) : (
          <button
            onClick={connectWallet}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600/20 border border-amber-600/30 text-amber-400 font-semibold hover:bg-amber-600/30 transition-all text-sm"
          >
            <Wallet className="w-4 h-4" />
            Connect Wallet to Pay Fee
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3 text-sm">
        <div className="flex items-center gap-2 text-amber-400 font-semibold mb-2">
          <Coins className="w-4 h-4" />
          MUSE Service Fee Required
        </div>
        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Fee for this action</span>
            <span className="font-semibold text-amber-400">{parseFloat(feeDisplay).toLocaleString()} MUSE</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Your balance</span>
            <span className={`font-mono ${hasEnoughBalance ? "text-foreground" : "text-red-400"}`}>
              {balanceDisplay} MUSE
            </span>
          </div>
          {allowanceSufficient && (
            <div className="flex items-center gap-1 text-green-400 mt-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Fee approved</span>
            </div>
          )}
        </div>
      </div>

      {!hasEnoughBalance && (
        <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Insufficient MUSE balance. Get MUSE from the{" "}
          <a href="/token" className="underline hover:text-red-300">Get MUSE page</a>.
        </div>
      )}

      {!allowanceSufficient ? (
        <button
          onClick={() => {
            if (!museumTokenAddress) return;
            setApproving(true);
            writeApprove({
              address: museumTokenAddress as `0x${string}`,
              abi: MUSEUM_TOKEN_ABI,
              functionName: "approve",
              args: [museumTokenAddress as `0x${string}`, serviceFeeWei],
            });
          }}
          disabled={isApprovePending || isApproveConfirming || !hasEnoughBalance}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
        >
          {isApprovePending || isApproveConfirming ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {isApprovePending ? "Approve in wallet…" : "Confirming…"}
            </>
          ) : (
            <>
              <Coins className="w-4 h-4" />
              Approve {parseFloat(feeDisplay).toLocaleString()} MUSE Fee
            </>
          )}
        </button>
      ) : (
        <button
          onClick={onApproved}
          disabled={parentBusy}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
        >
          {parentBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {actionLabel}
        </button>
      )}
    </div>
  );
}
