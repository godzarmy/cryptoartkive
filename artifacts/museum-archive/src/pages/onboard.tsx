import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, User, Mail, Globe, ArrowRight, ArrowLeft, CheckCircle, Copy, Eye, EyeOff, Lock, AlertCircle } from "lucide-react";
import logoImage from "@assets/Crypto_ARTKIVELOGO3_1774808059158.png";

type Step = 1 | 2 | 3;

interface FormData {
  orgName: string;
  orgSlug: string;
  logoUrl: string;
  contactName: string;
  contactEmail: string;
}

interface SuccessData {
  orgSlug: string;
  orgName: string;
  emailSent: boolean;
  tempPassword?: string;
}

function SlugPreview({ slug }: { slug: string }) {
  if (!slug) return null;
  return (
    <p className="text-xs text-muted-foreground mt-1 font-mono">
      cryptoartkive.replit.app/<span className="text-primary">{slug}</span>/dashboard
    </p>
  );
}

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
              i + 1 < current
                ? "bg-primary border-primary text-primary-foreground"
                : i + 1 === current
                ? "border-primary text-primary"
                : "border-border text-muted-foreground"
            }`}
          >
            {i + 1 < current ? "✓" : i + 1}
          </div>
          {i < total - 1 && (
            <div className={`h-px w-8 transition-all ${i + 1 < current ? "bg-primary" : "bg-border"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs border border-border hover:bg-white/5 text-muted-foreground hover:text-foreground transition-all"
    >
      <Copy className="w-3.5 h-3.5" />
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

export default function Onboard() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormData>({
    orgName: "",
    orgSlug: "",
    logoUrl: "",
    contactName: "",
    contactEmail: "",
  });
  const [slugDirty, setSlugDirty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<SuccessData | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  function deriveSlug(name: string) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  }

  function set(field: keyof FormData, value: string) {
    if (field === "orgName") {
      setForm((prev) => ({
        ...prev,
        orgName: value,
        orgSlug: slugDirty ? prev.orgSlug : deriveSlug(value),
      }));
    } else {
      setForm((prev) => ({ ...prev, [field]: value }));
    }
  }

  const step1Valid = form.orgName.trim().length >= 2 && form.orgSlug.length >= 2 && /^[a-z0-9-]+$/.test(form.orgSlug);
  const step2Valid = form.contactName.trim().length >= 1 && /\S+@\S+\.\S+/.test(form.contactEmail);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgName: form.orgName.trim(),
          orgSlug: form.orgSlug.trim(),
          logoUrl: form.logoUrl.trim() || undefined,
          contactName: form.contactName.trim(),
          contactEmail: form.contactEmail.trim().toLowerCase(),
        }),
      });
      const data = (await res.json()) as {
        org?: { slug: string; name: string };
        emailSent?: boolean;
        tempPassword?: string;
        token?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? `Request failed (HTTP ${res.status})`);
        return;
      }
      if (data.token) {
        localStorage.setItem(`user_token_${data.org?.slug}`, data.token);
        localStorage.setItem(`curator_role_${data.org?.slug}`, "curator");
      }
      setSuccess({
        orgSlug: data.org!.slug,
        orgName: data.org!.name,
        emailSent: data.emailSent ?? false,
        tempPassword: data.tempPassword,
      });
      setStep(3);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg"
      >
        <div className="flex items-center gap-3 mb-8">
          <Link href="/">
            <img src={logoImage} alt="CryptoArtkive" className="h-10 w-auto object-contain" style={{ filter: "drop-shadow(0 0 8px rgba(212,175,55,0.4))" }} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-foreground">Partner Onboarding</h1>
            <p className="text-xs text-muted-foreground">Set up your institution on CryptoArtkive</p>
          </div>
        </div>

        {step < 3 && <StepIndicator current={step} total={2} />}

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
                <div className="flex items-center gap-2 mb-6">
                  <Building2 className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold">Organisation Details</h2>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Institution Name <span className="text-destructive">*</span></label>
                    <input
                      type="text"
                      value={form.orgName}
                      onChange={(e) => set("orgName", e.target.value)}
                      placeholder="e.g. The Metropolitan Museum of Art"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">URL Slug <span className="text-destructive">*</span></label>
                    <input
                      type="text"
                      value={form.orgSlug}
                      onChange={(e) => {
                        setSlugDirty(true);
                        setForm((p) => ({ ...p, orgSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") }));
                      }}
                      placeholder="e.g. metropolitan-museum"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono transition-all"
                    />
                    <SlugPreview slug={form.orgSlug} />
                    <p className="text-xs text-muted-foreground mt-1">Lowercase letters, numbers, and hyphens only. Cannot be changed later.</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" /> Logo URL <span className="text-muted-foreground font-normal">(optional)</span>
                    </label>
                    <input
                      type="url"
                      value={form.logoUrl}
                      onChange={(e) => set("logoUrl", e.target.value)}
                      placeholder="https://your-institution.org/logo.png"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  </div>
                </div>

                <button
                  onClick={() => setStep(2)}
                  disabled={!step1Valid}
                  className="mt-8 w-full flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-center text-xs text-muted-foreground mt-4">
                  Already have an account?{" "}
                  <Link href="/login" className="text-primary hover:underline">Sign in</Link>
                </p>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
                <div className="flex items-center gap-2 mb-6">
                  <User className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold">Administrator Account</h2>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Your Full Name <span className="text-destructive">*</span></label>
                    <input
                      type="text"
                      value={form.contactName}
                      onChange={(e) => set("contactName", e.target.value)}
                      placeholder="e.g. Jane Smith"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> Email Address <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="email"
                      value={form.contactEmail}
                      onChange={(e) => set("contactEmail", e.target.value)}
                      placeholder="jane@your-institution.org"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                  </div>

                  <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                    <div className="flex items-start gap-3">
                      <Lock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="text-xs text-muted-foreground leading-relaxed">
                        A temporary password will be generated and sent to your email. You'll be required to change it on first login.
                      </div>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                    <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                    <p className="text-sm text-destructive">{error}</p>
                  </div>
                )}

                <div className="mt-8 flex gap-3">
                  <button
                    onClick={() => { setStep(1); setError(null); }}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    onClick={submit}
                    disabled={!step2Valid || loading}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                        Creating…
                      </span>
                    ) : (
                      <><CheckCircle className="w-4 h-4" /> Create Account</>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && success && (
            <motion.div key="step3" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
              <div className="bg-card border border-border rounded-2xl p-8 shadow-xl text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                  className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mx-auto mb-5"
                >
                  <CheckCircle className="w-8 h-8 text-primary" />
                </motion.div>

                <h2 className="text-xl font-bold text-foreground mb-2">Welcome, {form.contactName.split(" ")[0]}!</h2>
                <p className="text-muted-foreground text-sm mb-6">
                  <span className="text-foreground font-medium">{success.orgName}</span> is now on CryptoArtkive.
                </p>

                {success.emailSent ? (
                  <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-4 mb-6 text-left">
                    <div className="flex items-center gap-2 text-green-400 text-sm font-medium mb-1">
                      <Mail className="w-4 h-4" /> Login details sent
                    </div>
                    <p className="text-xs text-muted-foreground">Check your inbox at <span className="text-foreground">{form.contactEmail}</span> for your temporary password.</p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 mb-6 text-left">
                    <div className="flex items-center gap-2 text-amber-400 text-sm font-medium mb-3">
                      <AlertCircle className="w-4 h-4" /> Email delivery unavailable — save your temporary password now
                    </div>
                    <div className="flex items-center justify-between gap-3 bg-background/60 border border-border rounded-lg px-3 py-2.5">
                      <span className="font-mono text-sm text-foreground tracking-wider select-all">
                        {showPassword ? success.tempPassword : "•".repeat((success.tempPassword ?? "").length)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setShowPassword((v) => !v)} className="p-1 text-muted-foreground hover:text-foreground transition-colors">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <CopyButton text={success.tempPassword ?? ""} />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">You will be asked to change this on first login.</p>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => setLocation(`/${success.orgSlug}/account`)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 transition-all"
                  >
                    Go to My Account <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setLocation(`/${success.orgSlug}/dashboard`)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 py-3 transition-all"
                  >
                    Go to Dashboard
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-xs text-muted-foreground mt-6">
          <Link href="/" className="hover:text-foreground transition-colors">← Back to home</Link>
          {" · "}
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
          {" · "}
          <Link href="/legal" className="hover:text-foreground transition-colors">Legal Disclosures</Link>
        </p>
      </motion.div>
    </div>
  );
}
