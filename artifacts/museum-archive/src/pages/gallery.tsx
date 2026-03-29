import { useListArtifacts } from "@workspace/api-client-react";
import { ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { POLYGONSCAN_BASE } from "../lib/contract";

const FALLBACK_IMAGE = "/logo.svg";

export default function Gallery() {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const { data, isLoading } = useListArtifacts({ limit: 1000 });

  const artifacts = data?.artifacts ?? [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-lg">Loading gallery...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black py-12 px-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-12 text-center">
          Collection Gallery
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {artifacts.map((artifact, idx) => (
            <motion.div
              key={artifact.id}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              viewport={{ once: true }}
              className="group"
            >
              {/* Thumbnail */}
              <div className="bg-slate-900 rounded-lg overflow-hidden mb-3 border border-slate-800 hover:border-amber-500/50 transition-all aspect-square flex items-center justify-center">
                <img
                  src={failedImages[artifact.id] ? FALLBACK_IMAGE : artifact.imageUrl}
                  alt={artifact.title}
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [artifact.id]: true }))
                  }
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>

              {/* Title */}
              <h3 className="text-sm font-semibold text-white mb-1 truncate">
                {artifact.title}
              </h3>

              {/* SHA-256 Hash Link */}
              {artifact.sha256Hash && (
                <a
                  href={`${POLYGONSCAN_BASE}/tx/${artifact.sha256Hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-xs font-mono text-amber-400 hover:text-amber-300 transition-colors truncate group/link"
                  title={artifact.sha256Hash}
                >
                  <span className="truncate">
                    {artifact.sha256Hash.slice(0, 12)}…
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0 group-hover/link:translate-x-0.5 transition-transform" />
                </a>
              )}
            </motion.div>
          ))}
        </div>

        {artifacts.length === 0 && (
          <div className="text-center py-20 text-slate-400">
            No artifacts in the collection yet.
          </div>
        )}
      </div>
    </div>
  );
}
