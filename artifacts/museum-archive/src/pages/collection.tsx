import { useListArtifacts } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Search, Filter, ShieldCheck, AlertCircle, X, ChevronLeft, ChevronRight, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/auth-context";

const CLASSIFICATIONS = ["All", "Painting", "Sculpture", "Photography", "Artifact", "Textile"];
const PAGE_LIMIT = 24;
const FALLBACK_IMAGE = "/logo.svg";

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function Collection() {
  const { isCurator } = useAuth();
  const [search, setSearch] = useState("");
  const [classification, setClassification] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const debouncedSearch = useDebounce(search, 300);
  const prevSearch = useRef(debouncedSearch);

  useEffect(() => {
    if (prevSearch.current !== debouncedSearch || classification !== "All") {
      setPage(1);
    }
    prevSearch.current = debouncedSearch;
  }, [debouncedSearch, classification]);

  const params = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(classification !== "All" ? { classification } : {}),
    page,
    limit: PAGE_LIMIT,
  };

  const { data, isLoading } = useListArtifacts(params);

  const artifacts = data?.artifacts ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_LIMIT);
  const hasActiveFilter = debouncedSearch || classification !== "All";

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-semibold mb-2">The Collection</h1>
          <p className="text-muted-foreground">Immutable cryptographic registry of institutional artifacts.</p>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search title, artist, inventory..." 
              className="w-full pl-10 pr-8 py-2 bg-background border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button 
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors text-sm font-medium ${showFilters || classification !== "All" ? "border-primary/50 text-primary bg-primary/5" : "border-border hover:bg-white/5"}`}
          >
            <Filter className="w-4 h-4" />
            Filters
            {classification !== "All" && <span className="w-2 h-2 rounded-full bg-primary" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-2 flex-wrap pb-2">
              <span className="text-xs text-muted-foreground mr-2 uppercase tracking-wider">Classification:</span>
              {CLASSIFICATIONS.map(c => (
                <button
                  key={c}
                  onClick={() => setClassification(c)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${classification === c ? "bg-primary/10 border-primary/40 text-primary" : "border-border text-muted-foreground hover:border-border/80 hover:text-foreground"}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-96 rounded-xl bg-card border border-border/50 animate-pulse" />
          ))}
        </div>
      ) : artifacts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-2xl bg-white/[0.02]">
          <ShieldCheck className="w-16 h-16 text-muted-foreground mb-4" strokeWidth={1} />
          {hasActiveFilter ? (
            <>
              <h3 className="text-xl font-display font-medium mb-2">No Results Found</h3>
              <p className="text-muted-foreground max-w-md mb-6">No artifacts match your search. Try a different term or clear the filters.</p>
              <button onClick={() => { setSearch(""); setClassification("All"); }} className="px-6 py-3 bg-white/5 border border-border font-medium rounded-lg hover:bg-white/10 transition-all text-sm">
                Clear Filters
              </button>
            </>
          ) : (
            <>
              <h3 className="text-xl font-display font-medium mb-2">No Artifacts Registered</h3>
              <p className="text-muted-foreground max-w-md mb-6">The institutional archive is currently empty. Begin by registering the first artwork to the immutable ledger.</p>
              <Link href="/register" className="px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)]">
                Register First Artifact
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <p>
              Showing {(page - 1) * PAGE_LIMIT + 1}–{Math.min(page * PAGE_LIMIT, total)} of {total} artifact{total !== 1 ? "s" : ""}
              {debouncedSearch && <> matching "<span className="text-foreground">{debouncedSearch}</span>"</>}
            </p>
            {totalPages > 1 && (
              <span className="font-mono text-xs">Page {page} of {totalPages}</span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {artifacts.map((artifact, index) => (
              <motion.div 
                key={artifact.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <Link href={`/artifact/${artifact.id}`} className="block group">
                  <div className="bg-card rounded-xl border border-border/50 overflow-hidden hover:border-primary/50 transition-all duration-500 hover:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] flex flex-col h-full">
                    <div className="relative aspect-[4/3] overflow-hidden bg-black/50">
                      <img 
                        src={failedImages[artifact.id] ? FALLBACK_IMAGE : (artifact.imageUrl || FALLBACK_IMAGE)}
                        alt={artifact.title}
                        onError={() => setFailedImages(prev => ({ ...prev, [artifact.id]: true }))}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      
                      <div className="absolute top-3 left-3 flex gap-2">
                        {artifact.onLoan ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-semibold backdrop-blur-md">
                            <AlertCircle className="w-3 h-3" />
                            On Loan
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold backdrop-blur-md">
                            <ShieldCheck className="w-3 h-3" />
                            Vault
                          </div>
                        )}
                        {isCurator && (artifact.visibility as any) === "private" && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-500/20 border border-slate-500/30 text-slate-300 text-xs font-semibold backdrop-blur-md">
                            <EyeOff className="w-3 h-3" />
                            Private
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="text-xs font-mono text-primary mb-2 opacity-80">
                        {artifact.inventoryNumber}
                      </div>
                      <h3 className="font-display text-lg font-medium leading-tight mb-1 group-hover:text-primary transition-colors line-clamp-2">
                        {artifact.title}
                      </h3>
                      <p className="text-muted-foreground text-sm mb-4">
                        {artifact.artist}, {artifact.dateDisplay}
                      </p>
                      
                      <div className="mt-auto pt-4 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                        <span>{artifact.classification}</span>
                        <span className={`font-mono px-2 py-1 rounded ${artifact.sha256Hash ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5"}`}>
                          {artifact.sha256Hash ? "Ingested" : "Pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 7) {
                    pageNum = i + 1;
                  } else if (page <= 4) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 3) {
                    pageNum = totalPages - 6 + i;
                  } else {
                    pageNum = page - 3 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`w-9 h-9 rounded-lg text-sm font-mono font-medium transition-all ${pageNum === page ? "bg-primary text-black" : "hover:bg-white/5 text-muted-foreground border border-transparent hover:border-border"}`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
