import { useState, useEffect } from "react";
import {
  useAccount,
  useDisconnect,
  useWriteContract,
  useWaitForTransactionReceipt,
  useSwitchChain,
} from "wagmi";
import { useWalletConnect } from "@/hooks/use-wallet-connect";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Wallet, Zap, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";
import { CONTRACT_ADDRESS, CONTRACT_ABI, POLYGON_AMOY_CHAIN_ID, POLYGONSCAN_BASE } from "../lib/contract";
import { useAuth } from "../contexts/auth-context";
import { useToast } from "../contexts/toast-context";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface ArtifactMintProps {
  artifactId: number;
  inventoryNumber: string;
  tokenId: number | null | undefined;
  metadataCid: string | null | undefined;
  sha256Hash: string | null | undefined;
  onMinted?: () => void;
}

type MintPhase = "idle" | "switching" | "signing" | "confirming" | "saving" | "done" | "error";

export function MintButton({
  artifactId,
  inventoryNumber,
  tokenId,
  metadataCid,
  sha256Hash,
  onMinted,
}: ArtifactMintProps) {
  const queryClient = useQueryClient();
  const { curatorToken } = useAuth();
  const { address, isConnected, chainId } = useAccount();
  const { connectWallet, isPending: isConnecting, noProvider } = useWalletConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const { showToast } = useToast();

  const [phase, setPhase] = useState<MintPhase>("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [mintedTokenId, setMintedTokenId] = useState<number | null>(null);
  const [txHashState, setTxHashState] = useState<`0x${string}` | undefined>();

  const { writeContract, data: txHash, error: writeError } = useWriteContract();

  const { data: receipt, isSuccess: txConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: POLYGON_AMOY_CHAIN_ID,
  });

  const isAlreadyMinted = !!(tokenId ?? mintedTokenId);
  const displayTokenId = mintedTokenId ?? tokenId;

  const isDemoHash = metadataCid?.startsWith("bafkreidemo");
  const isReadyToMint = !!metadataCid && !isDemoHash && !!sha256Hash;
  const isWrongChain = isConnected && chainId !== POLYGON_AMOY_CHAIN_ID;

  useEffect(() => {
    if (writeError && phase === "signing") {
      const msg = writeError.message?.split("\n")[0] ?? "Transaction rejected";
      const displayMsg = msg.length > 120 ? msg.substring(0, 120) + "…" : msg;
      setErrorMsg(displayMsg);
      setPhase("error");
      showToast(`Mint failed: ${displayMsg}`, "error");
    }
  }, [writeError, phase, showToast]);

  useEffect(() => {
    if (!txConfirmed || !receipt || phase !== "confirming") return;

    setPhase("saving");
    showToast("Extracting token ID from blockchain…", "info");

    (async () => {
      try {
        let extractedTokenId: number | null = null;

        for (const log of receipt.logs) {
          if (
            log.address.toLowerCase() === CONTRACT_ADDRESS.toLowerCase() &&
            log.topics.length >= 2
          ) {
            extractedTokenId = Number(BigInt(log.topics[1]!));
            break;
          }
        }

        if (!extractedTokenId) {
          throw new Error("Could not extract token ID from transaction logs");
        }

        showToast(`Token #${extractedTokenId} minted! Saving to records…`, "info");

        const base = `${BASE}/api/artifacts/${artifactId}/provenance`;
        const response = await fetch(base, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(curatorToken ? { Authorization: `Bearer ${curatorToken}` } : {}),
          },
          body: JSON.stringify({
            eventType: "MINTED",
            description: `ERC-721 token minted on Polygon Amoy. Inventory: ${inventoryNumber}${extractedTokenId ? ` → Token #${extractedTokenId}` : ""}.`,
            txHash: receipt.transactionHash,
            fromAddress: address,
            tokenId: extractedTokenId ?? undefined,
            contractAddress: CONTRACT_ADDRESS,
          }),
        });

        if (!response.ok) {
          const body = await response.json().catch(() => ({ error: "Unknown error" }));
          throw new Error(body.error || "Failed to save provenance record");
        }

        setMintedTokenId(extractedTokenId);
        setTxHashState(receipt.transactionHash);
        setPhase("done");
        showToast(`Successfully minted token #${extractedTokenId}!`, "success");

        await queryClient.invalidateQueries({ queryKey: [`/api/artifacts/${artifactId}`] });
        await queryClient.invalidateQueries({ queryKey: ["/api/artifacts"] });
        onMinted?.();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setErrorMsg("Mint confirmed on-chain but failed to save. The token is in the blockchain. Refresh to verify.");
        setPhase("error");
        showToast(`Blockchain saved but records failed: ${msg}`, "error", 0);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txConfirmed, receipt, phase, artifactId, inventoryNumber, address, queryClient, onMinted, curatorToken, showToast]);

  useEffect(() => {
    if (txHash && phase === "signing") {
      setPhase("confirming");
      showToast(`Transaction sent: ${txHash.slice(0, 10)}…`, "info");
    }
  }, [txHash, phase, showToast]);

  async function handleMint() {
    if (!isConnected) return;
    if (isWrongChain) {
      setPhase("switching");
      showToast("Switching to Polygon Amoy…", "info");
      switchChain({ chainId: POLYGON_AMOY_CHAIN_ID });
      return;
    }

    setPhase("signing");
    setErrorMsg("");
    showToast("Please sign the transaction in your wallet…", "info");

    const tokenUri = `ipfs://${metadataCid}`;

    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "archiveArtifact",
      args: [tokenUri, inventoryNumber],
      chainId: POLYGON_AMOY_CHAIN_ID,
    });
  }

  if (isAlreadyMinted) {
    const txUrl = txHashState
      ? `${POLYGONSCAN_BASE}/tx/${txHashState}`
      : undefined;
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-emerald-400 font-medium">
          <CheckCircle2 className="w-4 h-4" />
          <span>Minted — Token #{displayTokenId}</span>
        </div>
        {txUrl && (
          <a
            href={txUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            View on Polygonscan
          </a>
        )}
        {isConnected && (
          <button
            onClick={() => disconnect()}
            className="block text-xs text-muted-foreground hover:text-foreground transition-colors mt-1"
          >
            Disconnect {address?.slice(0, 6)}…{address?.slice(-4)}
          </button>
        )}
      </div>
    );
  }

  if (!isConnected) {
    if (noProvider) {
      return (
        <div className="flex items-start gap-2 text-amber-400 text-xs bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>No wallet detected. Install <a href="https://metamask.io" target="_blank" rel="noreferrer" className="underline hover:text-amber-300">MetaMask</a> or open this page in your wallet's browser.</span>
        </div>
      );
    }
    return (
      <button
        onClick={connectWallet}
        disabled={isConnecting}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-all text-sm font-medium disabled:opacity-50"
      >
        {isConnecting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Wallet className="w-4 h-4" />
        )}
        {isConnecting ? "Connecting…" : "Connect Wallet"}
      </button>
    );
  }

  if (!isReadyToMint) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-amber-400 text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Run Ingest to generate a real IPFS CID before minting</span>
        </div>
        <button
          onClick={() => disconnect()}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Disconnect {address?.slice(0, 6)}…{address?.slice(-4)}
        </button>
      </div>
    );
  }

  if (isWrongChain) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-amber-400 text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Switch wallet to Polygon Amoy Testnet</span>
        </div>
        <button
          onClick={() => switchChain({ chainId: POLYGON_AMOY_CHAIN_ID })}
          disabled={isSwitching}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-all text-sm font-medium disabled:opacity-50"
        >
          {isSwitching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
          {isSwitching ? "Switching…" : "Switch to Amoy"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground font-mono">
        {address?.slice(0, 8)}…{address?.slice(-6)}
      </div>

      {phase === "error" && (
        <div className="flex items-start gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg p-3">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        onClick={handleMint}
        disabled={phase === "signing" || phase === "confirming" || phase === "saving"}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {phase === "signing" && <Loader2 className="w-4 h-4 animate-spin" />}
        {phase === "confirming" && <Loader2 className="w-4 h-4 animate-spin" />}
        {phase === "saving" && <Loader2 className="w-4 h-4 animate-spin" />}
        {phase === "idle" || phase === "error" ? <Zap className="w-4 h-4" /> : null}
        {phase === "idle" || phase === "error" ? "Mint to Blockchain" : null}
        {phase === "signing" ? "Sign in Wallet…" : null}
        {phase === "confirming" ? "Confirming on-chain…" : null}
        {phase === "saving" ? "Saving token ID…" : null}
      </button>

      <button
        onClick={() => disconnect()}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        Disconnect wallet
      </button>
    </div>
  );
}
