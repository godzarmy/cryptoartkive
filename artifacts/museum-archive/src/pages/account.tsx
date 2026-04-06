import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, Mail, ShieldCheck, Building2, Key, Users, Settings,
  Save, Eye, EyeOff, AlertCircle, CheckCircle, Plus, Copy, LogIn,
  ArrowLeft, Loader2, Crown, Pencil
} from "lucide-react";
import { useUserAuth } from "../contexts/user-auth-context";
import { useOrg } from "../contexts/org-context";

type Tab = "profile" | "password" | "team" | "org";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="flex items-center gap-1 px-2 py-1 rounded text-xs border border-border hover:bg-white/5 text-muted-foreground hover:text-foreground transition-all"
    >
      <Copy className="w-3 h-3" />
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function PasswordChangeForm() {
  const { changePassword, currentUser } = useUserAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const mismatch = next && confirm && next !== confirm;
  const weak = next && next.length < 8;
  const canSubmit = current && next && confirm && next === confirm && next.length >= 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const result = await changePassword(current, next);
    setLoading(false);
    if (result.success) {
      setStatus({ ok: true, msg: "Password changed successfully." });
      setCurrent(""); setNext(""); setConfirm("");
    } else {
      setStatus({ ok: false, msg: result.error ?? "Failed to change password" });
    }
  }

  return (
    <div className="space-y-5">
      {currentUser?.mustChangePassword && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-300">You're using a temporary password. Please change it now to secure your account.</p>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Current Password</label>
          <div className="relative">
            <input
              type={showCurrent ? "text" : "password"}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="Your current (or temporary) password"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button type="button" onClick={() => setShowCurrent((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">New Password</label>
          <div className="relative">
            <input
              type={showNext ? "text" : "password"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="At least 8 characters"
              className={`w-full rounded-xl border bg-background px-4 py-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 ${weak ? "border-destructive/60" : "border-border"}`}
            />
            <button type="button" onClick={() => setShowNext((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {showNext ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {weak && <p className="text-xs text-destructive mt-1">Must be at least 8 characters</p>}
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Confirm New Password</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat new password"
            className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 ${mismatch ? "border-destructive/60" : "border-border"}`}
          />
          {mismatch && <p className="text-xs text-destructive mt-1">Passwords do not match</p>}
        </div>
        {status && (
          <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${status.ok ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
            {status.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {status.msg}
          </div>
        )}
        <button
          type="submit"
          disabled={!canSubmit || loading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
          {loading ? "Changing…" : "Change Password"}
        </button>
      </form>
    </div>
  );
}

function ProfileForm() {
  const { currentUser, updateAccount } = useUserAuth();
  const [name, setName] = useState(currentUser?.name ?? "");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => { setName(currentUser?.name ?? ""); }, [currentUser?.name]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || name.trim() === currentUser?.name) return;
    setLoading(true);
    setStatus(null);
    const result = await updateAccount(name.trim());
    setLoading(false);
    setStatus({ ok: result.success, msg: result.success ? "Name updated." : (result.error ?? "Failed") });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-muted/20 px-4 py-3">
          <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><Mail className="w-3 h-3" /> Email</div>
          <div className="text-sm text-foreground font-medium">{currentUser?.email}</div>
        </div>
        <div className="rounded-xl border border-border bg-muted/20 px-4 py-3">
          <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5"><ShieldCheck className="w-3 h-3" /> Role</div>
          <div className={`text-sm font-semibold ${currentUser?.role === "admin" ? "text-primary" : "text-foreground"} flex items-center gap-1`}>
            {currentUser?.role === "admin" ? <><Crown className="w-3.5 h-3.5 text-primary" /> Admin</> : "Curator"}
          </div>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        {status && (
          <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${status.ok ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
            {status.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {status.msg}
          </div>
        )}
        <button
          type="submit"
          disabled={!name.trim() || name.trim() === currentUser?.name || loading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {loading ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

function TeamSection() {
  const { currentUser, teamMembers, inviteTeamMember, refreshAccount } = useUserAuth();
  const [showInvite, setShowInvite] = useState(false);
  const [invName, setInvName] = useState("");
  const [invEmail, setInvEmail] = useState("");
  const [invRole, setInvRole] = useState<"curator" | "admin">("curator");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string; tempPassword?: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const result = await inviteTeamMember(invName.trim(), invEmail.trim().toLowerCase(), invRole);
    setLoading(false);
    if (result.success) {
      setStatus({ ok: true, msg: `Invite sent to ${invEmail}`, tempPassword: result.tempPassword });
      setInvName(""); setInvEmail(""); setShowInvite(false);
    } else {
      setStatus({ ok: false, msg: result.error ?? "Failed to invite" });
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        {teamMembers.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                {m.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  {m.name}
                  {m.id === currentUser?.userId && <span className="text-xs text-muted-foreground">(you)</span>}
                </div>
                <div className="text-xs text-muted-foreground">{m.email}</div>
              </div>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full border ${m.role === "admin" ? "border-primary/30 bg-primary/10 text-primary" : "border-border bg-muted/30 text-muted-foreground"}`}>
              {m.role === "admin" ? "Admin" : "Curator"}
            </span>
          </div>
        ))}
      </div>

      {status && (
        <div className={`rounded-xl border px-4 py-3 text-sm ${status.ok ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
          <div className="flex items-center gap-2 mb-1">
            {status.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {status.msg}
          </div>
          {status.tempPassword && (
            <div className="mt-2 flex items-center gap-2 bg-background/60 border border-border rounded-lg px-3 py-2">
              <span className="font-mono text-xs text-foreground">{status.tempPassword}</span>
              <CopyButton text={status.tempPassword} />
            </div>
          )}
        </div>
      )}

      {currentUser?.role === "admin" && (
        <div>
          {!showInvite ? (
            <button
              onClick={() => setShowInvite(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-white/5 transition-all"
            >
              <Plus className="w-4 h-4" /> Invite Team Member
            </button>
          ) : (
            <form onSubmit={submit} className="rounded-xl border border-border bg-muted/20 p-5 space-y-4">
              <h4 className="text-sm font-semibold text-foreground">Invite New Member</h4>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <input
                  type="email"
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  placeholder="Email address"
                  required
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={invRole}
                  onChange={(e) => setInvRole(e.target.value as "curator" | "admin")}
                  className="flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="curator">Curator</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={loading || !invName.trim() || !invEmail.trim()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 transition-all"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {loading ? "Inviting…" : "Send Invite"}
                </button>
                <button type="button" onClick={() => { setShowInvite(false); setStatus(null); }} className="px-4 py-2.5 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground transition-all">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function OrgSettingsForm({ orgSlug }: { orgSlug: string }) {
  const { currentUser, orgData, updateOrgSettings } = useUserAuth();
  const [name, setName] = useState(orgData?.name ?? "");
  const [logo, setLogo] = useState(orgData?.logoUrl ?? "");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => { setName(orgData?.name ?? ""); setLogo(orgData?.logoUrl ?? ""); }, [orgData]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const result = await updateOrgSettings({ name: name.trim() || undefined, logoUrl: logo.trim() || null });
    setLoading(false);
    setStatus({ ok: result.success, msg: result.success ? "Organisation updated." : (result.error ?? "Failed") });
  }

  if (currentUser?.role !== "admin") {
    return (
      <div className="rounded-xl border border-border bg-muted/20 px-4 py-6 text-center">
        <Settings className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Only admin users can edit organisation settings.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="text-sm font-medium text-foreground mb-1.5 block">Organisation Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground mb-1.5 block">Logo URL</label>
        <input
          type="url"
          value={logo}
          onChange={(e) => setLogo(e.target.value)}
          placeholder="https://…"
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>
      <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
        <div className="text-xs text-muted-foreground mb-1">Organisation Slug</div>
        <div className="font-mono text-sm text-foreground">{orgSlug}</div>
        <div className="text-xs text-muted-foreground mt-1">The slug cannot be changed after creation.</div>
      </div>
      {status && (
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${status.ok ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
          {status.ok ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {status.msg}
        </div>
      )}
      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 transition-all"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {loading ? "Saving…" : "Save Organisation"}
      </button>
    </form>
  );
}

function LoginPrompt({ orgSlug }: { orgSlug: string }) {
  const { loginWithEmail, currentUser } = useUserAuth();
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await loginWithEmail(email, password, orgSlug);
    setLoading(false);
    if (!result.success) { setError(result.error ?? "Login failed"); return; }
    if (result.mustChangePassword) setLocation(`/${orgSlug}/account`);
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-6">
          <Link href={`/${orgSlug}/dashboard`} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-xl font-bold text-foreground">Sign in to your account</h1>
        </div>
        <div className="bg-card border border-border rounded-2xl p-7 shadow-xl">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.org"
                required
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  required
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <AlertCircle className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 transition-all"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
          <p className="text-center text-xs text-muted-foreground mt-5">
            New to CryptoArtkive?{" "}
            <Link href="/onboard" className="text-primary hover:underline">Register your institution</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Account({ orgSlug }: { orgSlug: string }) {
  const { currentUser, logout, orgData } = useUserAuth();
  const { org } = useOrg();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<Tab>("profile");

  if (!currentUser) return <LoginPrompt orgSlug={orgSlug} />;

  if (currentUser.mustChangePassword && tab !== "password") {
    setTab("password");
  }

  const tabs = [
    { id: "profile" as Tab, label: "Profile", icon: User },
    { id: "password" as Tab, label: "Password", icon: Key, badge: currentUser.mustChangePassword },
    { id: "team" as Tab, label: "Team", icon: Users },
    ...(currentUser.role === "admin" ? [{ id: "org" as Tab, label: "Organisation", icon: Settings }] : []),
  ];

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex items-center gap-3 mb-8">
        <Link href={`/${orgSlug}/dashboard`} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Account</h1>
          <p className="text-sm text-muted-foreground">{orgData?.name ?? org?.name ?? orgSlug}</p>
        </div>
        <button
          onClick={() => { logout(); setLocation(`/${orgSlug}/dashboard`); }}
          className="ml-auto text-xs text-muted-foreground hover:text-destructive transition-colors px-3 py-1.5 rounded-lg border border-border hover:border-destructive/30"
        >
          Sign out
        </button>
      </div>

      <div className="flex items-center gap-2 mb-6 border-b border-border pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-all -mb-px relative ${
                tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              {t.badge && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-amber-500 rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="bg-card border border-border rounded-2xl p-7 shadow-sm"
        >
          {tab === "profile" && <ProfileForm />}
          {tab === "password" && <PasswordChangeForm />}
          {tab === "team" && <TeamSection />}
          {tab === "org" && <OrgSettingsForm orgSlug={orgSlug} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
