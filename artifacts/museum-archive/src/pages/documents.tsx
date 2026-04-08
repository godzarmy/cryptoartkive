import { useState, useRef, useCallback } from "react";
import { useAuth } from "../contexts/auth-context";
import { useUserAuth } from "../contexts/user-auth-context";
import { Layout } from "../components/layout";
import {
  FileText, Upload, CheckCircle, AlertCircle, ExternalLink,
  Loader2, Clock, FileBadge, FileSearch, Shield
} from "lucide-react";

const PINATA_GATEWAY = "https://gateway.pinata.cloud/ipfs/";
const POLYGONSCAN_BASE = "https://amoy.polygonscan.com";

const DOC_TYPES = [
  { value: "loan-agreement",    label: "Loan Agreement" },
  { value: "certificate",       label: "Certificate of Authenticity" },
  { value: "appraisal",         label: "Appraisal Report" },
  { value: "provenance-report", label: "Provenance Report" },
  { value: "condition-report",  label: "Condition Report" },
  { value: "other",             label: "Other" },
];

interface DocRecord {
  id: number;
  title: string;
  documentType: string;
  ipfsCid: string | null;
  sha256Hash: string | null;
  txHash: string | null;
  onChainDocId: number | null;
  fileSize: number | null;
  mimeType: string | null;
  createdAt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function DocTypeLabel({ type }: { type: string }) {
  const found = DOC_TYPES.find((t) => t.value === type);
  return <span className="text-xs text-muted-foreground capitalize">{found?.label ?? type}</span>;
}

function DocumentCard({ doc }: { doc: DocRecord }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border border-border/50 rounded-xl bg-white/[0.02] overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-start gap-4 px-5 py-4 text-left hover:bg-white/[0.03] transition-colors"
      >
        <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
          <FileText className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-semibold text-sm text-foreground truncate">{doc.title}</span>
            {doc.txHash && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border bg-green-500/10 text-green-400 border-green-500/20">
                <Shield className="w-3 h-3" /> On-Chain
              </span>
            )}
            {!doc.txHash && doc.ipfsCid && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border bg-blue-500/10 text-blue-400 border-blue-500/20">
                <FileBadge className="w-3 h-3" /> IPFS
              </span>
            )}
            {!doc.txHash && !doc.ipfsCid && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border bg-muted/20 text-muted-foreground border-border">
                Hash Only
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
            <DocTypeLabel type={doc.documentType} />
            {doc.fileSize && <span>{formatBytes(doc.fileSize)}</span>}
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(doc.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-border/30 pt-4 space-y-3">
          {doc.sha256Hash && (
            <div>
              <div className="text-xs text-muted-foreground mb-1">SHA-256 Hash</div>
              <code className="text-xs font-mono text-foreground/80 break-all block">{doc.sha256Hash}</code>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {doc.ipfsCid && (
              <a
                href={`${PINATA_GATEWAY}${doc.ipfsCid}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-white/5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <FileSearch className="w-3.5 h-3.5" />
                View on IPFS
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {doc.txHash && (
              <a
                href={`${POLYGONSCAN_BASE}/tx/${doc.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/30 bg-primary/5 hover:bg-primary/10 text-xs text-primary transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                View on Polygonscan
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          {doc.onChainDocId && (
            <div className="text-xs text-muted-foreground">On-chain Document ID: <span className="font-mono text-foreground">{doc.onChainDocId}</span></div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Documents({ orgSlug }: { orgSlug: string }) {
  const { isCurator, curatorKey } = useAuth();
  const { currentUser } = useUserAuth();

  const [docs, setDocs] = useState<DocRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState("other");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ success: boolean; message: string; doc?: DocRecord } | null>(null);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { "x-org-slug": orgSlug };
    if (currentUser) {
      const token = localStorage.getItem(`user_token_${orgSlug}`);
      if (token) headers["Authorization"] = `Bearer ${token}`;
    } else if (isCurator && curatorKey) {
      headers["x-curator-key"] = curatorKey;
    }
    return headers;
  }, [orgSlug, currentUser, isCurator, curatorKey]);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/documents", {
        headers: { "x-org-slug": orgSlug },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { documents: DocRecord[] };
      setDocs(data.documents);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [orgSlug]);

  if (!fetchedRef.current) {
    fetchedRef.current = true;
    fetchDocs();
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;
    setUploading(true);
    setUploadResult(null);

    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = "";
      const chunkSize = 8192;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const base64 = btoa(binary);

      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          title: title.trim(),
          documentType: docType,
          fileBase64: base64,
          filename: file.name,
          mimeType: file.type || "application/pdf",
        }),
      });

      if (res.status === 409) {
        const d = await res.json() as { error: string };
        setUploadResult({ success: false, message: d.error });
        return;
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(d.error ?? `HTTP ${res.status}`);
      }

      const data = await res.json() as { document: DocRecord; onChain: boolean };
      setUploadResult({
        success: true,
        message: data.onChain
          ? "Document uploaded to IPFS and registered on blockchain."
          : data.document.ipfsCid
          ? "Document uploaded to IPFS. On-chain registration not available."
          : "Document hashed and saved (IPFS unavailable).",
        doc: data.document,
      });
      setTitle("");
      setDocType("other");
      setFile(null);
      fetchDocs();
    } catch (err) {
      setUploadResult({ success: false, message: err instanceof Error ? err.message : "Upload failed" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout orgSlug={orgSlug}>
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-8">
        <div>
          <h1 className="text-2xl font-serif font-semibold text-foreground mb-1">Document Registry</h1>
          <p className="text-sm text-muted-foreground">
            Upload PDFs to IPFS and register their SHA-256 hash on the Polygon Amoy blockchain for tamper-proof provenance.
          </p>
        </div>

        {(isCurator || currentUser) && (
          <div className="border border-border/50 rounded-xl bg-white/[0.02] p-6">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Upload className="w-4 h-4 text-primary" />
              Register a Document
            </h2>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Loan Agreement — Monet 2024"
                  required
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  {DOC_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">PDF File (max 50 MB)</label>
                <div className="border-2 border-dashed border-border/50 rounded-xl p-6 text-center hover:border-primary/40 transition-colors cursor-pointer"
                  onClick={() => document.getElementById("doc-file-input")?.click()}
                >
                  {file ? (
                    <div className="flex items-center justify-center gap-3">
                      <FileText className="w-6 h-6 text-primary" />
                      <div className="text-left">
                        <div className="text-sm font-medium text-foreground">{file.name}</div>
                        <div className="text-xs text-muted-foreground">{formatBytes(file.size)}</div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Click to select a PDF</p>
                    </div>
                  )}
                  <input
                    id="doc-file-input"
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </div>
              </div>

              {uploadResult && (
                <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${uploadResult.success ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
                  {uploadResult.success ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{uploadResult.message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading || !file || !title.trim()}
                className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? "Registering…" : "Upload & Register on Blockchain"}
              </button>
            </form>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              Registered Documents
              {docs && <span className="text-muted-foreground font-normal">({docs.length})</span>}
            </h2>
            <button onClick={fetchDocs} className="text-xs text-muted-foreground hover:text-foreground transition-colors">Refresh</button>
          </div>

          {loading && (
            <div className="text-center py-12 text-muted-foreground text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading…
            </div>
          )}
          {fetchError && <p className="text-sm text-destructive text-center py-8">{fetchError}</p>}
          {!loading && docs?.length === 0 && (
            <div className="text-center py-12">
              <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No documents registered yet.</p>
              {(isCurator || currentUser) && (
                <p className="text-xs text-muted-foreground/60 mt-1">Upload a PDF above to get started.</p>
              )}
            </div>
          )}
          {!loading && docs && docs.length > 0 && (
            <div className="space-y-3">
              {docs.map((doc) => <DocumentCard key={doc.id} doc={doc} />)}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
