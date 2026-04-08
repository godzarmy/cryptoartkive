import { Link, useLocation } from "wouter";
import { Library, History, PlusCircle, ExternalLink, ShieldCheck, Users, ShoppingBag, Megaphone, ChevronDown, LayoutDashboard, BookOpen, Coins, Scale, Send, Building2, ChevronLeft, UserCircle, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import logoImage from "@assets/Crypto_ARTKIVELOGO3_1774808059158.png";
import { useAuth } from "../contexts/auth-context";
import { useUserAuth } from "../contexts/user-auth-context";
import { useOrg } from "../contexts/org-context";
import { CONTRACT_ADDRESS, POLYGONSCAN_BASE } from "../lib/contract";

const PUBLIC_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/collection", label: "Collection", icon: Library },
  { href: "/loans", label: "Active Loans", icon: History },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/store", label: "NFT Store", icon: ShoppingBag },
  { href: "/token", label: "Get MUSE", icon: Coins },
  { href: "/guide", label: "User Guide", icon: BookOpen },
  { href: "/terms", label: "Terms of Service", icon: Scale },
  { href: "/about", label: "About & Contact", icon: Building2 },
];

const CURATOR_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/collection", label: "Collection", icon: Library },
  { href: "/register", label: "Register Artifact", icon: PlusCircle },
  { href: "/loans", label: "Active Loans", icon: History },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/fundraising", label: "Fundraising", icon: Megaphone },
  { href: "/store", label: "NFT Store", icon: ShoppingBag },
  { href: "/token", label: "Get MUSE", icon: Coins },
  ...(import.meta.env["VITE_TOKEN_SALE_ADDRESS"]
    ? [{ href: "/token/airdrop", label: "Airdrop MUSE", icon: Send }]
    : []),
  { href: "/account", label: "My Account", icon: UserCircle },
  { href: "/guide", label: "User Guide", icon: BookOpen },
  { href: "/terms", label: "Terms of Service", icon: Scale },
  { href: "/about", label: "About & Contact", icon: Building2 },
];

const EXPLORER_URL = `${POLYGONSCAN_BASE}/address/${CONTRACT_ADDRESS}`;
const SHORT_ADDRESS = `${CONTRACT_ADDRESS.slice(0, 6)}…${CONTRACT_ADDRESS.slice(-4)}`;

function LogoCanvas() {
  return (
    <img
      src={logoImage}
      alt="Crypto Artkive"
      className="w-full h-full object-contain"
      style={{ filter: "drop-shadow(0 0 14px rgba(212,175,55,0.5))" }}
    />
  );
}

function RoleDropdown() {
  const { isCurator, setRole } = useAuth();
  const { currentUser } = useUserAuth();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const switchTo = async (role: "curator" | "public") => {
    setOpen(false);
    if ((role === "curator") === isCurator) return;
    setSwitching(true);
    await setRole(role);
    setSwitching(false);
  };

  const displayName = currentUser?.name ?? (isCurator ? "Curator (Key)" : "Public Visitor");
  const displayIcon = currentUser ? <UserCircle className="w-4 h-4" /> : isCurator ? <ShieldCheck className="w-4 h-4" /> : <Users className="w-4 h-4" />;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg border transition-all duration-200 text-sm ${
          isCurator || currentUser
            ? "bg-primary/10 border-primary/20 text-primary"
            : "bg-white/5 border-border/50 text-muted-foreground hover:text-foreground"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {displayIcon}
          <span className="font-medium truncate">{displayName}</span>
          {switching && <span className="text-xs opacity-60 shrink-0">switching…</span>}
        </div>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {currentUser && (
        <div className="px-4 py-1 text-[10px] text-muted-foreground truncate">{currentUser.email}</div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full mb-2 left-0 right-0 bg-background border border-border rounded-xl shadow-xl overflow-hidden z-50"
          >
            <button
              onClick={() => switchTo("public")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-left ${
                !isCurator ? "text-foreground bg-white/5" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <div>
                <div className="font-medium">Public Visitor</div>
                <div className="text-xs text-muted-foreground">Browse the collection</div>
              </div>
              {!isCurator && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
            </button>
            <div className="h-px bg-border mx-3" />
            <button
              onClick={() => switchTo("curator")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors text-left ${
                isCurator ? "text-primary bg-primary/5" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <div>
                <div className="font-medium">Curator (Key)</div>
                <div className="text-xs text-muted-foreground">Legacy shared-key access</div>
              </div>
              {isCurator && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [online, setOnline] = useState(false);
  const { isCurator } = useAuth();
  const { org } = useOrg();

  const navItems = isCurator ? CURATOR_NAV : PUBLIC_NAV;

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? setOnline(true) : null))
      .catch(() => null);
  }, []);

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary/30">
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="flex w-72 flex-shrink-0 fixed inset-y-0 left-0 z-50 flex-col border-r border-border bg-background/50 backdrop-blur-xl"
      >
        {/* Logo */}
        <Link href="/dashboard" className="block">
          <div className="p-8 flex flex-col items-center border-b border-border/50 hover:bg-white/[0.02] transition-colors cursor-pointer">
            <div className="w-44 h-44 flex items-center justify-center">
              <LogoCanvas />
            </div>
            {org && (
              <p className="mt-2 text-xs font-medium text-muted-foreground text-center truncate w-full px-2">
                {org.name}
              </p>
            )}
          </div>
        </Link>

        {/* Switch org link */}
        <a
          href="/"
          className="flex items-center gap-1.5 px-5 py-2 text-xs text-muted-foreground hover:text-foreground transition-colors border-b border-border/30 bg-white/[0.01] hover:bg-white/[0.03]"
        >
          <ChevronLeft className="w-3 h-3" />
          All Organisations
        </a>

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
        <div className="p-4 border-t border-border/50 space-y-2">
          <RoleDropdown />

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
          <div className="px-4 py-3 text-[10px] text-muted-foreground/50 text-center border-t border-border/30 tracking-wide">
            Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford &copy; 2026
          </div>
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
    </div>
  );
}
