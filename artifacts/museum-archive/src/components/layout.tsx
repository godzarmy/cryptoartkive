import { Link, useLocation } from "wouter";
import { Library, History, PlusCircle, ExternalLink, Lock, LogOut, ShieldCheck, Eye, EyeOff, ShoppingBag, Megaphone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import logoImage from "@assets/IMG_1185_1774363725334.png";
import { useAuth } from "../contexts/auth-context";

const PUBLIC_NAV = [
  { href: "/", label: "Collection", icon: Library },
  { href: "/loans", label: "Active Loans", icon: History },
  { href: "/store", label: "NFT Store", icon: ShoppingBag },
];

const CURATOR_NAV = [
  { href: "/", label: "Collection", icon: Library },
  { href: "/register", label: "Register Artifact", icon: PlusCircle },
  { href: "/loans", label: "Active Loans", icon: History },
  { href: "/fundraising", label: "Fundraising", icon: Megaphone },
  { href: "/store", label: "NFT Store", icon: ShoppingBag },
];

const CONTRACT_ADDRESS = "0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56";
const EXPLORER_URL = `https://amoy.polygonscan.com/address/${CONTRACT_ADDRESS}`;
const SHORT_ADDRESS = `${CONTRACT_ADDRESS.slice(0, 6)}…${CONTRACT_ADDRESS.slice(-4)}`;

function LogoCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const saturation = max === 0 ? 0 : (max - min) / max;
        const brightness = (r + g + b) / 3;
        if (saturation < 0.2 && brightness > 80) {
          const fade = Math.min(1, (brightness - 80) / 60);
          data[i + 3] = Math.round(data[i + 3] * (1 - fade));
        }
      }

      ctx.putImageData(imageData, 0, 0);
    };
    img.src = logoImage;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-contain"
      style={{ filter: "drop-shadow(0 0 14px rgba(212,175,55,0.7))" }}
    />
  );
}

