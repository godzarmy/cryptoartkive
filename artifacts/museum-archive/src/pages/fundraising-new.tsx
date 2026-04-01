import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ImageIcon, Loader2, PlusCircle, Upload, DollarSign, Coins, Layers, AlertCircle, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "../contexts/auth-context";
import { useOrg } from "../contexts/org-context";

const inputCls = "w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm";
const textareaCls = "w-full px-4 py-2.5 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm resize-none";
const labelCls = "text-sm font-medium text-muted-foreground";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground/60">{hint}</p>}
    </div>
  );
}

export default function FundraisingNew() {
  const { isCurator, curatorToken } = useAuth();
  const { orgSlug } = useOrg();
  const curatorKey = curatorToken ?? "";
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editionSize, setEditionSize] = useState("50");
  const [priceUsd, setPriceUsd] = useState("");
  const [priceMatic, setPriceMatic] = useState("");
  const [priceToken, setPriceToken] = useState("");
  const [recipientWallet, setRecipientWallet] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageCid, setImageCid] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isCurator) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">Curator access required to create campaigns.</p>
        </div>
      </div>
    );
  }

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    setUploadingImage(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => {
          const result = r.result as string;
          resolve(result.split(",")[1] ?? "");
        };
        r.onerror = reject;
        r.readAsDataURL(file);
      });

      const res = await fetch("/api/artifacts/ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(curatorKey ? { "x-curator-key": curatorKey } : {}),
          ...(orgSlug ? { "x-org-slug": orgSlug } : {}),
        },
        body: JSON.stringify({
          inventoryNumber: `FR-${Date.now()}`,
          title: title || "Fundraiser Image",
          artist: "Fundraiser",
          dateDisplay: new Date().getFullYear().toString(),
          classification: "Other",
          imageBase64: base64,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setImageCid(data.imageCid ?? null);
        if (data.imageCid) {
          setImageUrl(`https://gateway.pinata.cloud/ipfs/${data.imageCid}`);
        }
        toast({ title: "Image uploaded to IPFS", description: data.imageCid ? `CID: ${data.imageCid.slice(0, 16)}…` : "Stored locally" });
      }
    } catch {
      toast({ title: "Image upload failed", description: "Proceeding without IPFS upload.", variant: "destructive" });
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!curatorToken) { setError("Your session has expired. Please re-enter your curator key."); return; }
    if (!title.trim()) { setError("Title is required."); return; }
    const size = parseInt(editionSize, 10);
    if (!size || size < 1) { setError("Edition size must be a positive number."); return; }
    if (!priceUsd && !priceMatic && !priceToken) { setError("Set at least one price (USD, MATIC, or MUSE token)."); return; }

    setSubmitting(true);
    try {
      const previewImageUrl = imagePreview && !imageCid ? undefined : imageUrl ?? undefined;

      const res = await fetch("/api/fundraisers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(curatorKey ? { "x-curator-key": curatorKey } : {}),
          ...(orgSlug ? { "x-org-slug": orgSlug } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          imageCid: imageCid ?? null,
          imageUrl: previewImageUrl ?? null,
          editionSize: size,
          priceUsd: priceUsd || null,
          priceMatic: priceMatic || null,
          priceToken: priceToken || null,
          recipientWallet: recipientWallet.trim() || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create campaign");
      }

      const campaign = await res.json();
      toast({ title: "Campaign created!", description: `"${campaign.title}" is now live.` });
      setLocation("/fundraising");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <PlusCircle className="w-5 h-5 text-primary" />
          </div>
          <h1 className="font-display text-2xl font-semibold">New Fundraiser</h1>
        </div>
        <p className="text-muted-foreground text-sm pl-14">
          Create a limited-edition NFT series to raise funds for your institution.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image Upload */}
        <div
          className="relative border-2 border-dashed border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/50 transition-colors group"
          style={{ minHeight: 200 }}
          onClick={() => fileRef.current?.click()}
        >
          {imagePreview ? (
            <div className="relative">
              <img src={imagePreview} alt="Preview" className="w-full max-h-72 object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Upload className="w-8 h-8 text-white" />
              </div>
              {uploadingImage && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
              )}
              {imageCid && (
                <div className="absolute top-3 right-3 bg-green-500/90 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  IPFS
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <ImageIcon className="w-10 h-10" />
              <div className="text-center">
                <p className="text-sm font-medium">Click to upload campaign image</p>
                <p className="text-xs">JPG, PNG, GIF, SVG (max 9MB)</p>
              </div>
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />

        {/* Title */}
        <Field label="Campaign Title *">
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className={inputCls}
            placeholder="e.g. Impressionist Masterworks Series"
          />
        </Field>

        {/* Description */}
        <Field label="Description" hint="Tell buyers what this fundraiser supports.">
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            className={textareaCls}
            rows={4}
            placeholder="These limited-edition NFTs support the acquisition of…"
          />
        </Field>

        {/* Edition Size */}
        <Field label="Edition Size *" hint="Total number of NFTs in this series.">
          <div className="relative">
            <Layers className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="number"
              min={1}
              value={editionSize}
              onChange={e => setEditionSize(e.target.value)}
              className={`${inputCls} pl-10`}
              placeholder="50"
            />
          </div>
        </Field>

        {/* Pricing */}
        <div className="grid grid-cols-3 gap-4">
          <Field label="Price (USD)" hint="Buyers pay by card.">
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="number"
                min={0}
                step="0.01"
                value={priceUsd}
                onChange={e => setPriceUsd(e.target.value)}
                className={`${inputCls} pl-10`}
                placeholder="25.00"
              />
            </div>
          </Field>
          <Field label="Price (MATIC)" hint="Buyers pay with MATIC wallet.">
            <div className="relative">
              <Coins className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="number"
                min={0}
                step="0.0001"
                value={priceMatic}
                onChange={e => setPriceMatic(e.target.value)}
                className={`${inputCls} pl-10`}
                placeholder="10.0"
              />
            </div>
          </Field>
          <Field label="Price (MUSE)" hint="Buyers pay with MUSE tokens.">
            <div className="relative">
              <Coins className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />
              <input
                type="number"
                min={0}
                step="0.0001"
                value={priceToken}
                onChange={e => setPriceToken(e.target.value)}
                className={`${inputCls} pl-10`}
                placeholder="100.0"
              />
            </div>
          </Field>
        </div>

        {/* Recipient Wallet */}
        <Field label="Recipient Wallet Address" hint="Polygon wallet to receive MATIC proceeds. Leave empty to use deployer wallet.">
          <input
            type="text"
            value={recipientWallet}
            onChange={e => setRecipientWallet(e.target.value)}
            className={`${inputCls} font-mono text-xs`}
            placeholder="0x…"
          />
        </Field>

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => setLocation("/fundraising")}
            className="px-6 py-2.5 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground hover:border-border/70 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Launching…
              </>
            ) : (
              <>
                <PlusCircle className="w-4 h-4" />
                Launch Campaign
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
