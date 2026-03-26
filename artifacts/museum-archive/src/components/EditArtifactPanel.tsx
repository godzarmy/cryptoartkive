import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Save,
  Loader2,
  ChevronDown,
  ChevronUp,
  Pencil,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useUpdateArtifact } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/hooks/use-toast";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface Artifact {
  id: number;
  title: string;
  artist: string;
  inventoryNumber: string;
  dateDisplay?: string;
  dateStart?: string;
  dateEnd?: string;
  classification?: string;
  medium?: string | null;
  dimensions?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  accessionDate?: string | null;
  acquisitionMethod?: string | null;
  donorSource?: string | null;
  creditLine?: string | null;
  copyrightStatus?: string | null;
  licensingAgreements?: string | null;
  visibility?: string;
  masterFileFormat?: string | null;
  codecBitrate?: string | null;
  resolutionAspectRatio?: string | null;
  frameRate?: string | null;
  audioFormat?: string | null;
  osRequirements?: string | null;
  softwareDependencies?: string | null;
  hardwareSpecs?: string | null;
  artistIntent?: string | null;
  installationRequirements?: string | null;
  equipmentList?: string | null;
  interactivityDescription?: string | null;
  spaceRequirements?: string | null;
  conditionReport?: string | null;
  obsolescenceRisk?: string | null;
  migrationHistory?: string | null;
  emulationStrategy?: string | null;
  mediaLifeExpectancy?: string | null;
  backupStorageLocation?: string | null;
}

interface Props {
  artifact: Artifact;
  open: boolean;
  onClose: () => void;
}

type FormState = Record<string, string>;

function toFormState(a: Artifact): FormState {
  return {
    title: a.title ?? "",
    artist: a.artist ?? "",
    dateDisplay: a.dateDisplay ?? "",
    dateStart: a.dateStart ? a.dateStart.substring(0, 4) : "",
    dateEnd: a.dateEnd ? a.dateEnd.substring(0, 4) : "",
    classification: a.classification ?? "",
    medium: a.medium ?? "",
    dimensions: a.dimensions ?? "",
    description: a.description ?? "",
    imageUrl: a.imageUrl ?? "",
    accessionDate: a.accessionDate ? a.accessionDate.substring(0, 10) : "",
    acquisitionMethod: a.acquisitionMethod ?? "",
    donorSource: a.donorSource ?? "",
    creditLine: a.creditLine ?? "",
    copyrightStatus: a.copyrightStatus ?? "",
    licensingAgreements: a.licensingAgreements ?? "",
    visibility: a.visibility ?? "public",
    masterFileFormat: a.masterFileFormat ?? "",
    codecBitrate: a.codecBitrate ?? "",
    resolutionAspectRatio: a.resolutionAspectRatio ?? "",
    frameRate: a.frameRate ?? "",
    audioFormat: a.audioFormat ?? "",
    osRequirements: a.osRequirements ?? "",
    softwareDependencies: a.softwareDependencies ?? "",
    hardwareSpecs: a.hardwareSpecs ?? "",
    artistIntent: a.artistIntent ?? "",
    installationRequirements: a.installationRequirements ?? "",
    equipmentList: a.equipmentList ?? "",
    interactivityDescription: a.interactivityDescription ?? "",
    spaceRequirements: a.spaceRequirements ?? "",
    conditionReport: a.conditionReport ?? "",
    obsolescenceRisk: a.obsolescenceRisk ?? "",
    migrationHistory: a.migrationHistory ?? "",
    emulationStrategy: a.emulationStrategy ?? "",
    mediaLifeExpectancy: a.mediaLifeExpectancy ?? "",
    backupStorageLocation: a.backupStorageLocation ?? "",
  };
}

function getChangedFields(original: FormState, current: FormState): string[] {
  return Object.keys(current).filter(k => current[k] !== original[k]);
}

