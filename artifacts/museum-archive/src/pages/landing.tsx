import { Link } from "wouter";
import { motion } from "framer-motion";
import { Shield, Link2, Landmark, ArrowRight, Fingerprint, Globe, Scale, ExternalLink, Film, BookOpen, Building2, ShieldAlert } from "lucide-react";
import logoImage from "@assets/Crypto_ARTKIVELOGO3_1774808059158.png";
import heroBgImage from "@assets/hero_curator_female.png";
import { CONTRACT_ADDRESS, POLYGONSCAN_BASE } from "../lib/contract";

const FEATURES = [
  {
    icon: Fingerprint,
    title: "Immutable Provenance",
    description:
      "Every artifact receives a cryptographic fingerprint (SHA-256) and permanent IPFS record. Once archived on-chain, provenance cannot be altered or disputed.",
  },
  {
    icon: Shield,
    title: "Gasless Minting",
    description:
      "Museums mint ERC-721 tokens without managing wallets or paying gas fees. Our relay service handles blockchain complexity behind the scenes.",
  },
  {
    icon: Scale,
    title: "Loan Management",
    description:
      "Track inter-institutional loans with on-chain records. Every transfer, loan, and return is permanently logged in the provenance chain.",
  },
  {
    icon: Globe,
    title: "Edition Fundraising",
    description:
      "Launch NFT edition campaigns with fiat (Stripe) or crypto (MATIC) payment options. Democratize access while generating institutional revenue.",
  },
];

const STATS = [
  { label: "On-chain Contract", value: "Polygon Amoy" },
  { label: "Token Standard", value: "ERC-721" },
  { label: "Storage Layer", value: "IPFS" },
  { label: "Identity Hash", value: "SHA-256" },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  }),
};

const SPARKLES = [
  { top: "32%", left: "38%", size: 6, delay: 0, duration: 2.4, drift: -8 },
  { top: "44%", left: "32%", size: 4, delay: 0.6, duration: 2.8, drift: 6 },
  { top: "38%", left: "52%", size: 8, delay: 1.1, duration: 3.2, drift: -10 },
  { top: "55%", left: "45%", size: 5, delay: 0.3, duration: 2.6, drift: 8 },
  { top: "28%", left: "48%", size: 3, delay: 1.6, duration: 2.2, drift: -6 },
  { top: "50%", left: "58%", size: 6, delay: 0.9, duration: 3.0, drift: 10 },
  { top: "42%", left: "42%", size: 4, delay: 1.8, duration: 2.4, drift: -7 },
  { top: "60%", left: "38%", size: 5, delay: 0.4, duration: 2.9, drift: 9 },
];

