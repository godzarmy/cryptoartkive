import { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Target,
  Zap,
  Mail,
  ExternalLink,
  ChevronRight,
  Shield,
  Coins,
  Link2,
  Fingerprint,
  Globe,
} from "lucide-react";
import { CONTRACT_ADDRESS, POLYGONSCAN_BASE } from "../lib/contract";

const EXPLORER_URL = `${POLYGONSCAN_BASE}/address/${CONTRACT_ADDRESS}`;

const WHY_ITEMS = [
  {
    icon: Target,
    title: "Built for GLAM — Not Generic Blockchain",
    desc: "Every feature is designed around the real workflows of museums, galleries, archives, and libraries. We speak the language of provenance, loans, and cultural stewardship.",
  },
  {
    icon: Zap,
    title: "Gasless Minting Removes the Barrier",
    desc: "Institutions don't need crypto wallets or technical staff to mint NFTs. Our relay service handles gas fees so curators can focus on artifacts, not blockchain.",
  },
  {
    icon: Coins,
    title: "Three Revenue Streams",
    desc: "NFT edition fundraising, the MUSE institutional token economy, and white-label licensing give institutions multiple ways to monetize their collections.",
  },
  {
    icon: Shield,
    title: "Tamper-Evident by Design",
    desc: "Provenance records are cryptographically fingerprinted with SHA-256 and anchored to the Polygon blockchain. Once recorded, history cannot be silently altered.",
  },
];

const TECH_ITEMS = [
  { icon: Link2, label: "Polygon Amoy", sublabel: "ERC-721 smart contracts" },
  { icon: Globe, label: "IPFS / Pinata", sublabel: "Decentralized metadata" },
  { icon: Fingerprint, label: "SHA-256", sublabel: "Cryptographic fingerprinting" },
  { icon: Coins, label: "MUSE ERC-20", sublabel: "Institutional utility token" },
  { icon: Shield, label: "Stripe", sublabel: "Payment & subscription processing" },
  { icon: Building2, label: "PostgreSQL / Drizzle ORM", sublabel: "Institutional data layer" },
];

