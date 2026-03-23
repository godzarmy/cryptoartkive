import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useCreateArtifact, useIngestArtifact } from "@workspace/api-client-react";
import { Fingerprint, Link as LinkIcon, CheckCircle2, ArrowRight, X, ImageIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface IngestResult {
  sha256Hash: string;
  imageCid: string | null;
  metadataCid: string;
  tokenUri: string;
  ipfsEnabled: boolean;
}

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

  const [formData, setFormData] = useState({
    inventoryNumber: "INV-" + Math.floor(Math.random() * 10000),
    title: "",
    artist: "",
    dateDisplay: "",
    classification: "Painting",
    medium: "",
    dimensions: "",
    description: "",
    imageUrl: ""
  });

  const [ingestResult, setIngestResult] = useState<IngestResult | null>(null);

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
        // fallback: use raw if canvas fails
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
      const result = await ingestMutation.mutateAsync({ data: { ...formData, imageBase64: imageBase64 || undefined } });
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
        <div className="lg:col-span-3 space-y-8">
          <div className="glass-panel rounded-2xl p-5 md:p-8">
            <h2 className="text-xl font-display font-medium mb-6 pb-4 border-b border-border/50 flex items-center gap-3">
              <span className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">1</span>
              Curatorial Metadata
            </h2>
            
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Inventory Number</label>
                  <input 
                    type="text" 
                    value={formData.inventoryNumber}
                    onChange={e => setFormData({...formData, inventoryNumber: e.target.value})}
                    className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary font-mono text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Classification</label>
                  <select 
                    value={formData.classification}
                    onChange={e => setFormData({...formData, classification: e.target.value})}
                    className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm appearance-none"
                  >
                    <option>Painting</option>
                    <option>Sculpture</option>
                    <option>Photography</option>
                    <option>Artifact</option>
                    <option>Textile</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Title</label>
                <input 
                  type="text" 
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                  placeholder="e.g. Portrait of a Young Man"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Artist / Creator</label>
                  <input 
                    type="text" 
                    value={formData.artist}
                    onChange={e => setFormData({...formData, artist: e.target.value})}
                    className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                    placeholder="e.g. Raphael"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Date Display</label>
                  <input 
                    type="text" 
                    value={formData.dateDisplay}
                    onChange={e => setFormData({...formData, dateDisplay: e.target.value})}
                    className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                    placeholder="e.g. c. 1513-1514"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Medium</label>
                  <input
                    type="text"
                    value={formData.medium}
                    onChange={e => setFormData({...formData, medium: e.target.value})}
                    className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                    placeholder="e.g. Oil on panel"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Dimensions</label>
                  <input
                    type="text"
                    value={formData.dimensions}
                    onChange={e => setFormData({...formData, dimensions: e.target.value})}
                    className="w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                    placeholder="e.g. 45 × 33 cm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Artwork Image</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                {imagePreviewUrl ? (
                  <div className="relative rounded-lg overflow-hidden border border-border">
                    <img
                      src={imagePreviewUrl}
                      alt="Preview"
                      className="w-full h-48 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg text-xs text-white font-medium hover:bg-white/20 transition-colors"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={handleClearImage}
                        className="p-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg text-white hover:bg-red-500/50 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="px-3 py-2 bg-black/60 text-xs text-muted-foreground truncate">
                      {imageFile?.name}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 rounded-lg border border-dashed border-border bg-black/20 hover:border-primary/50 hover:bg-black/30 transition-all flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
                  >
                    <ImageIcon className="w-7 h-7" />
                    <span className="text-sm font-medium">Upload Image</span>
                    <span className="text-xs opacity-60">Click to browse files</span>
                  </button>
                )}
              </div>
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
                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                  : 'bg-white/5 border border-border hover:bg-white/10 hover:border-primary/50 text-foreground'}
                ${(ingestMutation.isPending || isImageProcessing) ? 'opacity-50 cursor-not-allowed' : ''}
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

        </div>
      </div>
    </div>
  );
}
