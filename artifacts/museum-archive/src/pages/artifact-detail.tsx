import { useRoute, Link } from "wouter";
import { useOrg } from "../contexts/org-context";
import {
  useGetArtifact,
  useGetArtifactProvenance,
  useIngestArtifact,
  useUpdateArtifact,
} from "@workspace/api-client-react";
import {
  Fingerprint,
  Clock,
  Box,
  Link as LinkIcon,
  ShieldCheck,
  AlertCircle,
  ArrowRightLeft,
  Building,
  Sparkles,
  RefreshCw,
  History,
  ExternalLink,
  Loader2,
  Zap,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Copy,
  FileText,
  Eye,
  EyeOff,
  Pencil,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { MintButton } from "../components/MintButton";
import { EditArtifactPanel } from "../components/EditArtifactPanel";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "../contexts/auth-context";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const NO_IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23f0ece4'/%3E%3Crect x='60' y='60' width='480' height='480' fill='none' stroke='%23c8bfa8' stroke-width='4' rx='6'/%3E%3Crect x='90' y='90' width='420' height='420' fill='none' stroke='%23d8d0bc' stroke-width='1.5' rx='3'/%3E%3Cpath d='M240 260 L300 190 L360 260 L390 220 L450 310 H150 L210 250 Z' fill='%23d4c9b0' opacity='0.5'/%3E%3Ccircle cx='200' cy='230' r='28' fill='%23d4c9b0' opacity='0.5'/%3E%3Ctext x='300' y='380' font-family='Georgia%2Cserif' font-size='17' fill='%23a09880' text-anchor='middle'%3ENo Image on Record%3C%2Ftext%3E%3C%2Fsvg%3E";

function ProvenanceIcon({ type }: { type: string }) {
  switch (type) {
    case "MINTED": return <Sparkles className="w-4 h-4 text-emerald-400" />;
    case "TRANSFERRED": return <ArrowRightLeft className="w-4 h-4 text-blue-400" />;
    case "LOAN_INITIATED": return <Building className="w-4 h-4 text-amber-400" />;
    case "LOAN_CONCLUDED": return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
    case "METADATA_UPDATED": return <RefreshCw className="w-4 h-4 text-purple-400" />;
    case "NOTE": return <History className="w-4 h-4 text-blue-300" />;
    default: return <History className="w-4 h-4 text-muted-foreground" />;
  }
}

interface RelayResult {
  txHash: string;
  tokenId: number | null;
  explorerUrl: string;
}

export default function ArtifactDetail() {
  const [, params] = useRoute("/artifact/:id");
  const id = parseInt(params?.id || "0");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { isCurator, curatorToken } = useAuth();
  const { orgSlug } = useOrg();

  const { data: artifact, isLoading: loadingArtifact } = useGetArtifact(id);
  const { data: provenance, isLoading: loadingProv } = useGetArtifactProvenance(id);

  const ingestMutation = useIngestArtifact();
  const updateMutation = useUpdateArtifact();

  const [showIngest, setShowIngest] = useState(false);
  const [ingestStatus, setIngestStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [ingestMsg, setIngestMsg] = useState("");

  const [relayPhase, setRelayPhase] = useState<"idle" | "minting" | "done" | "error">("idle");
  const [relayResult, setRelayResult] = useState<RelayResult | null>(null);
  const [relayError, setRelayError] = useState("");
  const [showEditPanel, setShowEditPanel] = useState(false);

  if (loadingArtifact) {
    return <div className="h-96 rounded-2xl bg-card border border-border/50 animate-pulse" />;
  }

  if (!artifact) {
    return <div className="p-10 text-center">Artifact not found</div>;
  }

  const hasDemoCid = artifact.metadataCid?.startsWith("bafkreidemo");
  const isReadyToMint = !!artifact.metadataCid && !hasDemoCid;
  const isAlreadyMinted = !!artifact.tokenId;

  async function handleReIngest() {
    if (!artifact) return;
    setIngestStatus("running");
    setIngestMsg("");
    try {
      const result = await ingestMutation.mutateAsync({
        data: {
          inventoryNumber: artifact.inventoryNumber,
          title: artifact.title,
          artist: artifact.artist,
          dateDisplay: artifact.dateDisplay,
          dateStart: artifact.dateStart ?? undefined,
          dateEnd: artifact.dateEnd ?? undefined,
          classification: artifact.classification,
          medium: artifact.medium ?? undefined,
          dimensions: artifact.dimensions ?? undefined,
          description: artifact.description ?? undefined,
          imageUrl: artifact.imageUrl ?? undefined,
        },
      });

      await updateMutation.mutateAsync({
        id,
        data: {
          metadataCid: result.metadataCid,
        },
      });

      await queryClient.invalidateQueries({ queryKey: [`/api/artifacts/${id}`] });
      setIngestStatus("done");
      setIngestMsg(`New CID: ${result.metadataCid}`);
    } catch (err: unknown) {
      setIngestStatus("error");
      setIngestMsg(err instanceof Error ? err.message : "Ingest failed");
    }
  }

  async function handleGaslessMint() {
    setRelayPhase("minting");
    setRelayError("");
    try {
      const res = await fetch(`${BASE}/api/artifacts/${id}/relay-mint`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(curatorToken ? { Authorization: `Bearer ${curatorToken}` } : {}),
          ...(orgSlug ? { "x-org-slug": orgSlug } : {}),
        },
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      const data = await res.json() as RelayResult;
      setRelayResult(data);
      setRelayPhase("done");
      await queryClient.invalidateQueries({ queryKey: [`/api/artifacts/${id}`] });
      await queryClient.invalidateQueries({ queryKey: [`/api/artifacts/${id}/provenance`] });
      await queryClient.invalidateQueries({ queryKey: ["/api/artifacts"] });
    } catch (err: unknown) {
      setRelayError(err instanceof Error ? err.message : "Relay mint failed");
      setRelayPhase("error");
    }
  }

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="font-mono text-sm px-2.5 py-1 bg-white/5 border border-white/10 rounded-md text-muted-foreground">
              {artifact.inventoryNumber}
            </span>
            {artifact.onLoan ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-500/30 text-amber-400 text-sm font-semibold backdrop-blur-md">
                <AlertCircle className="w-3.5 h-3.5" /> On Loan
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-sm font-semibold backdrop-blur-md">
                <ShieldCheck className="w-3.5 h-3.5" /> In Vault
              </span>
            )}
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-semibold mb-2">{artifact.title}</h1>
          <p className="text-xl text-muted-foreground font-light">{artifact.artist}, {artifact.dateDisplay}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {isCurator && (
            <button
              onClick={() => setShowEditPanel(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-sm font-medium transition-all"
            >
              <Pencil className="w-4 h-4" />
              Edit Metadata
            </button>
          )}
          {isCurator && (
            <button
              onClick={async () => {
                const newVis = artifact.visibility === "private" ? "public" : "private";
                try {
                  await updateMutation.mutateAsync({ id, updateArtifactRequest: { visibility: newVis } });
                  await queryClient.invalidateQueries({ queryKey: [`/api/artifacts/${id}`] });
                  await queryClient.invalidateQueries({ queryKey: ["/api/artifacts"] });
                  toast({ title: newVis === "private" ? "Artifact set to Private" : "Artifact set to Public", description: newVis === "private" ? "This artifact is now hidden from public view." : "This artifact is now visible to the public." });
                } catch {
                  toast({ title: "Error", description: "Failed to update visibility.", variant: "destructive" });
                }
              }}
              disabled={updateMutation.isPending}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${artifact.visibility === "private" ? "border-slate-500/50 bg-slate-500/10 text-slate-300 hover:bg-slate-500/20" : "border-border bg-white/5 hover:bg-white/10 hover:border-primary/40"}`}
            >
              {artifact.visibility === "private" ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {artifact.visibility === "private" ? "Private" : "Public"}
            </button>
          )}
          <a
            href={`${BASE}/artifact/${id}/certificate`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-white/5 hover:bg-white/10 hover:border-primary/40 text-sm font-medium transition-all"
          >
            <FileText className="w-4 h-4" />
            Export Certificate
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl overflow-hidden border border-border bg-black shadow-2xl relative"
          >
            <img
              src={artifact.imageUrl || NO_IMAGE_PLACEHOLDER}
              alt={artifact.title}
              className="w-full aspect-[4/3] object-cover opacity-90"
              onError={(e) => { (e.target as HTMLImageElement).src = NO_IMAGE_PLACEHOLDER; }}
            />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><Box className="w-4 h-4" /> Classification</div>
              <div className="font-medium text-lg">{artifact.classification}</div>
            </div>
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><Clock className="w-4 h-4" /> Date Range</div>
              <div className="font-medium text-lg">{artifact.dateStart?.substring(0, 4)} – {artifact.dateEnd?.substring(0, 4)}</div>
            </div>
          </div>

          <div className="glass-panel p-5 md:p-8 rounded-2xl space-y-6">
            <h3 className="font-display text-xl font-medium border-b border-border/50 pb-4 flex items-center justify-between">
              Cryptographic Identity
              {artifact.tokenId && (
                <span className="text-xs font-sans font-medium px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Token #{artifact.tokenId}
                </span>
              )}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">SHA-256 Checksum</label>
                <div className="font-mono text-sm text-primary break-all bg-black/40 p-3 rounded-lg border border-border">
                  {artifact.sha256Hash || "Not yet computed"}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Metadata CID</label>
                  <a href={`https://gateway.pinata.cloud/ipfs/${artifact.metadataCid}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono text-sm text-foreground hover:text-primary transition-colors bg-black/40 p-3 rounded-lg border border-border truncate">
                    <LinkIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{artifact.metadataCid || "N/A"}</span>
                  </a>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Token ID</label>
                  <div className="font-mono text-sm bg-black/40 p-3 rounded-lg border border-border">
                    {artifact.tokenId ? <span className="text-foreground">{`#${artifact.tokenId}`}</span> : <span className="text-muted-foreground italic">Not yet minted</span>}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Smart Contract</label>
                {(() => {
                  const addr = artifact.contractAddress || "0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56";
                  const url = `https://amoy.polygonscan.com/address/${addr}`;
                  return (
                    <a href={url} target="_blank" rel="noreferrer" className="font-mono text-sm text-muted-foreground hover:text-primary bg-black/40 p-3 rounded-lg border border-border truncate flex items-center justify-between transition-colors group">
                      <span className="truncate">{addr.slice(0, 10)}…{addr.slice(-8)}</span>
                      <ExternalLink className="w-4 h-4 shrink-0 group-hover:text-primary ml-2" />
                    </a>
                  );
                })()}
              </div>

              {isCurator && (
                <div className="border-t border-border/50 pt-5">
                  <button
                    onClick={() => setShowIngest(v => !v)}
                    className="flex items-center justify-between w-full text-xs text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors mb-3"
                  >
                    <span className="flex items-center gap-2">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Update IPFS Data {hasDemoCid && <span className="text-amber-400">(Demo CID — ingest required)</span>}
                    </span>
                    {showIngest ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  <AnimatePresence>
                    {showIngest && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="bg-black/30 border border-border/60 rounded-xl p-4 space-y-3">
                          <p className="text-xs text-muted-foreground">
                            Re-runs the SHA-256 + IPFS pipeline for this artifact using its current metadata and saves the new CIDs to the database.
                          </p>
                          {ingestStatus === "done" && (
                            <div className="flex items-start gap-2 text-emerald-400 text-xs bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 font-mono break-all">
                              <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>{ingestMsg}</span>
                            </div>
                          )}
                          {ingestStatus === "error" && (
                            <div className="flex items-start gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>{ingestMsg}</span>
                            </div>
                          )}
                          <button
                            onClick={handleReIngest}
                            disabled={ingestStatus === "running"}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-border text-sm font-medium hover:bg-white/10 hover:border-primary/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {ingestStatus === "running" ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Computing…</>
                            ) : (
                              <><RotateCcw className="w-4 h-4" /> {ingestStatus === "done" ? "Re-run Ingest" : "Run Ingest"}</>
                            )}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {isCurator && (
                <div className="border-t border-border/50 pt-5 space-y-4">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider block">
                    On-Chain Minting
                  </label>

                  {!isAlreadyMinted && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Zap className="w-3.5 h-3.5 text-primary" />
                        <span className="text-foreground font-medium">Gasless Mint</span>
                        <span>— no wallet or MATIC required</span>
                      </div>

                      {relayPhase === "done" && relayResult && (
                        <div className="flex flex-col gap-2 text-emerald-400 text-xs bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                          <div className="flex items-center gap-1.5 font-medium">
                            <CheckCircle2 className="w-4 h-4" />
                            Minted — Token #{relayResult.tokenId}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <a href={relayResult.explorerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono hover:underline">
                              <ExternalLink className="w-3 h-3" />
                              View on Polygonscan
                            </a>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(relayResult.txHash);
                                toast({ title: "Copied", description: "Transaction hash copied to clipboard." });
                              }}
                              className="ml-auto p-1.5 rounded hover:bg-white/10 transition-colors"
                              title="Copy transaction hash"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}

                      {relayPhase === "error" && (
                        <div className="flex items-start gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <span>{relayError}</span>
                        </div>
                      )}

                      {relayPhase !== "done" && (
                        <button
                          onClick={handleGaslessMint}
                          disabled={!isReadyToMint || relayPhase === "minting"}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {relayPhase === "minting" ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Minting on-chain…</>
                          ) : (
                            <><Zap className="w-4 h-4" /> Gasless Mint</>
                          )}
                        </button>
                      )}

                      {!isReadyToMint && relayPhase !== "minting" && (
                        <p className="text-xs text-amber-400 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Run ingest first to generate a real IPFS CID
                        </p>
                      )}

                      <div className="border-t border-border/30 pt-3">
                        <div className="text-xs text-muted-foreground mb-2">Or mint with your own wallet (pays gas):</div>
                        <MintButton
                          artifactId={artifact.id}
                          inventoryNumber={artifact.inventoryNumber}
                          tokenId={artifact.tokenId}
                          metadataCid={artifact.metadataCid}
                          sha256Hash={artifact.sha256Hash}
                        />
                      </div>
                    </div>
                  )}

                  {isAlreadyMinted && (
                    <MintButton
                      artifactId={artifact.id}
                      inventoryNumber={artifact.inventoryNumber}
                      tokenId={artifact.tokenId}
                      metadataCid={artifact.metadataCid}
                      sha256Hash={artifact.sha256Hash}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="glass-panel rounded-2xl p-5 md:p-8 md:sticky md:top-8">
            <h3 className="font-display text-xl font-medium border-b border-border/50 pb-4 mb-6 flex items-center justify-between">
              Provenance Ledger
              <Fingerprint className="w-5 h-5 text-primary" />
            </h3>

            {loadingProv ? (
              <div className="space-y-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-border animate-pulse shrink-0" />
                    <div className="space-y-2 flex-1 pt-1">
                      <div className="h-4 bg-border rounded w-1/3 animate-pulse" />
                      <div className="h-3 bg-border rounded w-full animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : provenance?.events.length === 0 ? (
              <p className="text-muted-foreground text-center py-10">No events recorded.</p>
            ) : (
              <div className="relative border-l border-border/50 ml-4 space-y-8 pb-4">
                {provenance?.events.map((event, i) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="relative pl-8"
                  >
                    <div className="absolute -left-[17px] top-1 w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                      <ProvenanceIcon type={event.eventType} />
                    </div>

                    <div className="pt-1">
                      <div className="text-xs text-muted-foreground font-mono mb-1">
                        {format(new Date(event.createdAt), "MMM d, yyyy • HH:mm")}
                      </div>
                      <h4 className="text-sm font-medium text-foreground mb-1">
                        {event.eventType.replace(/_/g, " ")}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {event.description}
                      </p>

                      {event.txHash && (
                        <a href={`https://amoy.polygonscan.com/tx/${event.txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-xs font-mono text-primary hover:underline">
                          <LinkIcon className="w-3 h-3" />
                          {event.txHash.substring(0, 10)}…{event.txHash.substring(event.txHash.length - 8)}
                        </a>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {isCurator && (
        <EditArtifactPanel
          artifact={artifact}
          open={showEditPanel}
          onClose={() => setShowEditPanel(false)}
        />
      )}
    </div>
  );
}