function FieldInput({
  label,
  field,
  value,
  onChange,
  multiline = false,
  hint,
  type = "text",
}: {
  label: string;
  field: string;
  value: string;
  onChange: (field: string, val: string) => void;
  multiline?: boolean;
  hint?: string;
  type?: string;
}) {
  const cls =
    "w-full bg-black/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors";
  return (
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{label}</label>
      {multiline ? (
        <textarea
          className={`${cls} resize-y min-h-[72px]`}
          value={value}
          onChange={e => onChange(field, e.target.value)}
          rows={3}
        />
      ) : (
        <input
          type={type}
          className={cls}
          value={value}
          onChange={e => onChange(field, e.target.value)}
        />
      )}
      {hint && <p className="text-xs text-muted-foreground/70">{hint}</p>}
    </div>
  );
}

function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white/3 hover:bg-white/5 transition-colors text-sm font-medium"
      >
        <span>{title}</span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-4 space-y-4 bg-black/10">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function EditArtifactPanel({ artifact, open, onClose }: Props) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateMutation = useUpdateArtifact();

  const [form, setForm] = useState<FormState>(() => toFormState(artifact));
  const [originalForm, setOriginalForm] = useState<FormState>(() => toFormState(artifact));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = toFormState(artifact);
    setForm(s);
    setOriginalForm(s);
    setSaved(false);
  }, [artifact.id]);

  const changedFields = getChangedFields(originalForm, form);
  const hasChanges = changedFields.length > 0;

  function handleChange(field: string, val: string) {
    setSaved(false);
    setForm(prev => ({ ...prev, [field]: val }));
  }

  async function handleSave() {
    const payload: Record<string, unknown> = {};
    for (const field of changedFields) {
      const val = form[field];
      if (field === "dateStart" || field === "dateEnd") {
        payload[field] = val ? `${val}-01-01` : null;
      } else if (field === "accessionDate") {
        payload[field] = val || null;
      } else {
        payload[field] = val || null;
      }
    }

    await updateMutation.mutateAsync({
      id: artifact.id,
      updateArtifactRequest: payload as Parameters<typeof updateMutation.mutateAsync>[0]["updateArtifactRequest"],
    });

    await queryClient.invalidateQueries({ queryKey: [`/api/artifacts/${artifact.id}`] });

    const freshProvenance = await fetch(`${BASE}/api/artifacts/${artifact.id}/provenance`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache, no-store", Pragma: "no-cache" },
    }).then(r => r.json());
    queryClient.setQueryData([`/api/artifacts/${artifact.id}/provenance`], freshProvenance);

    setOriginalForm({ ...form });
    setSaved(true);
    toast({
      title: "Changes saved",
      description: `${changedFields.length} field${changedFields.length === 1 ? "" : "s"} updated — provenance event recorded.`,
    });
  }

  const CLASSIFICATION_OPTIONS = [
    "Painting", "Sculpture", "Photography", "Drawing", "Print",
    "Video", "Software", "Installation", "Mixed Media", "Textile",
    "Ceramics", "Jewelry", "Digital", "Sound", "Performance", "Other",
  ];

  const ACQUISITION_METHODS = [
    "Purchase", "Gift", "Bequest", "Transfer", "Exchange", "Commission",
    "Field Collection", "Found", "Reproduction", "Unknown",
  ];

  const COPYRIGHT_OPTIONS = [
    "In Copyright", "Public Domain", "Creative Commons", "Orphan Work",
    "Unknown", "Rights Cleared", "Fair Use", "Institutional Rights",
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 h-full w-full max-w-xl bg-background border-l border-border shadow-2xl z-50 flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <div className="flex items-center gap-3">
                <Pencil className="w-4 h-4 text-primary" />
                <div>
                  <h2 className="font-display font-medium text-base">Edit Metadata</h2>
                  <p className="text-xs text-muted-foreground">{artifact.inventoryNumber}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {hasChanges && (
              <div className="px-6 py-3 border-b border-amber-500/20 bg-amber-500/5 flex items-center gap-2 shrink-0">
                <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <p className="text-xs text-amber-300">
                  {changedFields.length} unsaved change{changedFields.length !== 1 ? "s" : ""}: {changedFields.slice(0, 3).join(", ")}{changedFields.length > 3 ? ` +${changedFields.length - 3} more` : ""}
                </p>
              </div>
            )}

            {saved && !hasChanges && (
              <div className="px-6 py-3 border-b border-emerald-500/20 bg-emerald-500/5 flex items-center gap-2 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <p className="text-xs text-emerald-300">
                  All changes saved — provenance event recorded in timeline.
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <Section title="Core Information" defaultOpen={true}>
                <FieldInput label="Title" field="title" value={form.title} onChange={handleChange} />
                <FieldInput label="Artist / Creator" field="artist" value={form.artist} onChange={handleChange} />
                <FieldInput
                  label="Date Display"
                  field="dateDisplay"
                  value={form.dateDisplay}
                  onChange={handleChange}
                  hint="Free-text date as displayed, e.g. 'c. 1880–1885'"
                />
                <div className="grid grid-cols-2 gap-3">
                  <FieldInput
                    label="Date Start (Year)"
                    field="dateStart"
                    value={form.dateStart}
                    onChange={handleChange}
                    type="number"
                    hint="e.g. 1880"
                  />
                  <FieldInput
                    label="Date End (Year)"
                    field="dateEnd"
                    value={form.dateEnd}
                    onChange={handleChange}
                    type="number"
                    hint="e.g. 1885"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Classification</label>
                  <select
                    className="w-full bg-black/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors"
                    value={form.classification}
                    onChange={e => handleChange("classification", e.target.value)}
                  >
                    <option value="">— Select —</option>
                    {CLASSIFICATION_OPTIONS.map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>

                <FieldInput
                  label="Medium"
                  field="medium"
                  value={form.medium}
                  onChange={handleChange}
                  hint="e.g. Oil on canvas, C-print, Single-channel video"
                />
                <FieldInput
                  label="Dimensions"
                  field="dimensions"
                  value={form.dimensions}
                  onChange={handleChange}
                  hint="e.g. 120 × 80 cm or runtime: 14:32"
                />
                <FieldInput
                  label="Description"
                  field="description"
                  value={form.description}
                  onChange={handleChange}
                  multiline
                />
                <FieldInput
                  label="Image / Surrogate URL"
                  field="imageUrl"
                  value={form.imageUrl}
                  onChange={handleChange}
                  type="url"
                  hint="Update the displayed digital surrogate. Run ingest after saving to update CIDs."
                />
              </Section>

              <Section title="Acquisition & Rights" defaultOpen={false}>
                <FieldInput
                  label="Accession Date"
                  field="accessionDate"
                  value={form.accessionDate}
                  onChange={handleChange}
                  type="date"
                />
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Acquisition Method</label>
                  <select
                    className="w-full bg-black/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors"
                    value={form.acquisitionMethod}
                    onChange={e => handleChange("acquisitionMethod", e.target.value)}
                  >
                    <option value="">— Select —</option>
                    {ACQUISITION_METHODS.map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <FieldInput label="Donor / Source" field="donorSource" value={form.donorSource} onChange={handleChange} />
                <FieldInput
                  label="Credit Line"
                  field="creditLine"
                  value={form.creditLine}
                  onChange={handleChange}
                  multiline
                  hint="As it will appear in exhibitions and publications"
                />
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Copyright Status</label>
                  <select
                    className="w-full bg-black/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors"
                    value={form.copyrightStatus}
                    onChange={e => handleChange("copyrightStatus", e.target.value)}
                  >
                    <option value="">— Select —</option>
                    {COPYRIGHT_OPTIONS.map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <FieldInput
                  label="Licensing Agreements"
                  field="licensingAgreements"
                  value={form.licensingAgreements}
                  onChange={handleChange}
                  multiline
                />
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Visibility</label>
                  <div className="flex gap-3">
                    {["public", "private"].map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => handleChange("visibility", v)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all capitalize ${
                          form.visibility === v
                            ? "border-primary bg-primary/20 text-primary"
                            : "border-border bg-black/20 text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </Section>

              <Section title="Technical / Preservation" defaultOpen={false}>
                <FieldInput label="Master File Format" field="masterFileFormat" value={form.masterFileFormat} onChange={handleChange} hint="e.g. TIFF, ProRes 4444, FLAC" />
                <FieldInput label="Codec / Bitrate" field="codecBitrate" value={form.codecBitrate} onChange={handleChange} hint="e.g. H.264 @ 50 Mbps" />
                <FieldInput label="Resolution / Aspect Ratio" field="resolutionAspectRatio" value={form.resolutionAspectRatio} onChange={handleChange} hint="e.g. 4096 × 2160 / 16:9" />
                <FieldInput label="Frame Rate" field="frameRate" value={form.frameRate} onChange={handleChange} hint="e.g. 25fps" />
                <FieldInput label="Audio Format" field="audioFormat" value={form.audioFormat} onChange={handleChange} hint="e.g. 48kHz / 24-bit stereo" />
                <FieldInput label="OS Requirements" field="osRequirements" value={form.osRequirements} onChange={handleChange} multiline />
                <FieldInput label="Software Dependencies" field="softwareDependencies" value={form.softwareDependencies} onChange={handleChange} multiline />
                <FieldInput label="Hardware Specs" field="hardwareSpecs" value={form.hardwareSpecs} onChange={handleChange} multiline />
                <FieldInput label="Condition Report" field="conditionReport" value={form.conditionReport} onChange={handleChange} multiline />
                <FieldInput label="Obsolescence Risk" field="obsolescenceRisk" value={form.obsolescenceRisk} onChange={handleChange} />
                <FieldInput label="Migration History" field="migrationHistory" value={form.migrationHistory} onChange={handleChange} multiline />
                <FieldInput label="Emulation Strategy" field="emulationStrategy" value={form.emulationStrategy} onChange={handleChange} multiline />
                <FieldInput label="Media Life Expectancy" field="mediaLifeExpectancy" value={form.mediaLifeExpectancy} onChange={handleChange} hint="e.g. 50 years for LTO tape" />
                <FieldInput label="Backup Storage Location" field="backupStorageLocation" value={form.backupStorageLocation} onChange={handleChange} />
              </Section>

              <Section title="Installation & Display" defaultOpen={false}>
                <FieldInput label="Artist's Intent" field="artistIntent" value={form.artistIntent} onChange={handleChange} multiline hint="Curatorial notes on artist's display preferences" />
                <FieldInput label="Installation Requirements" field="installationRequirements" value={form.installationRequirements} onChange={handleChange} multiline />
                <FieldInput label="Equipment List" field="equipmentList" value={form.equipmentList} onChange={handleChange} multiline />
                <FieldInput label="Interactivity Description" field="interactivityDescription" value={form.interactivityDescription} onChange={handleChange} multiline />
                <FieldInput label="Space Requirements" field="spaceRequirements" value={form.spaceRequirements} onChange={handleChange} multiline hint="e.g. darkened room, min 6 × 4 m" />
              </Section>
            </div>

            <div className="px-6 py-4 border-t border-border shrink-0 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setForm({ ...originalForm });
                  setSaved(false);
                }}
                disabled={!hasChanges}
                className="px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Discard Changes
              </button>

              {updateMutation.isError && (
                <div className="flex items-center gap-1.5 text-xs text-red-400">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Save failed — check fields</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={!hasChanges || updateMutation.isPending}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                ) : (
                  <><Save className="w-4 h-4" /> Save Changes</>
                )}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
