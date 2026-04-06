import { useState, useRef } from "react";
import { useLocation, Link } from "wouter";
import { useCreateArtifact, useIngestArtifact, useBulkCreateArtifacts, useValidateCsv, ApiError } from "@workspace/api-client-react";
import type { CreateArtifactRequest, ValidateCsvRowResult } from "@workspace/api-client-react";
import { Fingerprint, Link as LinkIcon, CheckCircle2, ArrowRight, X, ImageIcon, ChevronDown, Upload, Download, AlertCircle, FileSpreadsheet, Layers, Loader2, Lock, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "../contexts/auth-context";
import { ServiceFeeApproval } from "@/components/ServiceFeeApproval";

interface IngestResult {
  sha256Hash: string;
  imageCid: string | null;
  metadataCid: string;
  tokenUri: string;
  ipfsEnabled: boolean;
}

const TABS = [
  { id: "core", label: "Core" },
  { id: "admin", label: "Administrative" },
  { id: "technical", label: "Technical" },
  { id: "installation", label: "Installation" },
  { id: "preservation", label: "Preservation" },
] as const;

type TabId = typeof TABS[number]["id"];

const CLASSIFICATIONS = [
  "Painting", "Sculpture", "Photography", "Artifact", "Textile", "Print",
  "Drawing", "Video", "Software", "Interactive Installation", "New Media",
  "Performance Documentation", "Other",
];

const ACQUISITION_METHODS = [
  "", "Gift", "Purchase", "Commission", "Bequest", "Exchange", "Transfer", "Unknown",
];

const COPYRIGHT_STATUSES = [
  "", "Public Domain", "In Copyright", "In Copyright – EU Orphan Work",
  "Creative Commons BY", "Creative Commons BY-SA", "Creative Commons BY-NC",
  "Rights Undetermined", "Other",
];

const AUDIO_FORMATS = [
  "", "Mono", "Stereo", "5.1 Surround", "7.1 Surround", "Quadraphonic", "None", "Other",
];

const OBSOLESCENCE_RISKS = [
  "", "Low", "Medium", "High", "Critical", "Unknown",
];

const inputCls = "w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm";
const selectCls = "w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm appearance-none cursor-pointer";
const textareaCls = "w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm resize-none";
const labelCls = "text-sm font-medium text-muted-foreground";
const fieldCls = "space-y-2";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className={fieldCls}>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground/60">{hint}</p>}
    </div>
  );
}

