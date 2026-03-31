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

const INPUT_CLS = "w-full bg-black/40 border border-border/50 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors";
const LABEL_CLS = "text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block";

export default function About() {
  const [form, setForm] = useState({
    name: "",
    institution: "",
    email: "",
    institutionType: "",
    role: "",
    website: "",
    country: "",
    collectionSize: "",
    interests: [] as string[],
    timeline: "",
    currentSystem: "",
    message: "",
  });
  const [interestError, setInterestError] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function toggleInterest(val: string) {
    setInterestError(false);
    setForm(f => ({
      ...f,
      interests: f.interests.includes(val)
        ? f.interests.filter(i => i !== val)
        : [...f.interests, val],
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.interests.length === 0) {
      setInterestError(true);
      return;
    }
    const subject = encodeURIComponent(`Partnership Inquiry — ${form.institution || form.name}`);
    const lines = [
      `Name: ${form.name}`,
      `Institution: ${form.institution}`,
      `Email: ${form.email}`,
      `Institution Type: ${form.institutionType}`,
      `Role / Title: ${form.role}`,
      `Website: ${form.website || "—"}`,
      `Country / Region: ${form.country || "—"}`,
      `Collection Size: ${form.collectionSize}`,
      `Primary Interests: ${form.interests.join(", ")}`,
      `Timeline: ${form.timeline}`,
      `Current System: ${form.currentSystem || "—"}`,
      "",
      `Message:`,
      form.message || "—",
    ];
    const body = encodeURIComponent(lines.join("\n"));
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
            Erie Art Company is an independent non-profit technology and art studio dedicated to the advancement of innovative, exemplary projects. Based in Northwestern Pennsylvania, we operate in partnership with the <strong className="text-foreground">FEED Media Art Center</strong> and within its 50,000-square-foot facility, existing at the intersection of creative expression, community engagement, and multi-media technology. Since 2013, we have served as the "cog" behind Erie's most immersive art shows, performances, and social awareness events.
          </p>
          <p>
            CryptoArtkive was born from a specific vision: while we celebrate the physical experience of art through our immersive installations and festivals, we recognize that the preservation of cultural heritage requires modern tools. As custodians of the region's creative narrative, we see that traditional methods of tracking provenance and managing collections are often decades behind the digital economy. We are bridging that gap by combining our passion for local storytelling with cutting-edge digital infrastructure.
          </p>
          <p>
            The challenges facing the arts today are both physical and digital. From fragmented records and siloed databases to the loss of cultural property, it has become increasingly difficult for institutions and artists to safeguard their history. By integrating our expertise in arts-and-technology initiatives with cryptographically-verified systems, we provide an immutable ledger for cultural artifacts—ensuring that every piece of art, from a multi-media installation to a literary manuscript, has a permanent home in the digital age.
          </p>
          <p className="font-semibold text-foreground">The Purpose</p>
          <p>
            Cultural heritage deserves a resilient, forward-looking infrastructure. We believe that every project—whether it is a large-scale immersive environment like Noodlefish or a historic first-edition manuscript—deserves an unalterable, publicly auditable record of its journey. We are dedicated to the "New Renaissance" in Erie, fostering a community where technology serves to protect and elevate the arts for future generations.
          </p>
          <p className="font-semibold text-foreground">Empowering the Cultural Ecosystem</p>
          <p>
            CryptoArtkive is not just a tool for internal record-keeping; it is a collaborative platform designed to empower the broader cultural community. We recognize that the true value of heritage lies in its accessibility and the strength of the network that protects it.
          </p>
          <p>
            <strong className="text-foreground">For Museums and Galleries:</strong> We provide a plug-and-play digital infrastructure that removes the high barrier to entry for blockchain technology. Smaller galleries and regional museums can now leverage the same "institutional-grade" security as major global players. By using CryptoArtkive, these institutions can issue digital certificates of authenticity, manage complex inter-museum loans with automated smart contracts, and offer donors absolute transparency regarding the stewardship of their gifts.
          </p>
          <p>
            <strong className="text-foreground">For Educational Institutions and Libraries:</strong> Education is at the heart of our mission. CryptoArtkive serves as a living laboratory for students and researchers. By digitizing rare manuscripts and local archives onto an immutable ledger, we ensure that primary source materials are preserved in a format that is both permanent and globally accessible. We work alongside educators to integrate these tools into curricula, teaching the next generation of curators and historians how to navigate the intersection of physical history and digital permanence.
          </p>
          <p>
            <strong className="text-foreground">A Unified Network of Custodians:</strong> Our goal is to break down the "silos" of information that have traditionally separated cultural organizations. When a museum or university joins the CryptoArtkive network, they aren't just buying software—they are joining a decentralized guild of custodians. Together, we are building a shared, verifiable map of our collective history, ensuring that the stories told by our artifacts remain accurate, undisputed, and available for centuries to come.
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
          The Purpose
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
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Row 1 — Name + Institution */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Institution</label>
                <input
                  type="text"
                  value={form.institution}
                  onChange={e => setForm(f => ({ ...f, institution: e.target.value }))}
                  placeholder="Museum, gallery, archive…"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            {/* Row 2 — Institution Type + Role */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Institution Type *</label>
                <select
                  required
                  value={form.institutionType}
                  onChange={e => setForm(f => ({ ...f, institutionType: e.target.value }))}
                  className={INPUT_CLS + " cursor-pointer"}
                >
                  <option value="">Select type…</option>
                  {["Museum", "Gallery", "Archive", "Library", "University / Educational", "Non-profit", "Other"].map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Your Role / Title *</label>
                <select
                  required
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  className={INPUT_CLS + " cursor-pointer"}
                >
                  <option value="">Select role…</option>
                  {["Director / Executive", "Curator", "Registrar", "IT / Digital", "Development / Fundraising", "Researcher", "Other"].map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 3 — Email (required, full width) */}
            <div>
              <label className={LABEL_CLS}>Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="your@institution.org"
                className={INPUT_CLS}
              />
            </div>

            {/* Row 4 — Website + Country */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLS}>Institution Website</label>
                <input
                  type="url"
                  value={form.website}
                  onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
                  placeholder="https://yourmuseum.org"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Country / Region</label>
                <input
                  type="text"
                  value={form.country}
                  onChange={e => setForm(f => ({ ...f, country: e.target.value }))}
                  placeholder="United States"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            {/* Row 5 — Collection Size */}
            <fieldset>
              <legend className={LABEL_CLS}>Collection Size *</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2 mt-1">
                {["Under 1,000", "1K – 10K", "10K – 100K", "100K+", "N/A"].map(opt => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer text-sm text-foreground">
                    <input
                      type="radio"
                      name="collectionSize"
                      required
                      value={opt}
                      checked={form.collectionSize === opt}
                      onChange={() => setForm(f => ({ ...f, collectionSize: opt }))}
                      className="accent-primary w-3.5 h-3.5"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Row 6 — Primary Interests */}
            <fieldset>
              <legend className={LABEL_CLS}>
                Primary Interests *
                {interestError && <span className="ml-2 text-red-400 normal-case">— please select at least one</span>}
              </legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2 mt-1">
                {["Provenance Tracking", "Loan Management", "NFT Fundraising", "MUSE Token Economy", "White-Label Licensing", "General Inquiry"].map(opt => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={form.interests.includes(opt)}
                      onChange={() => toggleInterest(opt)}
                      className="accent-primary w-3.5 h-3.5"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Row 7 — Timeline */}
            <fieldset>
              <legend className={LABEL_CLS}>Timeline *</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2 mt-1">
                {["Ready Now", "3–6 Months", "6–12 Months", "Just Exploring"].map(opt => (
                  <label key={opt} className="flex items-center gap-2 cursor-pointer text-sm text-foreground">
                    <input
                      type="radio"
                      name="timeline"
                      required
                      value={opt}
                      checked={form.timeline === opt}
                      onChange={() => setForm(f => ({ ...f, timeline: opt }))}
                      className="accent-primary w-3.5 h-3.5"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Row 8 — Current System */}
            <div>
              <label className={LABEL_CLS}>Current Collection Management System</label>
              <input
                type="text"
                value={form.currentSystem}
                onChange={e => setForm(f => ({ ...f, currentSystem: e.target.value }))}
                placeholder="e.g. TMS, CollectiveAccess, Argus, spreadsheets…"
                className={INPUT_CLS}
              />
              <p className="text-xs text-muted-foreground/60 mt-1">Helps us tailor the onboarding plan for you.</p>
            </div>

            {/* Row 9 — Message */}
            <div>
              <label className={LABEL_CLS}>Anything else?</label>
              <textarea
                value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                placeholder="Anything else you'd like us to know?"
                rows={4}
                className={INPUT_CLS + " resize-none"}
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