function LoginModal({ onClose }: { onClose: () => void }) {
  const { login } = useAuth();
  const [view, setView] = useState<"login" | "forgot" | "forgot-sent">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setPending(true);
    setError("");
    const result = await login(email.trim(), password);
    setPending(false);
    if (result.success) {
      onClose();
    } else {
      setError(result.error ?? "Invalid email or password.");
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { success: boolean; emailSent?: boolean; resetUrl?: string };
      if (data.success) {
        if (data.resetUrl) setResetUrl(data.resetUrl);
        setView("forgot-sent");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const switchView = (v: "login" | "forgot") => {
    setError("");
    setView(v);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="relative z-10 w-full max-w-sm mx-4 bg-background border border-border rounded-2xl shadow-2xl p-8"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-display font-semibold">
              {view === "login" ? "Curator Login" : view === "forgot" ? "Reset Password" : "Check Your Email"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {view === "login" ? "Sign in to unlock curator access" : view === "forgot" ? "We'll send a reset link to your email" : "A reset link has been sent"}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {view === "login" && (
            <motion.form key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={handleLogin} className="space-y-3">
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                placeholder="Email address"
                autoFocus
                autoComplete="email"
                className="w-full px-4 py-3 bg-black/30 border border-border rounded-xl focus:outline-none focus:border-primary text-sm"
              />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full px-4 py-3 pr-12 bg-black/30 border border-border rounded-xl focus:outline-none focus:border-primary text-sm"
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" tabIndex={-1}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && (
                <p className="text-sm text-red-400 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />{error}
                </p>
              )}
              <button type="submit" disabled={pending || !email.trim() || !password} className="w-full py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                {pending ? "Signing in…" : "Sign In"}
              </button>
              <button type="button" onClick={() => switchView("forgot")} className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors pt-1">
                Forgot password?
              </button>
            </motion.form>
          )}

          {view === "forgot" && (
            <motion.form key="forgot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={handleForgot} className="space-y-3">
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                placeholder="Your email address"
                autoFocus
                autoComplete="email"
                className="w-full px-4 py-3 bg-black/30 border border-border rounded-xl focus:outline-none focus:border-primary text-sm"
              />
              {error && (
                <p className="text-sm text-red-400 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />{error}
                </p>
              )}
              <button type="submit" disabled={pending || !email.trim()} className="w-full py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                {pending ? "Sending…" : "Send Reset Link"}
              </button>
              <button type="button" onClick={() => switchView("login")} className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors pt-1">
                Back to login
              </button>
            </motion.form>
          )}

          {view === "forgot-sent" && (
            <motion.div key="sent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                If an account exists for <span className="text-foreground font-medium">{email}</span>, a reset link has been sent.
              </p>
              {resetUrl && (
                <div className="bg-black/30 border border-border rounded-xl p-3 space-y-2">
                  <p className="text-xs text-yellow-400 font-medium">No email service configured — use this link directly:</p>
                  <a href={resetUrl} className="text-xs text-primary underline break-all">{resetUrl}</a>
                </div>
              )}
              <button type="button" onClick={() => switchView("login")} className="w-full py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary/90 transition-all text-sm">
                Back to Login
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [online, setOnline] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const { isCurator, logout } = useAuth();

  const navItems = isCurator ? CURATOR_NAV : PUBLIC_NAV;

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? setOnline(true) : null))
      .catch(() => null);
  }, []);

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary/30" style={{ minWidth: 900 }}>
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="flex w-72 flex-shrink-0 fixed inset-y-0 left-0 z-50 flex-col border-r border-border bg-background/50 backdrop-blur-xl"
      >
        {/* Logo */}
        <div className="p-8 flex flex-col items-center border-b border-border/50">
          <div className="w-36 h-36 flex items-center justify-center mb-4">
            <LogoCanvas />
          </div>
          <h1 className="font-display text-xl tracking-widest text-center uppercase text-foreground/90">
            Crypto<span className="text-primary font-semibold">Artkive</span>
          </h1>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-8 px-4 space-y-2 overflow-y-auto">
          <div className="px-4 mb-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Management
          </div>
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="block relative">
                <div className={`
                  flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-300 group cursor-pointer
                  ${isActive
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-[inset_0_0_20px_rgba(212,175,55,0.05)]"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"}
                `}>
                  <Icon className={`w-5 h-5 transition-colors ${isActive ? "text-primary" : "group-hover:text-foreground"}`} strokeWidth={isActive ? 2 : 1.5} />
                  <span className="font-medium tracking-wide">{item.label}</span>
                  {isActive && (
                    <motion.div layoutId="sidebar-indicator" className="absolute left-0 w-1 h-8 bg-primary rounded-r-full" />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border/50 space-y-1">
          {isCurator ? (
            <div className="mb-2 px-4 py-2.5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary text-xs font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>Curator</span>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-400 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log out
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLogin(true)}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent hover:border-border/50 transition-all duration-200 text-sm"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span className="font-medium">Curator Login</span>
            </button>
          )}

          <div className="flex items-center gap-3 px-4 py-2 text-xs text-muted-foreground">
            <div className={`w-2 h-2 rounded-full shadow-[0_0_10px] flex-shrink-0 animate-pulse ${online ? "bg-green-500 shadow-green-500/50" : "bg-yellow-500 shadow-yellow-500/50"}`} />
            <span>Polygon Amoy Testnet</span>
          </div>
          <a
            href={EXPLORER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 text-xs text-muted-foreground hover:text-primary transition-colors group"
          >
            <ExternalLink className="w-3 h-3 flex-shrink-0 group-hover:text-primary" />
            <span className="font-mono">{SHORT_ADDRESS}</span>
          </a>
        </div>
      </motion.aside>

      <main className="flex-1 pl-72 min-w-0">
        <div className="max-w-7xl mx-auto px-8 py-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
          >
            {children}
          </motion.div>
        </div>
      </main>

      <AnimatePresence>
        {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
      </AnimatePresence>
    </div>
  );
}