function SelectField({ label, value, onChange, options, hint }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <div className="relative">
        <select value={value} onChange={e => onChange(e.target.value)} className={selectCls}>
          {options.map(o => (
            <option key={o} value={o} style={{ background: "#0a0a0a" }}>{o || "— Select —"}</option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
    </Field>
  );
}

function TextArea({ label, value, onChange, placeholder, rows = 3, hint }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={textareaCls}
      />
    </Field>
  );
}

const EMPTY_FORM = {
  inventoryNumber: "INV-" + Math.floor(Math.random() * 10000),
  title: "",
  artist: "",
  dateDisplay: "",
  classification: "Painting",
  visibility: "public" as "public" | "private",
  medium: "",
  dimensions: "",
  description: "",
  imageUrl: "",
  // Admin
  accessionDate: "",
  acquisitionMethod: "",
  donorSource: "",
  creditLine: "",
  copyrightStatus: "",
  licensingAgreements: "",
  // Technical
  masterFileFormat: "",
  codecBitrate: "",
  resolutionAspectRatio: "",
  frameRate: "",
  audioFormat: "",
  osRequirements: "",
  softwareDependencies: "",
  hardwareSpecs: "",
  // Installation
  artistIntent: "",
  installationRequirements: "",
  equipmentList: "",
  interactivityDescription: "",
  spaceRequirements: "",
  // Preservation
  conditionReport: "",
  obsolescenceRisk: "",
  migrationHistory: "",
  emulationStrategy: "",
  mediaLifeExpectancy: "",
  backupStorageLocation: "",
};

const CSV_COLUMNS = [
  "inventoryNumber", "title", "artist", "dateDisplay", "classification",
  "medium", "dimensions", "description", "dateStart", "dateEnd", "imageUrl",
  "accessionDate", "acquisitionMethod", "donorSource", "creditLine",
  "copyrightStatus", "licensingAgreements",
  "masterFileFormat", "codecBitrate", "resolutionAspectRatio", "frameRate",
  "audioFormat", "osRequirements", "softwareDependencies", "hardwareSpecs",
  "artistIntent", "installationRequirements", "equipmentList",
  "interactivityDescription", "spaceRequirements",
  "conditionReport", "obsolescenceRisk", "migrationHistory",
  "emulationStrategy", "mediaLifeExpectancy", "backupStorageLocation",
] as const;

function downloadCsvTemplate() {
  const header = CSV_COLUMNS.join(",");
  const example = [
    `INV-001,"Untitled (Blue)",Jane Artist,"c. 1998",Painting,"Oil on canvas","50 × 70 cm","A seminal work","1998","1998","https://example.com/img1.jpg","1999-04-15",Gift,"Bequest of Jane Smith","Museum Fund 2001","In Copyright","Exhibition rights only","","","","","","","","","","","","","","Good","Low","None","","50 years (LTO-9 tape)","/vault/INV-001"`,
    `INV-002,Cascade,John Smith,2005,Sculpture,Bronze,"30 × 20 × 20 cm","Vertical bronze sculpture","2005","","","2006-01-10",Purchase,"Acquired at Christie's","Purchase Fund 2006","Public Domain","","","","","","","","","","","","","","","Very Good","Low","","","",""`
  ].join("\n");
  const blob = new Blob([header + "\n" + example], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cryptoartkive_import_template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function RegisterArtwork() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isCurator } = useAuth();

  const ingestMutation = useIngestArtifact();
  const createMutation = useCreateArtifact();
  const bulkMutation = useBulkCreateArtifacts();
  const validateCsvMutation = useValidateCsv();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [isImageProcessing, setIsImageProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("core");
  const [consentChecked, setConsentChecked] = useState(false);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [ingestResult, setIngestResult] = useState<IngestResult | null>(null);

  // Bulk Import mode
  const [mode, setMode] = useState<"single" | "import">("single");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [serverValidation, setServerValidation] = useState<{ rows: ValidateCsvRowResult[]; validCount: number; invalidCount: number; hasErrors: boolean } | null>(null);
  const [importResult, setImportResult] = useState<{ succeeded: number; failed: number; errors: Array<{ row: number; inventoryNumber: string; error: string }> } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  if (!isCurator) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 md:mb-10">
          <h1 className="text-3xl md:text-4xl font-display font-semibold mb-2">Register Artifact</h1>
          <p className="text-muted-foreground">Establish the digital surrogate and cryptographic provenance.</p>
        </div>
        <div className="glass-panel rounded-2xl p-12 flex flex-col items-center gap-5 text-center">
          <div className="w-14 h-14 rounded-full bg-white/5 border border-border flex items-center justify-center">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-medium mb-1">Curator Access Required</h2>
            <p className="text-sm text-muted-foreground">Log in as a curator using the sidebar to register artifacts.</p>
          </div>
        </div>
      </div>
    );
  }

  const handleCsvFile = (file: File) => {
    setCsvFile(file);
    setServerValidation(null);
    setImportResult(null);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      try {
        const result = await validateCsvMutation.mutateAsync({ data: { csvText: text } });
        setServerValidation(result);
        if (result.invalidCount > 0) {
          toast({ title: `${result.invalidCount} row${result.invalidCount > 1 ? "s" : ""} have errors`, description: "Fix the issues shown in the preview table before importing.", variant: "destructive" });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Validation failed";
        toast({ title: "CSV Validation Failed", description: msg, variant: "destructive" });
        setCsvFile(null);
        if (csvInputRef.current) csvInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleCsvInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleCsvFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".csv") || file.type === "text/csv")) handleCsvFile(file);
    else toast({ title: "Invalid file", description: "Please drop a .csv file.", variant: "destructive" });
  };

  const handleBulkImport = async () => {
    if (!consentChecked) {
      toast({ title: "Acknowledgment required", description: "You must accept the Terms of Service before importing artifacts to the blockchain.", variant: "destructive" });
      return;
    }
    if (!serverValidation || serverValidation.hasErrors) {
      toast({ title: "Validation errors", description: "Resolve all errors before importing.", variant: "destructive" });
      return;
    }
    const nv = (v: string | null | undefined): string | null | undefined => v || undefined;
    const apiRows: CreateArtifactRequest[] = serverValidation.rows.map(r => ({
      inventoryNumber: r.inventoryNumber,
      title: r.title,
      artist: r.artist,
      dateDisplay: r.dateDisplay,
      classification: r.classification || "Artifact",
      medium: nv(r.medium),
      dimensions: nv(r.dimensions),
      description: nv(r.description),
      dateStart: nv(r.dateStart),
      dateEnd: nv(r.dateEnd),
      imageUrl: nv(r.imageUrl),
      accessionDate: nv(r.accessionDate),
      acquisitionMethod: nv(r.acquisitionMethod),
      donorSource: nv(r.donorSource),
      creditLine: nv(r.creditLine),
      copyrightStatus: nv(r.copyrightStatus),
      licensingAgreements: nv(r.licensingAgreements),
      masterFileFormat: nv(r.masterFileFormat),
      codecBitrate: nv(r.codecBitrate),
      resolutionAspectRatio: nv(r.resolutionAspectRatio),
      frameRate: nv(r.frameRate),
      audioFormat: nv(r.audioFormat),
      osRequirements: nv(r.osRequirements),
      softwareDependencies: nv(r.softwareDependencies),
      hardwareSpecs: nv(r.hardwareSpecs),
      artistIntent: nv(r.artistIntent),
      installationRequirements: nv(r.installationRequirements),
      equipmentList: nv(r.equipmentList),
      interactivityDescription: nv(r.interactivityDescription),
      spaceRequirements: nv(r.spaceRequirements),
      conditionReport: nv(r.conditionReport),
      obsolescenceRisk: nv(r.obsolescenceRisk),
      migrationHistory: nv(r.migrationHistory),
      emulationStrategy: nv(r.emulationStrategy),
      mediaLifeExpectancy: nv(r.mediaLifeExpectancy),
      backupStorageLocation: nv(r.backupStorageLocation),
    }));
    try {
      const result = await bulkMutation.mutateAsync({ data: { rows: apiRows } });
      setImportResult(result);
      if (result.succeeded > 0) {
        toast({ title: "Import Complete", description: `${result.succeeded} artifact${result.succeeded !== 1 ? "s" : ""} registered successfully.` });
      }
      if (result.failed > 0) {
        toast({ title: "Import Blocked", description: "Conflicts detected. See errors below.", variant: "destructive" });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const data = err.data as { succeeded: number; failed: number; errors: Array<{ row: number; inventoryNumber: string; error: string }> } | null;
        if (data && data.errors) {
          setImportResult(data);
          toast({ title: "Import Blocked", description: `${data.failed} conflict${data.failed !== 1 ? "s" : ""} detected — no artifacts were imported. See errors below.`, variant: "destructive" });
          return;
        }
      }
      const msg = err instanceof Error ? err.message : "Import failed";
      toast({ title: "Import Failed", description: msg, variant: "destructive" });
    }
  };

  const resetImport = () => {
    setCsvFile(null);
    setServerValidation(null);
    setImportResult(null);
    if (csvInputRef.current) csvInputRef.current.value = "";
  };

  const set = (key: keyof typeof EMPTY_FORM) => (value: string) =>
    setFormData(prev => ({ ...prev, [key]: value }));

  const compressImage = (dataUrl: string, maxPx = 1200, quality = 0.82): Promise<string> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = dataUrl;
    });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const MAX_FILE_MB = 20;
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast({ title: "File too large", description: `Please select an image under ${MAX_FILE_MB} MB.`, variant: "destructive" });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setImageFile(file);
    setImagePreviewUrl("");
    setImageBase64("");
    setIsImageProcessing(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const raw = ev.target?.result as string;
        const compressed = await compressImage(raw);
        const base64 = compressed.split(",")[1];
        setImagePreviewUrl(compressed);
        setImageBase64(base64);
        setFormData(prev => ({ ...prev, imageUrl: compressed }));
      } catch {
        const raw = ev.target?.result as string;
        setImagePreviewUrl(raw);
        setImageBase64(raw.split(",")[1]);
        setFormData(prev => ({ ...prev, imageUrl: raw }));
      } finally {
        setIsImageProcessing(false);
      }
    };
    reader.onerror = () => setIsImageProcessing(false);
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImagePreviewUrl("");
    setImageBase64("");
    setIsImageProcessing(false);
    setFormData(prev => ({ ...prev, imageUrl: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleIngest = async () => {
    if (!consentChecked) {
      toast({ title: "Acknowledgment required", description: "You must read and accept the Terms of Service before provisioning data to the blockchain.", variant: "destructive" });
      return;
    }
    if (!formData.title || !formData.artist) {
      toast({ title: "Missing fields", description: "Title and artist are required.", variant: "destructive" });
      return;
    }
    try {
      const result = await ingestMutation.mutateAsync({
        data: {
          inventoryNumber: formData.inventoryNumber,
          title: formData.title,
          artist: formData.artist,
          dateDisplay: formData.dateDisplay,
          classification: formData.classification,
          medium: formData.medium || undefined,
          dimensions: formData.dimensions || undefined,
          imageUrl: formData.imageUrl || undefined,
          imageBase64: imageBase64 || undefined,
        }
      });
      setIngestResult(result as IngestResult);
      toast({ title: "Ingestion Complete", description: "Cryptographic hash and IPFS CIDs generated." });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "An error occurred";
      toast({ title: "Ingestion Failed", description: msg, variant: "destructive" });
    }
  };

  const handleRegister = async () => {
    if (!consentChecked) {
      toast({ title: "Acknowledgment required", description: "You must accept the Terms of Service before registering to the blockchain.", variant: "destructive" });
      return;
    }
    if (!ingestResult) {
      toast({ title: "Ingestion required", description: "Run Data Ingestion before registering.", variant: "destructive" });
      return;
    }
    try {
      const payload = {
        ...formData,
        sha256Hash: ingestResult.sha256Hash,
        imageCid: ingestResult.imageCid ?? undefined,
        metadataCid: ingestResult.metadataCid,
        accessionDate: formData.accessionDate || undefined,
        acquisitionMethod: formData.acquisitionMethod || undefined,
        donorSource: formData.donorSource || undefined,
        creditLine: formData.creditLine || undefined,
        copyrightStatus: formData.copyrightStatus || undefined,
        licensingAgreements: formData.licensingAgreements || undefined,
        masterFileFormat: formData.masterFileFormat || undefined,
        codecBitrate: formData.codecBitrate || undefined,
        resolutionAspectRatio: formData.resolutionAspectRatio || undefined,
        frameRate: formData.frameRate || undefined,
        audioFormat: formData.audioFormat || undefined,
        osRequirements: formData.osRequirements || undefined,
        softwareDependencies: formData.softwareDependencies || undefined,
        hardwareSpecs: formData.hardwareSpecs || undefined,
        artistIntent: formData.artistIntent || undefined,
        installationRequirements: formData.installationRequirements || undefined,
        equipmentList: formData.equipmentList || undefined,
        interactivityDescription: formData.interactivityDescription || undefined,
        spaceRequirements: formData.spaceRequirements || undefined,
        conditionReport: formData.conditionReport || undefined,
        obsolescenceRisk: formData.obsolescenceRisk || undefined,
        migrationHistory: formData.migrationHistory || undefined,
        emulationStrategy: formData.emulationStrategy || undefined,
        mediaLifeExpectancy: formData.mediaLifeExpectancy || undefined,
        backupStorageLocation: formData.backupStorageLocation || undefined,
      };
      await createMutation.mutateAsync({ data: payload });
      toast({ title: "Registration Successful", description: "Artwork added to the immutable archive." });
      setLocation("/collection");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "An error occurred";
      toast({ title: "Registration Failed", description: msg, variant: "destructive" });
    }
  };

  const validRowCount = serverValidation?.validCount ?? 0;
  const invalidRowCount = serverValidation?.invalidCount ?? 0;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 md:mb-10 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-semibold mb-2">Register Artifact</h1>
          <p className="text-muted-foreground">Establish the digital surrogate and cryptographic provenance.</p>
        </div>
        <div className="flex rounded-xl border border-border bg-black/20 p-1 shrink-0">
          <button
            onClick={() => setMode("single")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === "single" ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Fingerprint className="w-4 h-4" /> Single
          </button>
          <button
            onClick={() => setMode("import")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === "import" ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Layers className="w-4 h-4" /> Bulk Import
          </button>
        </div>
      </div>

      {/* ── BULK IMPORT MODE ── */}
      {mode === "import" && (
        <div className="space-y-6">
          {/* Step 1: Download template / upload */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-display font-medium flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
                CSV Bulk Import
              </h2>
              <button
                onClick={downloadCsvTemplate}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-black/20 hover:bg-white/10 transition-all text-sm font-medium"
              >
                <Download className="w-4 h-4" /> Download Template
              </button>
            </div>

            <p className="text-sm text-muted-foreground mb-5">
              Upload a CSV file with up to 500 rows. Required columns: <span className="font-mono text-xs text-primary/80">inventoryNumber, title, artist, dateDisplay, classification</span>.
            </p>

            <input ref={csvInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvInputChange} />

            {!csvFile ? (
              <div
                onClick={() => csvInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                className={`w-full h-40 rounded-xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-3 cursor-pointer
                  ${isDragOver ? "border-primary bg-primary/5 text-primary" : "border-border bg-black/20 hover:border-primary/50 hover:bg-black/30 text-muted-foreground hover:text-foreground"}`}
              >
                <Upload className="w-8 h-8" />
                <span className="text-sm font-medium">Drop CSV here or click to browse</span>
                <span className="text-xs opacity-60">UTF-8 encoded · max 500 rows</span>
              </div>
            ) : (
              <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-black/20">
                <FileSpreadsheet className="w-8 h-8 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{csvFile.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {validateCsvMutation.isPending ? (
                      <span className="flex items-center gap-1.5"><Loader2 className="w-3 h-3 animate-spin" /> Validating rows...</span>
                    ) : serverValidation ? (
                      <>{serverValidation.rows.length} row{serverValidation.rows.length !== 1 ? "s" : ""} parsed
                        {invalidRowCount > 0 ? ` · ${invalidRowCount} with errors` : ` · all valid`}</>
                    ) : "Reading file..."}
                  </p>
                </div>
                <button
                  onClick={resetImport}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* ── CLICKWRAP CONSENT (bulk import) ── */}
          <div className={`rounded-xl border transition-all ${consentChecked ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
            <label className="flex items-start gap-4 p-4 cursor-pointer select-none">
              <div className="relative mt-0.5 shrink-0">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={e => setConsentChecked(e.target.checked)}
                  className="sr-only peer"
                />
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                  ${consentChecked
                    ? "bg-emerald-500 border-emerald-500"
                    : "bg-transparent border-amber-500/60 hover:border-amber-400"
                  }`}
                >
                  {consentChecked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                </div>
              </div>
              <span className="text-sm leading-relaxed text-foreground/90">
                I have read and agree to the{" "}
                <Link href="/terms" className="underline underline-offset-2 text-primary hover:text-primary/80 transition-colors" target="_blank">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/legal" className="underline underline-offset-2 text-primary hover:text-primary/80 transition-colors" target="_blank">
                  Legal Disclosures
                </Link>
                , including the Immutability Disclaimer, Non-Custodial Liability, Smart Contract Risk, and Sanctions &amp; AML Compliance provisions. I understand that once artifact data is committed to the blockchain it is{" "}
                <strong>permanent and cannot be altered or deleted.</strong>
              </span>
            </label>
            {!consentChecked && (
              <div className="px-4 pb-3 flex items-center gap-1.5 text-xs text-amber-400/80">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                You must accept these terms before any data can be provisioned to the blockchain.
              </div>
            )}
          </div>

          {/* Preview table */}
          {serverValidation && serverValidation.rows.length > 0 && !importResult && (
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <h3 className="font-medium text-sm">Preview</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-medium">{validRowCount} valid</span>
                  {invalidRowCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 font-medium">{invalidRowCount} invalid</span>
                  )}
                </div>
                <button
                  onClick={handleBulkImport}
                  disabled={bulkMutation.isPending || serverValidation.hasErrors || validRowCount === 0 || !consentChecked}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Importing...</>
                  ) : serverValidation.hasErrors ? (
                    <><AlertCircle className="w-4 h-4" /> Resolve Errors First</>
                  ) : (
                    <><Upload className="w-4 h-4" /> Import {validRowCount} Artifact{validRowCount !== 1 ? "s" : ""}</>
                  )}
                </button>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-black/60 backdrop-blur-sm">
                    <tr className="border-b border-border">
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium w-12">#</th>
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium">Inv #</th>
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium">Title</th>
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium">Artist</th>
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium">Date</th>
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium">Classification</th>
                      <th className="text-left px-4 py-3 text-muted-foreground font-medium w-24">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serverValidation.rows.map((row) => (
                      <tr key={row.rowNum} className={`border-b border-border/40 transition-colors ${row.errors.length > 0 ? "bg-red-500/5" : "hover:bg-white/[0.03]"}`}>
                        <td className="px-4 py-3 text-muted-foreground font-mono">{row.rowNum}</td>
                        <td className="px-4 py-3 font-mono text-primary/80">{row.inventoryNumber || "—"}</td>
                        <td className="px-4 py-3 max-w-[180px] truncate">{row.title || <span className="text-muted-foreground/50 italic">missing</span>}</td>
                        <td className="px-4 py-3 max-w-[140px] truncate">{row.artist || <span className="text-muted-foreground/50 italic">missing</span>}</td>
                        <td className="px-4 py-3">{row.dateDisplay || "—"}</td>
                        <td className="px-4 py-3">{row.classification || "—"}</td>
                        <td className="px-4 py-3">
                          {row.errors.length === 0 ? (
                            <span className="flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-3.5 h-3.5" /> Valid</span>
                          ) : (
                            <span title={row.errors.join(" · ")} className="flex items-center gap-1 text-red-400 cursor-help">
                              <AlertCircle className="w-3.5 h-3.5" /> {row.errors.length} error{row.errors.length > 1 ? "s" : ""}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {serverValidation.hasErrors && (
                <div className="px-6 py-4 border-t border-red-500/20 bg-red-500/5">
                  <p className="text-xs text-red-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    All rows must be valid before importing. Fix the errors above (hover the status badge to see details), then re-upload the corrected CSV.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Import results */}
          {importResult && (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              <h3 className="font-display font-medium text-lg">Import Results</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-5 text-center">
                  <div className="text-4xl font-bold text-emerald-400 mb-1">{importResult.succeeded}</div>
                  <div className="text-sm text-muted-foreground">Registered</div>
                </div>
                <div className={`rounded-xl p-5 text-center border ${importResult.failed > 0 ? "bg-red-500/10 border-red-500/20" : "bg-white/5 border-border"}`}>
                  <div className={`text-4xl font-bold mb-1 ${importResult.failed > 0 ? "text-red-400" : "text-muted-foreground"}`}>{importResult.failed}</div>
                  <div className="text-sm text-muted-foreground">Failed</div>
                </div>
              </div>
              {importResult.errors.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Failed Rows</p>
                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 divide-y divide-red-500/10 max-h-60 overflow-y-auto">
                    {importResult.errors.map((e) => (
                      <div key={e.row} className="px-4 py-3 flex items-start gap-3 text-xs">
                        <AlertCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-mono text-red-300 mr-2">Row {e.row} ({e.inventoryNumber || "?"})</span>
                          <span className="text-muted-foreground">{e.error}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setLocation("/collection")}
                  className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all"
                >
                  View Collection
                </button>
                <button
                  onClick={resetImport}
                  className="px-5 py-3 rounded-xl border border-border bg-black/20 hover:bg-white/10 transition-all text-sm font-medium"
                >
                  Import More
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SINGLE ARTIFACT MODE ── */}
      {mode === "single" && (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 md:gap-10">

        {/* Form Column */}
        <div className="lg:col-span-3 space-y-0">
          <div className="glass-panel rounded-2xl overflow-hidden">

            {/* Tab Bar */}
            <div className="flex border-b border-border overflow-x-auto scrollbar-none">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex-shrink-0 px-4 py-3.5 text-sm font-medium tracking-wide transition-all whitespace-nowrap ${
                    activeTab === tab.id
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="tab-indicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-5 md:p-8">

              {/* — CORE — */}
              {activeTab === "core" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Inventory Number">
                      <input
                        type="text"
                        value={formData.inventoryNumber}
                        onChange={e => setFormData({ ...formData, inventoryNumber: e.target.value })}
                        className={inputCls + " font-mono"}
                      />
                    </Field>
                    <SelectField
                      label="Object Type / Classification"
                      value={formData.classification}
                      onChange={set("classification")}
                      options={CLASSIFICATIONS}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <SelectField
                      label="Visibility"
                      value={formData.visibility}
                      onChange={v => setFormData({ ...formData, visibility: v as "public" | "private" })}
                      options={["public", "private"]}
                      hint="Private artifacts are hidden from public view"
                    />
                  </div>

                  <Field label="Title">
                    <input
                      type="text"
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className={inputCls}
                      placeholder="e.g. Portrait of a Young Man"
                    />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Artist / Creator">
                      <input
                        type="text"
                        value={formData.artist}
                        onChange={e => setFormData({ ...formData, artist: e.target.value })}
                        className={inputCls}
                        placeholder="e.g. Raphael"
                      />
                    </Field>
                    <Field label="Creation Date" hint="Ranges accepted: e.g. c. 1513–1514">
                      <input
                        type="text"
                        value={formData.dateDisplay}
                        onChange={e => setFormData({ ...formData, dateDisplay: e.target.value })}
                        className={inputCls}
                        placeholder="e.g. c. 1513–1514"
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Medium / Materials" hint="Comprehensive list of components">
                      <input
                        type="text"
                        value={formData.medium}
                        onChange={e => setFormData({ ...formData, medium: e.target.value })}
                        className={inputCls}
                        placeholder="e.g. Oil on panel"
                      />
                    </Field>
                    <Field label="Dimensions" hint="Physical footprint or aspect ratio">
                      <input
                        type="text"
                        value={formData.dimensions}
                        onChange={e => setFormData({ ...formData, dimensions: e.target.value })}
                        className={inputCls}
                        placeholder="e.g. 45 × 33 cm"
                      />
                    </Field>
                  </div>

                  <TextArea
                    label="Description"
                    value={formData.description}
                    onChange={set("description")}
                    placeholder="Brief curatorial description..."
                    rows={3}
                  />

                  <Field label="Artwork Image">
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                    {imagePreviewUrl ? (
                      <div className="relative rounded-lg overflow-hidden border border-border">
                        <img src={imagePreviewUrl} alt="Preview" className="w-full h-48 object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                          <button type="button" onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg text-xs text-white font-medium hover:bg-white/20 transition-colors">
                            Change
                          </button>
                          <button type="button" onClick={handleClearImage}
                            className="p-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg text-white hover:bg-red-500/50 transition-colors">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="px-3 py-2 bg-black/60 text-xs text-muted-foreground truncate">{imageFile?.name}</div>
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileInputRef.current?.click()}
                        className="w-full h-32 rounded-lg border border-dashed border-border bg-black/20 hover:border-primary/50 hover:bg-black/30 transition-all flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground">
                        <ImageIcon className="w-7 h-7" />
                        <span className="text-sm font-medium">Upload Image</span>
                        <span className="text-xs opacity-60">Click to browse · max 20 MB</span>
                      </button>
                    )}
                  </Field>
                </div>
              )}

              {/* — ADMINISTRATIVE — */}
              {activeTab === "admin" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Accession Date">
                      <input
                        type="date"
                        value={formData.accessionDate}
                        onChange={e => set("accessionDate")(e.target.value)}
                        className={inputCls}
                      />
                    </Field>
                    <SelectField
                      label="Acquisition Method"
                      value={formData.acquisitionMethod}
                      onChange={set("acquisitionMethod")}
                      options={ACQUISITION_METHODS}
                    />
                  </div>

                  <Field label="Donor / Source Information">
                    <input
                      type="text"
                      value={formData.donorSource}
                      onChange={e => set("donorSource")(e.target.value)}
                      className={inputCls}
                      placeholder="e.g. Bequest of Jane Smith, 2001"
                    />
                  </Field>

                  <Field label="Credit Line">
                    <input
                      type="text"
                      value={formData.creditLine}
                      onChange={e => set("creditLine")(e.target.value)}
                      className={inputCls}
                      placeholder="e.g. Museum Fund, 2001.45"
                    />
                  </Field>

                  <SelectField
                    label="Copyright / Rights Status"
                    value={formData.copyrightStatus}
                    onChange={set("copyrightStatus")}
                    options={COPYRIGHT_STATUSES}
                  />

                  <TextArea
                    label="Licensing Agreements"
                    value={formData.licensingAgreements}
                    onChange={set("licensingAgreements")}
                    placeholder="Exhibition rights, archival rights, reproduction restrictions..."
                    rows={4}
                    hint="Describe exhibition, archival, and reproduction rights"
                  />
                </div>
              )}

              {/* — TECHNICAL — */}
              {activeTab === "technical" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Master File Format" hint="e.g. .MOV, .MP4, .EXE, .ISO">
                      <input
                        type="text"
                        value={formData.masterFileFormat}
                        onChange={e => set("masterFileFormat")(e.target.value)}
                        className={inputCls}
                        placeholder=".MOV, .MP4, .EXE"
                      />
                    </Field>
                    <Field label="Codec & Bitrate" hint="e.g. H.264 @ 50 Mbps">
                      <input
                        type="text"
                        value={formData.codecBitrate}
                        onChange={e => set("codecBitrate")(e.target.value)}
                        className={inputCls}
                        placeholder="H.264 @ 50 Mbps"
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Resolution & Aspect Ratio" hint="e.g. 3840×2160, 16:9">
                      <input
                        type="text"
                        value={formData.resolutionAspectRatio}
                        onChange={e => set("resolutionAspectRatio")(e.target.value)}
                        className={inputCls}
                        placeholder="3840×2160, 16:9"
                      />
                    </Field>
                    <Field label="Frame Rate" hint="e.g. 24fps, 60fps">
                      <input
                        type="text"
                        value={formData.frameRate}
                        onChange={e => set("frameRate")(e.target.value)}
                        className={inputCls}
                        placeholder="24fps"
                      />
                    </Field>
                  </div>

                  <SelectField
                    label="Audio Channels / Format"
                    value={formData.audioFormat}
                    onChange={set("audioFormat")}
                    options={AUDIO_FORMATS}
                  />

                  <Field label="Operating System Requirements">
                    <input
                      type="text"
                      value={formData.osRequirements}
                      onChange={e => set("osRequirements")(e.target.value)}
                      className={inputCls}
                      placeholder="e.g. Windows 10 64-bit, macOS 12+"
                    />
                  </Field>

                  <TextArea
                    label="Software Dependencies"
                    value={formData.softwareDependencies}
                    onChange={set("softwareDependencies")}
                    placeholder="Drivers, libraries, runtime versions (e.g. Python 3.10, DirectX 12, OpenCV 4.5)..."
                    rows={3}
                    hint="List all required drivers, libraries, and specific software versions"
                  />

                  <TextArea
                    label="Hardware Specifications"
                    value={formData.hardwareSpecs}
                    onChange={set("hardwareSpecs")}
                    placeholder="CPU/GPU requirements, screen type, sensors, custom hardware..."
                    rows={3}
                    hint="CPU/GPU requirements, display type, sensors, custom or proprietary hardware"
                  />
                </div>
              )}

              {/* — INSTALLATION — */}
              {activeTab === "installation" && (
                <div className="space-y-5">
                  <TextArea
                    label="Artist's Intent / Instructions"
                    value={formData.artistIntent}
                    onChange={set("artistIntent")}
                    placeholder="What can and cannot be changed during installation or re-presentation..."
                    rows={4}
                    hint="Define what is fixed vs. variable across iterations"
                  />

                  <TextArea
                    label="Installation Requirements"
                    value={formData.installationRequirements}
                    onChange={set("installationRequirements")}
                    placeholder="Darkened room, specific lux levels, soundproofing, temperature range..."
                    rows={3}
                  />

                  <TextArea
                    label="Equipment List"
                    value={formData.equipmentList}
                    onChange={set("equipmentList")}
                    placeholder="Projectors, media players, cables, mounts, speakers, racks..."
                    rows={3}
                    hint="List all projectors, media players, cables, mounts, and ancillary hardware"
                  />

                  <TextArea
                    label="Interactivity Description"
                    value={formData.interactivityDescription}
                    onChange={set("interactivityDescription")}
                    placeholder="Triggers, sensors, user-input methods, real-time responses..."
                    rows={3}
                  />

                  <Field label="Space Requirements" hint="Minimum / maximum square footage or cubic volume">
                    <input
                      type="text"
                      value={formData.spaceRequirements}
                      onChange={e => set("spaceRequirements")(e.target.value)}
                      className={inputCls}
                      placeholder="e.g. Min 6×6 m, ceiling height ≥ 4 m"
                    />
                  </Field>
                </div>
              )}

              {/* — PRESERVATION — */}
              {activeTab === "preservation" && (
                <div className="space-y-5">
                  <TextArea
                    label="Condition Report"
                    value={formData.conditionReport}
                    onChange={set("conditionReport")}
                    placeholder="Initial health assessment of hardware components and digital files..."
                    rows={3}
                    hint="Document the current physical and digital condition at time of accession"
                  />

                  <SelectField
                    label="Obsolescence Risk"
                    value={formData.obsolescenceRisk}
                    onChange={set("obsolescenceRisk")}
                    options={OBSOLESCENCE_RISKS}
                    hint="Likelihood of hardware or software failure in the near term"
                  />

                  <TextArea
                    label="Migration History"
                    value={formData.migrationHistory}
                    onChange={set("migrationHistory")}
                    placeholder="Record of all file conversions, format migrations, and transcodes..."
                    rows={3}
                  />

                  <TextArea
                    label="Emulation Strategy"
                    value={formData.emulationStrategy}
                    onChange={set("emulationStrategy")}
                    placeholder="Instructions for running the work in future virtual or emulated environments..."
                    rows={3}
                    hint="Specify virtualization tools, target environments, and configuration steps"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field label="Media Life Expectancy" hint="Estimated archival lifespan">
                      <input
                        type="text"
                        value={formData.mediaLifeExpectancy}
                        onChange={e => set("mediaLifeExpectancy")(e.target.value)}
                        className={inputCls}
                        placeholder="e.g. 50 years (LTO-9 tape)"
                      />
                    </Field>
                    <Field label="Backup / Storage Location" hint="Server path or physical shelf reference">
                      <input
                        type="text"
                        value={formData.backupStorageLocation}
                        onChange={e => set("backupStorageLocation")(e.target.value)}
                        className={inputCls}
                        placeholder="e.g. /vault/artwork/2024-01/ · Shelf B-14"
                      />
                    </Field>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Ingestion & Action Column */}
        <div className="lg:col-span-2 space-y-6">

          <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10" />

            <h2 className="text-lg font-display font-medium mb-6 flex items-center gap-3">
              <span className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">2</span>
              Cryptographic Ingestion
            </h2>

            <p className="text-sm text-muted-foreground mb-6">
              Generate SHA-256 fingerprint and assemble CIDOC-CRM Linked Art metadata for IPFS storage.
            </p>

            <button
              onClick={handleIngest}
              disabled={ingestMutation.isPending || !!ingestResult || isImageProcessing || !consentChecked}
              className={`w-full py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2
                ${ingestResult
                  ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                  : "bg-white/5 border border-border hover:bg-white/10 hover:border-primary/50 text-foreground"}
                ${(ingestMutation.isPending || isImageProcessing) ? "opacity-50 cursor-not-allowed" : ""}
              `}
            >
              {ingestMutation.isPending ? (
                <span className="animate-pulse">Processing...</span>
              ) : ingestResult ? (
                <><CheckCircle2 className="w-5 h-5" /> Ingestion Complete</>
              ) : (
                <><Fingerprint className="w-5 h-5" /> Execute Data Ingestion</>
              )}
            </button>

            <AnimatePresence>
              {ingestResult && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  className="mt-6 space-y-4 pt-6 border-t border-border/50"
                >
                  <div>
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">SHA-256 Hash</div>
                    <div className="font-mono text-xs bg-black/30 p-2 rounded border border-border break-all text-primary/80">
                      {ingestResult.sha256Hash}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Metadata CID</div>
                    <div className="font-mono text-xs bg-black/30 p-2 rounded border border-border flex items-center gap-2">
                      <LinkIcon className="w-3 h-3 text-primary" />
                      <span className="truncate">{ingestResult.metadataCid}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── CLICKWRAP CONSENT (single form) ── */}
          <div className={`rounded-xl border transition-all ${consentChecked ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
            <label className="flex items-start gap-4 p-4 cursor-pointer select-none">
              <div className="relative mt-0.5 shrink-0">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={e => setConsentChecked(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                  ${consentChecked
                    ? "bg-emerald-500 border-emerald-500"
                    : "bg-transparent border-amber-500/60 hover:border-amber-400"
                  }`}
                >
                  {consentChecked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                </div>
              </div>
              <span className="text-sm leading-relaxed text-foreground/90">
                I have read and agree to the{" "}
                <Link href="/terms" className="underline underline-offset-2 text-primary hover:text-primary/80 transition-colors" target="_blank">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/legal" className="underline underline-offset-2 text-primary hover:text-primary/80 transition-colors" target="_blank">
                  Legal Disclosures
                </Link>
                , including the Immutability Disclaimer, Non-Custodial Liability, Smart Contract Risk, and Sanctions &amp; AML Compliance provisions. I understand that once artifact data is committed to the blockchain it is{" "}
                <strong>permanent and cannot be altered or deleted.</strong>
              </span>
            </label>
            {!consentChecked && (
              <div className="px-4 pb-3 flex items-center gap-1.5 text-xs text-amber-400/80">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                You must accept these terms before any data can be provisioned to the blockchain.
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-display font-medium mb-6 flex items-center gap-3">
              <span className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">3</span>
              Finalize Record
            </h2>

            {ingestResult ? (
              <ServiceFeeApproval
                actionLabel="Register to Archive"
                onApproved={handleRegister}
                parentBusy={createMutation.isPending}
              />
            ) : (
              <button
                disabled
                className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 opacity-50 cursor-not-allowed"
              >
                Register to Archive <ArrowRight className="w-5 h-5" />
              </button>
            )}
            <p className="text-xs text-center text-muted-foreground mt-4">
              {ingestResult ? "Cryptographic hash and IPFS CIDs ready." : "Complete ingestion first to enable registration."}
            </p>
          </div>

          {/* Tab hint */}
          <div className="glass-panel rounded-xl p-4 space-y-1.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Record Sections</p>
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full text-left text-xs px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === tab.id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
