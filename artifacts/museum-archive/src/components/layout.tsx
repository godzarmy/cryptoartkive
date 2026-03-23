import { Link, useLocation } from "wouter";
import {
  Library,
  History,
  PlusCircle,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

const navItems = [
  { href: "/", label: "Collection", icon: Library },
  { href: "/register", label: "Register", icon: PlusCircle },
  { href: "/loans", label: "Loans", icon: History },
];

const CONTRACT_ADDRESS = "0x5F03fF6625e805774cAa2991d4ecE13A9fD72b56";
const EXPLORER_URL = `https://amoy.polygonscan.com/address/${CONTRACT_ADDRESS}`;
const SHORT_ADDRESS = `${CONTRACT_ADDRESS.slice(0, 6)}…${CONTRACT_ADDRESS.slice(-4)}`;

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [online, setOnline] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? setOnline(true) : null))
      .catch(() => null);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location]);

  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  const SidebarContent = () => (
    <>
      <div className="p-8 flex flex-col items-center border-b border-border/50">
        <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center border border-primary/20 shadow-[0_0_30px_rgba(212,175,55,0.2)] mb-4 overflow-hidden">
          <img
            src="/logo.svg"
            alt="CryptoArchive logo"
            className="w-14 h-14 object-contain"
            style={{ color: "#D4AF37", filter: "invert(75%) sepia(50%) saturate(600%) hue-rotate(5deg) brightness(95%)" }}
          />
        </div>
        <h1 className="font-display text-xl tracking-widest text-center uppercase text-foreground/90">
          Crypto<br /><span className="text-primary font-semibold">Archive</span>
        </h1>
      </div>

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
                <span className="font-medium tracking-wide">{item.label === "Register" ? "Register Artifact" : item.label === "Loans" ? "Active Loans" : item.label}</span>
                {isActive && (
                  <motion.div layoutId="sidebar-indicator" className="absolute left-0 w-1 h-8 bg-primary rounded-r-full" />
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50 space-y-1">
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
    </>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary/30">

      {/* ── Desktop Sidebar (md+) ── */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="hidden md:flex w-72 fixed inset-y-0 left-0 z-50 flex-col border-r border-border bg-background/50 backdrop-blur-xl"
      >
        <SidebarContent />
      </motion.aside>

      {/* ── Mobile: Top Header bar ── */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-4 border-b border-border bg-background/80 backdrop-blur-xl">
        <button
          onClick={() => setDrawerOpen(true)}
          className="p-2 -ml-2 rounded-lg hover:bg-white/5 transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <img
            src="/logo.svg"
            alt="logo"
            className="w-6 h-6"
            style={{ filter: "invert(75%) sepia(50%) saturate(600%) hue-rotate(5deg) brightness(95%)" }}
          />
          <span className="font-display text-sm tracking-widest uppercase">
            Crypto<span className="text-primary font-semibold">Archive</span>
          </span>
        </div>
        <div className={`w-2 h-2 rounded-full ${online ? "bg-green-500" : "bg-yellow-500"}`} />
      </header>

      {/* ── Mobile Drawer overlay ── */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              key="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="md:hidden fixed inset-y-0 left-0 z-[70] w-72 flex flex-col border-r border-border bg-background"
            >
              <button
                onClick={() => setDrawerOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/5"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Main Content ── */}
      <main className="flex-1 md:pl-72">
        {/* top spacer on mobile for header */}
        <div className="md:hidden h-14" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-12 pb-24 md:pb-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
          >
            {children}
          </motion.div>
        </div>
      </main>

      {/* ── Mobile Bottom Navigation ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex border-t border-border bg-background/90 backdrop-blur-xl">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="flex-1">
              <div className={`flex flex-col items-center gap-1 py-3 transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2 : 1.5} />
                <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
