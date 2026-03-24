import { Link, useLocation } from "wouter";
import { Library, History, PlusCircle, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import logoImage from "@assets/IMG_0218_1774344698629.png";

const navItems = [
  { href: "/", label: "Collection", icon: Library },
  { href: "/register", label: "Register Artifact", icon: PlusCircle },
  { href: "/loans", label: "Active Loans", icon: History },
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
        // Remove grey/white pixels (low saturation) — preserves gold (high saturation)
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

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [online, setOnline] = useState(false);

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
            Crypto<br /><span className="text-primary font-semibold">Artkive</span>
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
    </div>
  );
}