function AnimatedSparkles() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      {SPARKLES.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            background: "radial-gradient(circle, rgba(255,220,140,1) 0%, rgba(212,175,55,0.8) 40%, rgba(212,175,55,0) 70%)",
            boxShadow: "0 0 12px 2px rgba(255,215,120,0.7)",
          }}
          animate={{
            opacity: [0, 1, 0.6, 1, 0],
            scale: [0.4, 1.2, 0.9, 1.3, 0.4],
            y: [0, s.drift, 0],
          }}
          transition={{
            duration: s.duration,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-full h-full max-w-[1400px] max-h-[900px] relative"
            style={{
              backgroundImage: `url(${heroBgImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.65,
              maskImage: "radial-gradient(ellipse 70% 65% at center, black 30%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse 70% 65% at center, black 30%, transparent 75%)",
            }}
          >
            <AnimatedSparkles />
          </div>
        </div>
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-primary/[0.03] blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-primary/[0.02] blur-[100px]" />
      </div>

      <nav className="relative z-10 flex items-center justify-between px-8 py-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <img src={logoImage} alt="CryptoArtkive" className="w-10 h-10 object-contain" style={{ filter: "drop-shadow(0 0 8px rgba(212,175,55,0.4))" }} />
          <span className="text-lg font-semibold tracking-wide text-foreground">CryptoArtkive</span>
        </div>
        <div className="flex items-center gap-6">
          <a
            href={`${POLYGONSCAN_BASE}/address/${CONTRACT_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="font-mono text-xs">{CONTRACT_ADDRESS.slice(0, 6)}…{CONTRACT_ADDRESS.slice(-4)}</span>
          </a>
          <Link
            href="/login"
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-all duration-200"
          >
            Enter Archive
          </Link>
        </div>
      </nav>

      <section className="relative z-10 max-w-7xl mx-auto px-8 pt-16 pb-24 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="w-40 h-40 mb-8"
        >
          <img
            src={logoImage}
            alt="CryptoArtkive"
            className="w-full h-full object-contain"
            style={{ filter: "drop-shadow(0 0 30px rgba(212,175,55,0.3))" }}
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] max-w-4xl"
        >
          Blockchain Provenance for{" "}
          <span className="text-primary">Cultural Heritage</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl leading-relaxed"
        >
          CryptoArtkive gives museums, galleries, archives, and libraries an immutable
          digital registry — powered by Polygon, IPFS, and cryptographic hashing — to
          authenticate, track, and monetize their collections.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mt-10 flex flex-col sm:flex-row gap-4 flex-wrap"
        >
          <Link href="/login">
            <button className="group px-8 py-3.5 rounded-lg bg-primary text-primary-foreground font-semibold text-base shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:brightness-110 transition-all duration-200 flex items-center gap-2">
              Explore the Archive
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
          <Link href="/login">
            <button className="px-8 py-3.5 rounded-lg border border-border text-foreground font-semibold text-base hover:bg-white/5 transition-all duration-200">
              NFT Store
            </button>
          </Link>
          <Link href="/partner">
            <button className="flex items-center gap-2 px-8 py-3.5 rounded-lg border border-primary/40 text-primary font-semibold text-base hover:bg-primary/10 transition-all duration-200">
              <Building2 className="w-4 h-4" />
              Partner With Us
            </button>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.6 }}
          className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Link2 className="w-4 h-4" />
          <span>Live on Polygon Amoy Testnet</span>
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px] shadow-green-500/50" />
        </motion.div>
      </section>

      <section className="relative z-10 max-w-7xl mx-auto px-8 pb-24">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeUp}
              className="text-center p-6 rounded-xl border border-border/50 bg-white/[0.02]"
            >
              <div className="text-lg font-bold text-primary">{stat.value}</div>
              <div className="mt-1 text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 max-w-7xl mx-auto px-8 pb-32">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold">
            Built for the <span className="text-primary">GLAM Sector</span>
          </h2>
          <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
            Galleries, Libraries, Archives, and Museums deserve institutional-grade
            tools for the digital age.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-6">
          {FEATURES.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={fadeUp}
                className="group p-8 rounded-2xl border border-border/50 bg-white/[0.02] hover:bg-white/[0.04] hover:border-primary/20 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-5 group-hover:bg-primary/15 transition-colors">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="relative z-10 max-w-7xl mx-auto px-8 pb-32">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-muted-foreground max-w-xl mx-auto mb-16">
            From physical artifact to permanent digital record in four steps.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-4 gap-8">
          {[
            { step: "01", title: "Register", desc: "Curators catalog artifacts with metadata, images, and provenance history." },
            { step: "02", title: "Hash & Pin", desc: "SHA-256 fingerprint is generated. Metadata and images are pinned to IPFS." },
            { step: "03", title: "Mint", desc: "An ERC-721 token is minted on Polygon, linking the on-chain record to IPFS." },
            { step: "04", title: "Track & Trade", desc: "Every loan, transfer, and sale is permanently logged in the provenance chain." },
          ].map((item, i) => (
            <motion.div
              key={item.step}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeUp}
              className="text-center"
            >
              <div className="text-4xl font-bold text-primary/30 mb-3 font-mono">{item.step}</div>
              <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 max-w-3xl mx-auto px-8 pb-32">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center p-12 rounded-2xl border border-primary/20 bg-primary/[0.03]"
        >
          <Landmark className="w-10 h-10 text-primary mx-auto mb-4" />
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to Secure Your Collection?</h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Join the next generation of cultural institutions using blockchain
            technology to protect and share their heritage.
          </p>
          <div className="flex items-center gap-4 justify-center flex-wrap">
            <Link href="/login">
              <button className="group px-8 py-3.5 rounded-lg bg-primary text-primary-foreground font-semibold text-base shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:brightness-110 transition-all duration-200 flex items-center gap-2">
                Enter the Archive
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
            <Link href="/partner">
              <button className="group px-8 py-3.5 rounded-lg border border-primary/40 text-primary font-semibold text-base hover:bg-primary/10 transition-all duration-200 flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Partner With Us
              </button>
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="relative z-10 border-t border-border/50 py-8 px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <img src={logoImage} alt="" className="w-5 h-5 object-contain opacity-60" />
            <span>CryptoArtkive</span>
            <span className="text-border">|</span>
            <span>Blockchain Provenance for Cultural Heritage</span>
          </div>
          <div className="text-xs text-muted-foreground/70 tracking-wide">
            Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford &copy; 2026
          </div>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <Link href="/partner" className="flex items-center gap-1.5 hover:text-primary transition-colors font-medium text-primary/80">
              <Building2 className="w-3 h-3" />
              Partner With Us
            </Link>
            <span className="text-border">|</span>
            <Link href="/about" className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <Building2 className="w-3 h-3" />
              About & Contact
            </Link>
            <span className="text-border">|</span>
            <Link href="/guide" className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <BookOpen className="w-3 h-3" />
              User Guide
            </Link>
            <span className="text-border">|</span>
            <Link href="/terms" className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <Scale className="w-3 h-3" />
              Terms of Service
            </Link>
            <span className="text-border">|</span>
            <Link href="/legal" className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <ShieldAlert className="w-3 h-3" />
              Legal Disclosures
            </Link>
            <span className="text-border">|</span>
            <Link href="/video" className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <Film className="w-3 h-3" />
              Pitch Video
            </Link>
            <span className="text-border">|</span>
            <a
              href={`${POLYGONSCAN_BASE}/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-primary transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              View Smart Contract
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
