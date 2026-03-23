import { useRoute, Link } from "wouter";
import { useGetArtifact, useGetArtifactProvenance } from "@workspace/api-client-react";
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
  ExternalLink
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { MintButton } from "../components/MintButton";

function ProvenanceIcon({ type }: { type: string }) {
  switch (type) {
    case 'MINTED': return <Sparkles className="w-4 h-4 text-emerald-400" />;
    case 'TRANSFERRED': return <ArrowRightLeft className="w-4 h-4 text-blue-400" />;
    case 'LOAN_INITIATED': return <Building className="w-4 h-4 text-amber-400" />;
    case 'LOAN_CONCLUDED': return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
    case 'METADATA_UPDATED': return <RefreshCw className="w-4 h-4 text-purple-400" />;
    default: return <History className="w-4 h-4 text-muted-foreground" />;
  }
}

export default function ArtifactDetail() {
  const [, params] = useRoute("/artifact/:id");
  const id = parseInt(params?.id || "0");
  
  const { data: artifact, isLoading: loadingArtifact } = useGetArtifact(id);
  const { data: provenance, isLoading: loadingProv } = useGetArtifactProvenance(id);

  if (loadingArtifact) {
    return <div className="h-96 rounded-2xl bg-card border border-border/50 animate-pulse" />;
  }

  if (!artifact) {
    return <div className="p-10 text-center">Artifact not found</div>;
  }

  return (
    <div className="max-w-6xl mx-auto pb-20">
      
      {/* Header */}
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Image & Details */}
        <div className="lg:col-span-7 space-y-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl overflow-hidden border border-border bg-black shadow-2xl relative"
          >
            {/* Museum aesthetic image placeholder */}
            <img 
              src={artifact.imageUrl || "https://images.unsplash.com/photo-1572949645841-094f3a9c4c94?w=1200&q=80"} 
              alt={artifact.title}
              className="w-full aspect-[4/3] object-cover opacity-90"
            />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><Box className="w-4 h-4"/> Classification</div>
              <div className="font-medium text-lg">{artifact.classification}</div>
            </div>
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><Clock className="w-4 h-4"/> Date Range</div>
              <div className="font-medium text-lg">{artifact.dateStart?.substring(0,4)} - {artifact.dateEnd?.substring(0,4)}</div>
            </div>
          </div>

          <div className="glass-panel p-8 rounded-2xl space-y-6">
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
                  {artifact.sha256Hash || "Pending Computation"}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Metadata CID</label>
                  <a href={`https://gateway.pinata.cloud/ipfs/${artifact.metadataCid}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-mono text-sm text-foreground hover:text-primary transition-colors bg-black/40 p-3 rounded-lg border border-border truncate">
                    <LinkIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{artifact.metadataCid || "N/A"}</span>
                  </a>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1 block">Token ID</label>
                  <div className="font-mono text-sm text-foreground bg-black/40 p-3 rounded-lg border border-border">
                    {artifact.tokenId ? `#${artifact.tokenId}` : "Unminted"}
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

              <div className="border-t border-border/50 pt-5">
                <label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
                  On-Chain Minting
                </label>
                <MintButton
                  artifactId={artifact.id}
                  inventoryNumber={artifact.inventoryNumber}
                  tokenId={artifact.tokenId}
                  metadataCid={artifact.metadataCid}
                  sha256Hash={artifact.sha256Hash}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Provenance */}
        <div className="lg:col-span-5">
          <div className="glass-panel rounded-2xl p-8 sticky top-8">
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
                        {event.eventType.replace('_', ' ')}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {event.description}
                      </p>
                      
                      {event.txHash && (
                        <a href={`https://amoy.polygonscan.com/tx/${event.txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-xs font-mono text-primary hover:underline">
                          <LinkIcon className="w-3 h-3" />
                          {event.txHash.substring(0, 10)}...{event.txHash.substring(event.txHash.length - 8)}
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
    </div>
  );
}
