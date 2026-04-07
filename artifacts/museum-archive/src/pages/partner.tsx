import { useState } from "react";
import { Link } from "wouter";
import { Building2, User, Mail, Phone, Globe, Layers, FileText, ArrowLeft, ArrowRight, CheckCircle, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import logoImage from "@assets/Crypto_ARTKIVELOGO3_1774808059158.png";

const ORG_TYPES = [
  { value: "museum", label: "Museum" },
  { value: "gallery", label: "Gallery" },
  { value: "library", label: "Library" },
  { value: "archive", label: "Archive" },
  { value: "university", label: "University / Academic" },
  { value: "other", label: "Other" },
];

const COLLECTION_SIZES = [
  "Under 100 items",
  "100–500 items",
  "500–2,000 items",
  "2,000–10,000 items",
  "10,000–50,000 items",
  "50,000+ items",
];

interface FormData {
  orgName: string;
  orgType: string;
  website: string;
  contactName: string;
  contactTitle: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  collectionSize: string;
}

const EMPTY: FormData = {
  orgName: "",
  orgType: "",
  website: "",
  contactName: "",
  contactTitle: "",
  contactEmail: "",
  contactPhone: "",
  description: "",
  collectionSize: "",
};

function Field({
  label,
  icon: Icon,
  required,
  children,
}: {
  label: string;
  icon?: React.ElementType;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {label}
        {required && <span className="text-primary/70 text-xs">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm transition-colors placeholder:text-muted-foreground/40";

export default function Partner() {
  const [form, setForm] = useState<FormData>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof FormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.orgName || !form.orgType || !form.contactName || !form.contactEmail || !form.description) {
      setError("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/partner/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgName: form.orgName.trim(),
          orgType: form.orgType,
          website: form.website.trim() || null,
          contactName: form.contactName.trim(),
          contactTitle: form.contactTitle.trim() || null,
          contactEmail: form.contactEmail.trim(),
          contactPhone: form.contactPhone.trim() || null,
          description: form.description.trim(),
          collectionSize: form.collectionSize || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit application");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="flex items-center gap-4 mb-10">
            <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <img src={logoImage} alt="CryptoArtkive" className="w-8 h-8 object-contain" style={{ filter: "drop-shadow(0 0 6px rgba(212,175,55,0.5))" }} />
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">CryptoArtkive</span>
          </div>

          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-16 space-y-5"
              >
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-primary" />
                  </div>
                </div>
                <h1 className="text-3xl font-serif font-semibold">Application Received</h1>
                <p className="text-muted-foreground max-w-md mx-auto text-sm leading-relaxed">
                  Thank you for your interest in CryptoArtkive. We've sent a confirmation to{" "}
                  <strong className="text-foreground">{form.contactEmail}</strong> and our team will
                  review your application within 2–3 business days.
                </p>
                <Link href="/" className="inline-block mt-4 text-sm text-primary hover:underline">
                  ← Back to home
                </Link>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-8">
                  <h1 className="text-4xl font-serif font-semibold mb-3">Partner With Us</h1>
                  <p className="text-muted-foreground text-base leading-relaxed">
                    Tell us about your institution and collection. Once reviewed and accepted by our
                    team, you'll receive an invitation to create your CryptoArtkive account.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                  <div className="space-y-5 border border-border/50 rounded-2xl p-6 bg-white/[0.02]">
                    <h2 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground flex items-center gap-2">
                      <Building2 className="w-4 h-4" /> Organisation
                    </h2>

                    <Field label="Organisation Name" icon={Building2} required>
                      <input
                        type="text"
                        value={form.orgName}
                        onChange={set("orgName")}
                        className={inputCls}
                        placeholder="e.g. The Smithsonian Institution"
                        required
                      />
                    </Field>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Field label="Organisation Type" required>
                        <div className="relative">
                          <select
                            value={form.orgType}
                            onChange={set("orgType")}
                            className={`${inputCls} appearance-none pr-8`}
                            required
                          >
                            <option value="" disabled>Select type…</option>
                            {ORG_TYPES.map((t) => (
                              <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        </div>
                      </Field>

                      <Field label="Collection Size">
                        <div className="relative">
                          <select
                            value={form.collectionSize}
                            onChange={set("collectionSize")}
                            className={`${inputCls} appearance-none pr-8`}
                          >
                            <option value="">Not sure / prefer not to say</option>
                            {COLLECTION_SIZES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        </div>
                      </Field>
                    </div>

                    <Field label="Website" icon={Globe}>
                      <input
                        type="url"
                        value={form.website}
                        onChange={set("website")}
                        className={inputCls}
                        placeholder="https://yourmuseum.org"
                      />
                    </Field>

                    <Field label="About Your Collection" icon={FileText} required>
                      <textarea
                        value={form.description}
                        onChange={set("description")}
                        className={`${inputCls} resize-none h-28`}
                        placeholder="Briefly describe your collection, its significance, and why you're interested in blockchain provenance..."
                        required
                        minLength={10}
                        maxLength={2000}
                      />
                      <p className="text-[11px] text-muted-foreground/50 text-right">{form.description.length}/2000</p>
                    </Field>
                  </div>

                  <div className="space-y-5 border border-border/50 rounded-2xl p-6 bg-white/[0.02]">
                    <h2 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground flex items-center gap-2">
                      <User className="w-4 h-4" /> Primary Contact
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Field label="Full Name" icon={User} required>
                        <input
                          type="text"
                          value={form.contactName}
                          onChange={set("contactName")}
                          className={inputCls}
                          placeholder="Jane Smith"
                          required
                        />
                      </Field>

                      <Field label="Title / Role">
                        <input
                          type="text"
                          value={form.contactTitle}
                          onChange={set("contactTitle")}
                          className={inputCls}
                          placeholder="e.g. Director of Collections"
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Field label="Email Address" icon={Mail} required>
                        <input
                          type="email"
                          value={form.contactEmail}
                          onChange={set("contactEmail")}
                          className={inputCls}
                          placeholder="jane@museum.org"
                          required
                        />
                      </Field>

                      <Field label="Phone (Optional)" icon={Phone}>
                        <input
                          type="tel"
                          value={form.contactPhone}
                          onChange={set("contactPhone")}
                          className={inputCls}
                          placeholder="+1 (555) 000-0000"
                        />
                      </Field>
                    </div>
                  </div>

                  {error && (
                    <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-[0_0_30px_rgba(212,175,55,0.2)] flex items-center justify-center gap-2 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:translate-y-0"
                  >
                    {loading ? "Submitting…" : "Submit Application"}
                    {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>

                  <p className="text-center text-xs text-muted-foreground/60">
                    Fields marked <span className="text-primary/70">*</span> are required.
                    Your information will only be used to evaluate your application.
                  </p>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
