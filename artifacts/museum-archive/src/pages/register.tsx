import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useCreateArtifact, useIngestArtifact } from "@workspace/api-client-react";
import { Fingerprint, Link as LinkIcon, CheckCircle2, ArrowRight, X, ImageIcon, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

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

export default function RegisterArtwork() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const ingestMutation = useIngestArtifact();
  const createMutation = useCreateArtifact();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [isImageProcessing, setIsImageProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("core");

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [ingestResult, setIngestResult] = useState<IngestResult | null>(null);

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
    if (!formData.title || !formData.artist) {
      toast({ title: "Missing fields", description: "Title and artist are required.", variant: "destructive" });
      return;
    }
    try {
      const result = await ingestMutation.mutateAsync({
        data: {
          ...formData,
          imageBase64: imageBase64 || undefined,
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
      setLocation("/");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "An error occurred";
      toast({ title: "Registration Failed", description: msg, variant: "destructive" });
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 md:mb-10">
        <h1 className="text-3xl md:text-4xl font-display font-semibold mb-2">Register Artifact</h1>
        <p className="text-muted-foreground">Establish the digital surrogate and cryptographic provenance.</p>
      </div>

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
              disabled={ingestMutation.isPending || !!ingestResult || isImageProcessing}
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

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-display font-medium mb-6 flex items-center gap-3">
              <span className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">3</span>
              Finalize Record
            </h2>

            <button
              onClick={handleRegister}
              disabled={createMutation.isPending || !ingestResult}
              className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-[0_0_30px_rgba(212,175,55,0.25)] flex items-center justify-center gap-2 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              Register to Archive <ArrowRight className="w-5 h-5" />
            </button>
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
    </div>
  );
}