export default function About() {
  const [form, setForm] = useState({ name: "", institution: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const subject = encodeURIComponent(`Partnership Inquiry — ${form.institution || form.name}`);
    const body = encodeURIComponent(
      `Name: ${form.name}\nInstitution: ${form.institution}\nEmail: ${form.email}\n\nMessage:\n${form.message}`
    );
    window.open(`mailto:contact@erieartcompany.com?subject=${subject}&body=${body}`, "_self");
    setSubmitted(true);
  }

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-12"
      >
        <div className="flex items-center gap-3 mb-3">
          <Building2 className="w-7 h-7 text-primary" />
          <h1 className="text-2xl font-bold">About CryptoArtkive</h1>
        </div>
        <p className="text-muted-foreground text-lg leading-relaxed">
          Blockchain provenance infrastructure built exclusively for the GLAM sector — Galleries, Libraries, Archives, and Museums.
        </p>
      </motion.div>

      {/* About Erie Art Company */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="mb-10 p-6 rounded-lg border border-border/40 bg-white/5"
      >
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-primary" />
          Erie Art Company
        </h2>
        <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <p>
            Erie Art Company is an independent technology studio founded by <strong className="text-foreground">Brad Ford</strong>, focused on building institutional-grade digital infrastructure for cultural heritage organizations. Based in the United States, we exist at the intersection of art, technology, and blockchain innovation.
          </p>
          <p>
            CryptoArtkive was born from a simple observation: museums, galleries, archives, and libraries are the custodians of humanity's most important artifacts — yet the tools they use to track provenance, manage loans, and monetize collections are decades behind the digital economy. We set out to change that.
          </p>
          <p>
            The problem we solve is real and costly. Provenance disputes affect an estimated 40% of high-value art transactions, and over $6 billion in cultural property is lost, stolen, or disputed annually. Fragmented records, paper-based loan agreements, and siloed databases make it nearly impossible for institutions to prove an artifact's complete history. CryptoArtkive provides an immutable, cryptographically-verified provenance ledger that anyone can audit.
          </p>
        </div>
      </motion.section>

      {/* Mission */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="mb-10 p-6 rounded-lg border border-border/40 bg-white/5"
      >
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          Our Mission
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">
          Cultural heritage deserves institutional-grade digital infrastructure. We believe that every artifact registered on CryptoArtkive — whether it's a 15th-century oil painting or a first-edition manuscript — deserves an unalterable, publicly auditable record of its journey through time.
        </p>
        <div className="grid gap-3 sm:grid-cols-3 mt-5">
          {[
            { label: "Provenance Disputes", stat: "40%", sub: "of high-value art transactions" },
            { label: "Lost or Disputed Annually", stat: "$6B+", sub: "in cultural property value" },
            { label: "Global Museum Market", stat: "$68B", sub: "addressable opportunity" },
          ].map((item, i) => (
            <div key={i} className="p-3 rounded-lg border border-border/30 bg-black/30 text-center">
              <p className="text-xl font-bold text-primary">{item.stat}</p>
              <p className="text-xs font-medium text-foreground mt-0.5">{item.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{item.sub}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Why CryptoArtkive */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="mb-10"
      >
        <h2 className="text-lg font-semibold mb-5 flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          Why CryptoArtkive
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {WHY_ITEMS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.05, duration: 0.4 }}
                className="p-4 rounded-lg border border-border/30 bg-white/5 hover:border-primary/30 hover:bg-white/10 transition-all"
              >
                <Icon className="w-5 h-5 text-primary mb-2" />
                <h3 className="text-sm font-semibold text-foreground mb-1">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* Technology */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="mb-10 p-6 rounded-lg border border-border/40 bg-white/5"
      >
        <h2 className="text-lg font-semibold mb-5">Technology Stack</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {TECH_ITEMS.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.sublabel}</p>
                </div>
              </div>
            );
          })}
        </div>
        <a
          href={EXPLORER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 text-xs text-primary hover:underline"
        >
          <ExternalLink className="w-3 h-3" />
          View Smart Contract on Polygonscan
        </a>
      </motion.section>

      {/* Partner With Us */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="mb-10"
      >
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <Mail className="w-5 h-5 text-primary" />
          Partner With Us
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-6">
          We work with museums, galleries, archives, and libraries to deploy CryptoArtkive as their provenance infrastructure. Partnerships include onboarding support, curatorial training, custom branding, and optional white-label licensing. Whether you're a major metropolitan institution or a regional archive, we'd love to talk.
        </p>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 rounded-lg border border-primary/30 bg-primary/5 text-center"
          >
            <p className="font-semibold text-foreground mb-1">Message prepared!</p>
            <p className="text-sm text-muted-foreground">Your email client should have opened with the message. If not, email us directly at <span className="text-primary">contact@erieartcompany.com</span></p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                  className="w-full bg-black/40 border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">Institution</label>
                <input
                  type="text"
                  value={form.institution}
                  onChange={e => setForm(f => ({ ...f, institution: e.target.value }))}
                  placeholder="Museum, gallery, archive…"
                  className="w-full bg-black/40 border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="your@institution.org"
                className="w-full bg-black/40 border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">Message *</label>
              <textarea
                required
                value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                placeholder="Tell us about your institution and what you're looking to achieve…"
                rows={5}
                className="w-full bg-black/40 border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors resize-none"
              />
            </div>
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 transition-colors"
            >
              Send Partnership Inquiry
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </motion.section>

      {/* Footer */}
      <div className="pt-6 border-t border-border/30 text-xs text-muted-foreground/60 text-center tracking-wide">
        Concept, Code &amp; Design — Property of Erie Art Company &amp; Brad Ford &copy; 2026
      </div>
    </div>
  );
}
